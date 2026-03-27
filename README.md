# AL PMT MCP Server

A **Model Context Protocol (MCP) Server** that connects AI assistants (like Claude) to the **AL PMT Project Management Tool**. It allows AI to read BRD/project documents, extract tasks, and automatically create backlog items, sprints, issues, and time logs inside AL PMT.

---

## 📐 Architecture

```
[BRD / Project Document]
         │
         ▼
  Claude Desktop (MCP Client)
         │  calls tools via MCP protocol
         ▼
  al-pmt-mcp-server  ◄── YOU ARE HERE
         │  HTTP REST calls
         ▼
  AL PMT Backend (Django)
         │
         ▼
     Database
```

---

## 🗂️ Project Structure

```
al-pmt-mcp-server/
├── src/
│   ├── index.ts                # MCP server entry point
│   ├── alPmtClient.ts          # AL PMT Django REST API wrapper
│   ├── types.ts                # TypeScript interfaces
│   └── tools/
│       ├── createTask.ts       # Tools: create stories, tasks, sprints, issues, timelogs
│       └── listProjects.ts     # Tools: list projects, statuses, whoami, time summary
├── dist/                       # Compiled JS output (auto-generated, do not edit)
├── .env                        # Environment variables (never commit this)
├── .gitignore
├── package.json
└── tsconfig.json
```

---

## ✅ Prerequisites

Make sure you have these installed before setup:

