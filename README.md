# JDevBox — Developer Toolkit & Kanban Workspace

JDevBox is a lightweight, zero-dependency developer workspace and utility suite powered by an **embedded Java HTTP server** backend and a **modern Single Page Application (SPA) Web UI** frontend. 

It provides an interactive visual dashboard combining a Kanban task board, real-time JSON formatter/validator, side-by-side live Markdown editor, and a set of helper utilities (cryptographic hashes, URL/Base64 encoders, and epoch converters).

---

## System Architecture

The JDevBox application runs as a self-contained local web server. The backend acts as a file host and REST API, while the frontend runs inside any modern web browser.

```mermaid
graph TD
    subgraph Browser Frontend (Client-side)
        UI[Single Page App UI]
        JS[app.js Controller]
        CSS[style.css Theme Engines]
        UI -->|Events/Actions| JS
    end

    subgraph Java Backend (Server-side)
        Server[com.sun.net.httpserver.HttpServer]
        Static[StaticFileHandler]
        API_Tasks[TasksHandler]
        API_Hash[HashHandler]
        API_UUID[UuidHandler]
        Store[TaskStore]
        
        JS -->|HTTP Requests| Server
        Server -->|GET /| Static
        Server -->|GET/POST /api/tasks| API_Tasks
        Server -->|POST /api/hash| API_Hash
        Server -->|GET /api/uuid| API_UUID
        
        Static -->|Reads assets| WebDir[(Web Assets: HTML/CSS/JS)]
        API_Tasks -->|Saves / Loads| Store
        Store -->|Read / Write| FileDB[(tasks.json)]
    end
```

---

## 1. Tutorial

This guide will walk you through setting up and running your first JDevBox workspace.

### Prerequisites
- A Java Development Kit (**JDK 21** or later) must be installed on your machine.
- A bash terminal (Linux/macOS) to run the startup script.

### Step 1: Run the Application
Open your terminal inside the project directory and run the helper shell script:
```bash
./run.sh
```
This script will compile all Java files into a `bin/` directory and spin up the server on port `8080`.

> [!NOTE]
> If compilation succeeds, you will see the following output:
> ```text
> ==================================================
>    JDevBox Backend Server started successfully!   
>    Frontend UI available at: http://localhost:8080
> ==================================================
> ```

