import {
  AlPmtConfig, AuthTokens, Project, Sprint,
  Status, UserStory, Task, Issue, TimeLog
} from "./types.js";

export class AlPmtClient {
  private baseUrl:     string;
  private username:    string;
  private password:    string;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  // Store logged-in user info — useful for MCP tools
  public currentUser: AuthTokens["user"] | null = null;

  constructor(config: AlPmtConfig) {
    this.baseUrl  = config.baseUrl;
    this.username = config.username;
    this.password = config.password;
  }

  // ── Auth ────────────────────────────────────────────────────
  async login(): Promise<void> {
    const res = await fetch(`${this.baseUrl}/api/token/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: this.username,
        password: this.password,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`❌ AL PMT Login failed [${res.status}]: ${err}`);
    }

    // Your CustomTokenObtainPairView returns: { refresh, access, user }
    const data: AuthTokens = await res.json();

    this.accessToken  = data.access;
    this.refreshToken = data.refresh;
    this.currentUser  = data.user;

    console.error(
      `✅ Logged in as: ${data.user.username} (${data.user.is_superuser ? "Superuser" : data.user.role || "User"})`
    );
  }

  async refreshAccessToken(): Promise<void> {
    if (!this.refreshToken) {
      await this.login();
      return;
    }

    const res = await fetch(`${this.baseUrl}/api/token/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh: this.refreshToken }),
    });

    if (!res.ok) {
      // Refresh token also expired — re-login from scratch
      console.error("⚠️ Refresh token expired, re-logging in...");
      await this.login();
      return;
    }

    const data = await res.json();
    this.accessToken = data.access;
    console.error("🔄 Access token refreshed successfully");
  }

  // ── Core Request Handler ────────────────────────────────────
  private async request<T>(
    path: string,
    method: string = "GET",
    body?: object
  ): Promise<T> {
    // Auto-login if no token yet
    if (!this.accessToken) await this.login();

    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    // Token expired → refresh and retry once
    if (res.status === 401) {
      console.error("⚠️ Access token expired, refreshing...");
      await this.refreshAccessToken();
      return this.request<T>(path, method, body);
    }

    // Permission denied
    if (res.status === 403) {
      throw new Error(
        `🚫 Permission denied. Current user: ${this.currentUser?.username} ` +
        `(role: ${this.currentUser?.role || "none"}, superuser: ${this.currentUser?.is_superuser})`
      );
    }

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`AL PMT API [${res.status}] ${path}: ${err}`);
    }

    // DELETE returns 204 No Content
    if (res.status === 204) return {} as T;

    return res.json();
  }

  // ── Projects ────────────────────────────────────────────────
  getProjects(): Promise<Project[]> {
    return this.request<Project[]>("/api/projects/");
  }

  createProject(data: {
    name: string;
    slug: string;
    description: string;
    is_private: boolean;
  }): Promise<Project> {
    return this.request<Project>("/api/projects/", "POST", data);
  }

  // ── Sprints ─────────────────────────────────────────────────
  createSprint(data: {
    name: string;
    slug: string;
    project_slug: string;
    start_date: string;
    end_date: string;
  }): Promise<Sprint> {
    return this.request<Sprint>("/api/sprints/", "POST", data);
  }

  // ── Statuses ────────────────────────────────────────────────
  getStatuses(): Promise<Status[]> {
    return this.request<Status[]>("/api/statuses/");
  }

  // ── User Stories ─────────────────────────────────────────────
  createUserStory(data: {
    title: string;
    slug: string;
    description: string;
    priority: number;
    project_slug: string;
  }): Promise<UserStory> {
    return this.request<UserStory>("/api/userstories/", "POST", data);
  }

  getUserStories(projectSlug: string): Promise<UserStory[]> {
    return this.request<UserStory[]>(
      `/api/userstories/?project_slug=${projectSlug}`
    );
  }

  moveStoryToSprint(storyId: number, sprintId: number): Promise<UserStory> {
    return this.request<UserStory>(
      `/api/userstories/${storyId}/`,
      "PATCH",
      { sprint: sprintId }
    );
  }

  // ── Tasks ───────────────────────────────────────────────────
  createTask(data: {
    user_story: number;
    title: string;
    description: string;
    status?: number;
    estimated_hours?: number;
  }): Promise<Task> {
    return this.request<Task>("/api/tasks/", "POST", data);
  }

  updateTaskStatus(taskId: number, statusId: number): Promise<Task> {
    return this.request<Task>(`/api/tasks/${taskId}/`, "PATCH", { status: statusId });
  }

  getTask(taskId: number): Promise<Task> {
    return this.request<Task>(`/api/tasks/${taskId}/`);
  }

  // ── Issues ──────────────────────────────────────────────────
  createIssue(data: {
    task: number;
    type: string;
    title: string;
    description: string;
  }): Promise<Issue> {
    return this.request<Issue>("/api/issues/", "POST", data);
  }

  // ── Time Logs ────────────────────────────────────────────────
  logTime(data: {
    task?: number | null;
    project?: number | null;
    sprint?: number | null;
    date: string;
    worked_hours: number;
    comment: string;
  }): Promise<TimeLog> {
    return this.request<TimeLog>("/api/timelogs/", "POST", data);
  }

  getMyTimeLogs(): Promise<TimeLog[]> {
    return this.request<TimeLog[]>("/api/timelogs/my/");
  }

  getTaskTimeSummary(taskId: number) {
    return this.request(`/api/timelogs/task-summary/?task=${taskId}`);
  }

  // ── Whoami (useful for debugging) ────────────────────────────
  getMe() {
    return this.request("/api/users/me/");
  }
}