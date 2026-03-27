import "dotenv/config";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { AlPmtClient } from "./alPmtClient.js";
import { registerListProjectsTool } from "./tools/listProjects.js";
import { registerCreateTaskTools } from "./tools/createTask.js";

const { AL_PMT_URL, AL_PMT_USERNAME, AL_PMT_PASSWORD } = process.env;

if (!AL_PMT_URL || !AL_PMT_USERNAME || !AL_PMT_PASSWORD) {
  console.error("❌ Missing AL_PMT_URL, AL_PMT_USERNAME or AL_PMT_PASSWORD in .env");
  process.exit(1);
}

const client = new AlPmtClient({
  baseUrl:  AL_PMT_URL,
  username: AL_PMT_USERNAME,
  password: AL_PMT_PASSWORD,
});

const server = new McpServer({ name: "al-pmt-mcp", version: "1.0.0" });

registerListProjectsTool(server, client);
registerCreateTaskTools(server, client);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("🚀 AL PMT MCP Server running...");