| Tool | Version | Check |
|------|---------|-------|
| Node.js | v18 or above | `node --version` |
| npm | v8 or above | `npm --version` |
| AL PMT Backend | Running on `localhost:8000` | `python manage.py runserver` |
| Claude Desktop | Latest | [Download here](https://claude.ai/download) |

---

## ⚙️ Setup — MCP Server

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/al-pmt-mcp-server.git
cd al-pmt-mcp-server
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Create the `.env` File

Create a `.env` file in the root of the project:

```env
AL_PMT_URL=http://localhost:8000
AL_PMT_USERNAME=your_username
AL_PMT_PASSWORD=your_password
```


### 4. Build the TypeScript

```bash
npm run build
```

This compiles `src/` → `dist/`. You should see no errors.

### 5. Start the MCP Server

```bash
npm start
```

Expected output:
```
🚀 AL PMT MCP Server running...
```

---

## 🖥️ Setup — MCP Client (Claude Desktop)

### 1. Open Claude Desktop Settings

- Open Claude Desktop
- Click the **hamburger menu** (☰) → **Settings** → **Developer**
- Click **"Edit Config"**

### 2. Add the MCP Server Config

Merge the `mcpServers` block into your existing `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "al-pmt-mcp": {
      "command": "node",
      "args": ["FULL_PATH_TO\\al-pmt-mcp-server\\dist\\index.js"],
      "env": {
        "AL_PMT_URL": "http://localhost:8000",
        "AL_PMT_USERNAME": "your_username",
        "AL_PMT_PASSWORD": "your_password"
      }
    }
  }
}
```

> **Windows example path:**
> ```
> "args": ["D:\\Taiga_Customized\\al-pmt-mcp-server\\dist\\index.js"]
> ```
> Use double backslashes `\\` on Windows.

### 3. Relaunch Claude Desktop

Click **Relaunch** in Claude Desktop. After restarting, you will see the **🔨 hammer icon** at the bottom of the chat — this confirms the MCP tools are loaded.

---

## 🛠️ Available MCP Tools

| Tool | Description |
|------|-------------|
| `whoami` | Check which AL PMT user the server is logged in as |
| `create_project` | Create a project in AL PMT |
| `list_projects` | List all AL PMT projects with IDs and slugs |
| `list_statuses` | Show all task statuses (1=New, 2=In Progress, 3=Ready For Test, 4=Done) |
| `bulk_create_user_stories` | **Main tool** — Parse a BRD and create multiple backlog items |
| `create_tasks_for_story` | Add subtasks under an existing user story |
| `create_sprint` | Create a new sprint for a project |
| `move_story_to_sprint` | Assign a user story to a sprint |
| `log_time` | Log worked hours against a task |
| `create_issue` | Create a Bug/Feature/Enhancement issue linked to a task |
| `get_task_time_summary` | Get total hours logged per user for a task |

---

## 💬 Example Prompts for Claude Desktop

### 🔐 Test Authentication
```
Use the whoami tool to check which AL PMT user you are logged in as.
```

### 📁 List All Projects
```
Use the list_projects tool to show all my AL PMT projects.
```

### 📋 Create Backlog from a BRD Document
```
Here is our BRD document: [paste or upload document]

Read it carefully, extract all features and requirements as individual 
user stories, then use bulk_create_user_stories to create them in 
AL PMT under project slug "your-project-slug". 

```

### 📋 Create Backlog from a BRD Document
```
I have a BRD document for a project. Please follow the steps below:

Step 1 — Create the project:
Use create_project with:
- name: "<PROJECT_NAME>"
- slug: "<PROJECT_SLUG>"
- description: "<PROJECT_DESCRIPTION>"
- is_private: false

Step 2 — Create user stories from the BRD:
- Read the BRD carefully and extract ALL functional requirements 
  (e.g., FR-001, FR-002, etc.) as individual user stories.
- For each requirement, create a user story with:
  - title: short feature name (e.g. "User Login", "Search Functionality")
  - description: full details from the BRD for that requirement
- DO NOT set priority — leave it out completely (system will assign defaults)

Then use bulk_create_user_stories to create all user stories under 
the project using the provided slug.

Step 3 — Output summary:
Provide a summary including:
- Project created
- Total number of user stories created
- List of user story titles

```

### 🏃 Create a Sprint
```
Use create_sprint to create a sprint called "Sprint 1" for project 
"your-project-slug" starting 2026-04-01 and ending 2026-04-14.
```

### 📌 Move Stories into a Sprint
```
Move user story ID 5 to sprint ID 2 using move_story_to_sprint.
```

### ✅ Create Subtasks for a User Story
```
Use create_tasks_for_story to add these subtasks to user story ID 3:
1. Write unit tests for login endpoint
2. Create API documentation
3. Code review and merge
```

### ⏱️ Log Time
```
Use log_time to log 3 hours for task ID 1, project ID 1, 
sprint ID 1 on today's date with comment "Worked on login feature".
```

### 🐞 Create a Bug Issue
```
Use create_issue to create a Bug called "Token expires too early" 
linked to task ID 1 with description "Access token expires in 1 minute instead of 1 hour".
```

### 📊 Check Time Summary for a Task
```
Use get_task_time_summary for task ID 1 to show hours logged per user.
```

### 🚀 Full BRD to Backlog Flow (All in One)
```
I'm uploading our project BRD. Please:
1. Use list_projects to find my project slug
2. Read the BRD and extract all features as user stories
3. Use bulk_create_user_stories to add them all to the backlog
4. Create a Sprint 1 running for 2 weeks from today
5. Move the top 3 high priority stories into Sprint 1
```

---

## 🔐 Authentication Flow

The MCP server handles authentication automatically:

1. On first tool call → logs in via `POST /api/token/` using credentials from `.env`
2. Stores the `access` token in memory
3. If a `401` is received → automatically refreshes the token
4. If refresh fails → logs in again from scratch

You never need to manually manage tokens.

---

## 🚫 Status Values Reference

| Value | Meaning |
|-------|---------|
| 1 | New |
| 2 | In Progress |
| 3 | Ready For Test |
| 4 | Done |

---

## 📦 Scripts Reference

| Command | Description |
|---------|-------------|
| `npm run build` | Compile TypeScript → `dist/` |
| `npm start` | Run the compiled MCP server |
| `npm run dev` | Run TypeScript directly (development) |

---

## 🤝 Contributing

1. Fork this repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push the branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 📄 License

ISC

## 👨‍💻 Author

Karthik R S
