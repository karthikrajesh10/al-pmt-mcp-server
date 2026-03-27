import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { AlPmtClient } from "../alPmtClient.js";
import { z } from "zod";

export function registerListProjectsTool(server: McpServer, client: AlPmtClient) {

  server.tool(
    "create_project",
    "Create a new project in AL PMT",
    {
        name:        z.string().describe("Project name e.g. 'Ecommerce Website'"),
        slug:        z.string().describe("URL-friendly slug e.g. 'ecommerce-website'"),
        description: z.string().describe("Short project description"),
        is_private:  z.boolean().describe("true = private, false = public"),
    },
    async ({ name, slug, description, is_private }) => {
        const project = await client.createProject({ name, slug, description, is_private });
        return {
        content: [{
            type: "text",
            text: `✅ Project created!\n` +
                `  Name: ${project.name}\n` +
                `  Slug: ${project.slug}\n` +
                `  ID:   ${project.id}`,
        }],
        };
    }
    );

  server.tool(
    "list_projects",
    "List all AL PMT projects",
    {},
    async () => {
      const projects = await client.getProjects();
      const lines = projects.map(
        p => `• [${p.id}] ${p.name} (slug: ${p.slug}) — ${p.description}`
      );
      return {
        content: [{
          type: "text",
          text: `Found ${projects.length} project(s):\n\n${lines.join("\n")}`,
        }],
      };
    }
  );

  server.tool(
    "list_statuses",
    "List all task statuses in AL PMT (1=New, 2=In Progress, 3=Ready For Test, 4=Done)",
    {},
    async () => {
      const statuses = await client.getStatuses();
      const lines = statuses.map(
        s => `• [${s.id}] ${s.name} (active: ${s.is_active})`
      );
      return {
        content: [{
          type: "text",
          text: `Statuses:\n${lines.join("\n")}`,
        }],
      };
    }
  );

  server.tool(
    "get_task_time_summary",
    "Get total hours logged per user for a specific task",
    { task_id: z.number() },
    async ({ task_id }) => {
      const summary = await client.getTaskTimeSummary(task_id);
      return {
        content: [{
          type: "text",
          text: JSON.stringify(summary, null, 2),
        }],
      };
    }
  );
  server.tool(
    "whoami",
    "Check which AL PMT user the MCP server is logged in as",
    {},
    async () => {
        const me = await client.getMe() as any;
        return {
        content: [{
            type: "text",
            text: `👤 Logged in as:\n` +
                `  Username:   ${me.username}\n` +
                `  Email:      ${me.email}\n` +
                `  Role:       ${me.role || "none"}\n` +
                `  Superuser:  ${me.is_superuser}`,
        }],
        };
    }
    );
}