### Step 2: Open JDevBox in Your Browser
Open your browser and navigate to:
[http://localhost:8080](http://localhost:8080)

You will see the dark-themed JDevBox developer dashboard showing current system specifications and stats.

### Step 3: Create Your First Task
1. Click the **Create Task** button in the dashboard or click the **Kanban Board** tab in the sidebar and click **New Task**.
2. Type `Implement user auth` in the title field.
3. In the description, type `Design login API endpoints using JWT authentication tokens`.
4. Choose **High Priority** and click **Save Task**.
5. The task card will appear under the **To Do** column. You can drag and drop it into **In Progress** or **Done**.

### Step 4: Validate a JSON String
1. Select the **JSON Utilities** tab in the sidebar.
2. Paste the following raw string into the **Input JSON** panel:
   ```json
   {"project":"jdevbox","active":true,"version":1.0}
   ```
3. Click the **Format & Beautify** button.
4. You will see a beautiful, colored, formatted JSON tree in the output pane, with a green confirmation banner saying "JSON formatted and validated successfully!".

---

## 2. How-To Guides

### How to Move and Edit Kanban Tasks
- **Move Tasks**: Simply drag a task card and drop it onto the **In Progress** or **Done** columns. Alternatively, edit the task details.
- **Edit Tasks**: Click the pen icon (<i class="fa-solid fa-pen"></i>) on any task card. The dialog modal will populate with current task properties. Make changes and click **Save Task**.
- **Delete Tasks**: Click the red trash icon (<i class="fa-solid fa-trash-can"></i>) and confirm the dialog box to remove the task from the database.

> [!TIP]
> All task modifications are automatically serialized and saved to the local file `tasks.json` in the project's root folder.

### How to Format and Minify JSON
- **Beautification**: Paste unformatted JSON into the input editor and click **Format & Beautify**. JDevBox uses custom syntax coloring classes to color keys in purple, strings in green, numbers in amber, and booleans in blue.
- **Minify JSON**: Paste formatted JSON and click **Minify** to strip whitespace and line endings, turning the payload into a compact single-line string.
- **Error Identification**: If you enter an invalid JSON structure, clicking **Validate** will highlight the syntax parsing error detail at the bottom.

### How to Write and Compile Markdown Docs
1. Go to the **Markdown Workspace** tab.
2. Type standard markdown on the left pane. You can use the top helper bar to quickly insert tags for **Headers**, **Bold**, **Italics**, **Code Blocks**, **Lists**, or **Blockquotes**.
3. The right pane will render the formatted document instantly.
4. Click **Copy HTML** to copy the parsed HTML layout to your clipboard.
5. Click **Save File (.md)** to download the raw markdown document to your local downloads directory.

### How to Generate Secure Digests & UUIDs
1. Go to the **Dev Sandbox** tab in the sidebar.
2. **UUID Generation**: Click **Generate UUID** to fetch a Version 4 cryptographically secure UUID from the Java server. Click the copy icon to copy it to your clipboard.
3. **Hashing**: Type text into the *Text to Hash* field, select the algorithm (MD5, SHA-1, SHA-256, or SHA-512) and click **Hash Value**. The Java backend computes the message digest and displays the hex representation.

---

## 3. Reference

### API Endpoints
JDevBox's embedded server implements standard HTTP routing and responses.

| Endpoint | Method | Content Type | Request Payload | Response Body | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/api/tasks` | `GET` | `application/json` | None | `Task[]` | Loads all saved tasks from file store |
| `/api/tasks` | `POST` | `application/json` | `Task[]` | `{"status": "success", "count": N}` | Updates the file database on disk |
| `/api/hash` | `POST` | `application/json` | `{"text": "...", "algo": "..."}` | `{"hash": "..."}` | Computes and returns hash using MessageDigest |
| `/api/uuid` | `GET` | `application/json` | None | `{"uuid": "..."}` | Generates a random UUID on the Java runtime |

### Project Directory Structure
```text
/daily-frontend-java-2026-07-22
├── LICENSE                 # Open-source MIT License
├── README.md               # Diataxis-formatted documentation
├── run.sh                  # Shell startup and compilation script
├── bin/                    # Compiled Java class binaries (git ignored)
├── tasks.json              # Active file database for Kanban tasks
└── src/
    └── app/
        ├── App.java        # HTTP Server, routers, API logic and helpers
        ├── Task.java       # Plain Java Object representing a Kanban Task
        └── TaskStore.java  # Dependency-free JSON read/write persistence
    └── resources/
        └── web/
            ├── index.html  # Main application HTML structure
            ├── style.css   # Theme engine, layout and typography styles
            └── app.js      # State, event bindings, drag-drop and AJAX hooks
```

### Dependencies
JDevBox is built with **zero external maven/gradle packages** for simplicity and portability. The UI integrates selected standard resources via CDN:
- **FontAwesome (v6.4.0)**: Icons stylesheet.
- **Google Fonts**: Inter (UI text) & JetBrains Mono (monospaced inputs).
- **Marked.js (v4.3.0)**: Minimal, fast client-side markdown compiler.

---

## 4. Explanation

### Why Java built-in `HttpServer`?
Instead of loading Spring Boot or Quarkus, which adds megabytes of jar file sizes and download time, JDevBox uses Java's built-in `com.sun.net.httpserver.HttpServer`. This server is lightweight, highly reliable, starts in milliseconds, and is included out of the box in standard JDK distributions since Java 6.

### Custom JSON Engine
To maintain zero external dependencies, `TaskStore` uses a lightweight, regex-based parsing system. 
- **Serialization** maps fields directly into standard string templates, carefully escaping characters like quotes and newlines.
- **Deserialization** matches nested JSON blocks using non-greedy brackets matches (`\{[^{}]*\}`) and parses keys and values using a regex capture group: `\"(key)\"\s*:\s*\"((?:[^\"\\\\]|\\.)*)\"`.

### Design system details
JDevBox uses native CSS variables (`var(...)`) to construct a flexible, dynamic styling system supporting dark and light theme engines:
1. **Responsive Flexbox/Grid**: A left-hand fixed navigation sidebar combined with an auto-expanding main workspace area.
2. **Glassmorphism**: Backdrop blur filters (`backdrop-filter: blur(4px)`) and slightly transparent borders simulate modern, state-of-the-art developer environments.
3. **Animations**: Soft translation fade-ins (`translateY` + `opacity`) when switching tabs make interactions feel dynamic and alive.
