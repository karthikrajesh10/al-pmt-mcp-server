export interface AlPmtConfig {
  baseUrl: string;
  username: string;
  password: string;
}

export interface AuthTokens {
  refresh: string;
  access: string;
  user: {
    id: number;
    username: string;
    email: string;
    role: string;
    is_superuser: boolean;
  };
}

export interface Project {
  id: number;
  name: string;
  slug: string;
  description: string;
  is_private: boolean;
  created_at: string;
  created_by: number;
}

export interface Sprint {
  id: number;
  name: string;
  slug: string;
  project: number;
  start_date: string;
  end_date: string;
}

export interface Status {
  id: number;
  name: string;    // "New" | "In Progress" | "Ready For Test" | "Done"
  order: number;
  is_active: boolean;
}

export interface UserStory {
  id: number;
  title: string;
  slug: string;
  description: string;
  priority: number;
  status: Status;
  project: number;
  sprint: number | null;
  assignee: number | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  created_at: string;
}

export interface Task {
  id: number;
  user_story: number;
  title: string;
  description: string;
  status: Status;
  assignee: number | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  created_at: string;
}

export interface Issue {
  id: number;
  task: number;
  type: string;
  title: string;
  description: string;
  status: Status;
  created_by: number;
  created_at: string;
}

export interface TimeLog {
  id: number;
  task: number | null;
  project: number | null;
  sprint: number | null;
  date: string;
  worked_hours: number;
  comment: string;
}