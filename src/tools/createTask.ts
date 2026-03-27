import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { AlPmtClient } from "../alPmtClient.js";
import { z } from "zod";

// Slug helper — "Implement Login" → "implement-login"
function toSlug(text: string): string {
  return text.toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
}

export function registerCreateTaskTools(server: McpServer, client: AlPmtClient) {

  // ── 1. Bulk create user stories from BRD ──────────────────
  server.tool(
    "bulk_create_user_stories",
    `Main tool for BRD parsing. 
     Claude reads a document, splits it into user stories, and creates them all 
     as backlog items in AL PMT under the given project.`,
    {
      project_slug: z.string().describe("Project slug e.g. 'backend-system'"),
      stories: z.array(z.object({
        title:       z.string().describe("User story title"),
        description: z.string().describe("Detailed description from BRD"),
        priority:    z.number().min(1).max(4).optional(), // 1=Low, 2=Medium, 3=High, 4=Critical
      })),
    },
    async ({ project_slug, stories }) => {
      const results: string[] = [];
      const errors:  string[] = [];

      for (const story of stories) {
        try {
          const created = await client.createUserStory({
            title:        story.title,
            slug:         toSlug(story.title),
            description:  story.description,
            priority:     story.priority ?? 1 ,
            project_slug,
          });
          results.push(`✅ [ID:${created.id}] ${created.title}`);
        } catch (err: any) {
          errors.push(`❌ "${story.title}" — ${err.message}`);
        }
      }

      return {
        content: [{
          type: "text",
          text: [
            `📋 Created ${results.length}/${stories.length} user stories in [${project_slug}]:`,
            ...results,
            ...(errors.length ? ["\n⚠️ Errors:", ...errors] : []),
          ].join("\n"),
        }],
      };
    }
  );

  // ── 2. Create tasks under a user story ────────────────────
  server.tool(
    "create_tasks_for_story",
    "Create subtasks under an existing user story in AL PMT",
    {
      user_story_id: z.number().describe("ID of the parent user story"),
      tasks: z.array(z.object({
        title:       z.string(),
        description: z.string(),
        estimated_hours: z.number().optional().describe("Estimated hours e.g. 2.5"),
      })),
    },
    async ({ user_story_id, tasks }) => {
      const results: string[] = [];

      for (const task of tasks) {
        const created = await client.createTask({
          user_story:  user_story_id,
          title:       task.title,
          description: task.description,
          status:      1,
          estimated_hours: task.estimated_hours,
          
          
        });
        results.push(`✅ [ID:${created.id}] ${created.title}`);
      }

      return {
        content: [{
          type: "text",
          text: `Created ${results.length} tasks under story #${user_story_id}:\n${results.join("\n")}`,
        }],
      };
    }
  );

  // ── 3. Create sprint ───────────────────────────────────────
  server.tool(
    "create_sprint",
    "Create a new sprint in AL PMT for a project",
    {
      project_slug: z.string(),
      name:         z.string().describe("Sprint name e.g. 'Sprint 1'"),
      start_date:   z.string().describe("YYYY-MM-DD"),
      end_date:     z.string().describe("YYYY-MM-DD"),
    },
    async ({ project_slug, name, start_date, end_date }) => {
      const sprint = await client.createSprint({
        name,
        slug:         toSlug(name),
        project_slug,
        start_date,
        end_date,
      });
      return {
        content: [{
          type: "text",
          text: `✅ Sprint created: "${sprint.name}" (ID: ${sprint.id}) [${start_date} → ${end_date}]`,
        }],
      };
    }
  );

  // ── 4. Move story to sprint ────────────────────────────────
  server.tool(
    "move_story_to_sprint",
    "Assign a user story to a sprint",
    {
      story_id:  z.number(),
      sprint_id: z.number(),
    },
    async ({ story_id, sprint_id }) => {
      const updated = await client.moveStoryToSprint(story_id, sprint_id);
      return {
        content: [{
          type: "text",
          text: `✅ Story #${story_id} moved to Sprint #${sprint_id}`,
        }],
      };
    }
  );

  // ── 5. Log time ────────────────────────────────────────────
  server.tool(
    "log_time",
    "Log worked hours against a task in AL PMT",
    {
      task_id:      z.number().nullable(),
      project_id:   z.number().nullable(),
      sprint_id:    z.number().nullable(),
      date:         z.string().describe("YYYY-MM-DD"),
      worked_hours: z.number(),
      comment:      z.string(),
    },
    async ({ task_id, project_id, sprint_id, date, worked_hours, comment }) => {
      const log = await client.logTime({
        task:         task_id,
        project:      project_id,
        sprint:       sprint_id,
        date,
        worked_hours,
        comment,
      });
      return {
        content: [{
          type: "text",
          text: `✅ Logged ${worked_hours}hrs on ${date}: "${comment}"`,
        }],
      };
    }
  );

  // ── 6. Create issue ────────────────────────────────────────
  server.tool(
    "create_issue",
    "Create a bug or issue linked to a task in AL PMT",
    {
      task_id:     z.number(),
      type:        z.enum(["Bug", "Feature", "Enhancement"]),
      title:       z.string(),
      description: z.string(),
    },
    async ({ task_id, type, title, description }) => {
      const issue = await client.createIssue({
        task:        task_id,
        type,
        title,
        description,
      });
      return {
        content: [{
          type: "text",
          text: `✅ Issue created: [${type}] "${issue.title}" (ID: ${issue.id})`,
        }],
      };
    }
  );
}