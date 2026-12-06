# Sirius

Local-first desktop task and blocker tracker for keeping track of what each team member is working on, what is holding them up, and when to follow up. Built with Tauri v2, React, TypeScript, Tailwind CSS v4, and SQLite.

## Features

- **People workspaces:** View `All People` together or filter down to one person in the sidebar with live task counts. Remove a person (and their tasks) with a two-click confirmation.
- **Three-stage board:** Organize work across `Requested`, `Processed`, and `Reviewed` with drag-and-drop on desktop and a column picker inside the task dialog.
- **Blocker tracking:** Attach a `stuck_note` without pulling a task out of its column. Editing a blocker keeps the original `stuck_since` timestamp intact.
- **Follow-ups & filtering:** Add optional check-in times, search across titles, descriptions, blockers, and names, and cycle filters (`all` -> `stuck` -> `due`).
- **Analytics:** See totals, currently stuck items, due follow-ups, per-person stage breakdowns, and oldest blockers.
- **Settings & maintenance:** Export a JSON snapshot, clear `Reviewed` tasks, remove individual people, or wipe tasks and people while leaving `_sqlx_migrations` intact.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+K` / `Cmd+K` | Jump to the board and focus search |
| `Ctrl+N` / `Cmd+N` | Open the New Task dialog |
| `Enter` / `Space` | Open the focused task card |

## Prerequisites

- **Rust** (`rustup`, supporting Rust `edition = "2024"`)
- **Node.js** (LTS; v22 used in CI) and `npm`
- **OS build dependencies:**
  - **Linux:** WebKitGTK (`libwebkit2gtk-4.1-dev`), GTK / appindicator (`libappindicator3-dev`), `librsvg2-dev`, `patchelf`, `libssl-dev`
  - **Windows:** Visual Studio C++ Build Tools and WebView2 (usually preinstalled on Windows 10/11)
  - **macOS:** Xcode Command Line Tools

## Development

```bash
npm install
npx tsc --noEmit
npm run tauri dev
```

`vite build` does not run full TypeScript checks, so run `npx tsc --noEmit` before building installers.

## Project Layout

```text
employee_task_tracker/
├── index.html
├── postcss.config.js
├── src/
│   ├── App.css                  # Tailwind v4 theme tokens & dark color-scheme
│   ├── App.tsx                  # Sidebar, board, drag-and-drop, shortcuts
│   ├── lib/
│   │   ├── db.ts                # Cached sqlite:tasks.db loader
│   │   └── tasks.ts             # Queries for people, tasks, and cleanup
│   └── components/
│       ├── AnalyticsView.tsx
│       ├── SettingsView.tsx
│       ├── SiriusLogo.tsx
│       └── TaskModal.tsx
├── src-tauri/
│   ├── Cargo.toml               # Package `employee_tracker`, `tauri-plugin-sql` (`sqlite`)
│   ├── tauri.conf.json          # Product name, binary name, bundle metadata
│   ├── capabilities/
│   │   └── default.json         # `core:default`, `sql:default`, `sql:allow-execute`
│   └── src/
│       └── lib.rs               # SQLite plugin registration & schema migrations
└── .github/workflows/
    └── release.yml              # Linux (.deb), Windows (.exe), macOS (.dmg) builds
```

## Database & Migrations

Sirius stores data locally via `@tauri-apps/plugin-sql` (`sqlite:tasks.db`). Startup migrations live in `src-tauri/src/lib.rs`:

1. `create_employee_tasks` — creates `employees` and `tasks`.
2. `add_description_and_kanban_statuses` — adds `description` and maps earlier statuses to `requested`, `processed`, and `reviewed`.

On Linux, `sqlite:tasks.db` typically resolves to:

```text
~/.config/com.wafiannafis.employeetracker/tasks.db
```

Inspect it read-only without modifying the file:

```bash
python3 -c '
import sqlite3, sys
con = sqlite3.connect(f"file:{sys.argv[1]}?mode=ro", uri=True)
for q in [
    "SELECT version, description, success FROM _sqlx_migrations",
    "SELECT * FROM employees",
    "SELECT * FROM tasks",
]:
    print(q, "->", con.execute(q).fetchall())
' ~/.config/com.wafiannafis.employeetracker/tasks.db
```

Do not patch columns manually in SQLite; SQLx tracks applied versions in `_sqlx_migrations`, and duplicate `ALTER TABLE` statements fail at startup. Keep `"identifier": "com.wafiannafis.employeetracker"` steady across renames so upgrades keep reading the same database.

## App Icons

Place a square PNG (512x512 recommended) at the project root and regenerate `src-tauri/icons/`:

```bash
npx tauri icon app-icon.png
```

## Building Packages

### Linux (`.deb`)

```bash
npx tsc --noEmit
npm run tauri build -- --bundles deb
cp src-tauri/target/release/bundle/deb/*.deb /tmp/
sudo apt install /tmp/<package>.deb
```

Copying the `.deb` to `/tmp/` avoids `apt`'s `_apt` permission notice when reading from a private home directory.

### Windows (`.exe`) and macOS (`.dmg`)

Desktop bundles generally require native hosts. Push to GitHub and run **Actions -> Build Sirius -> Run workflow** (`.github/workflows/release.yml`), or push a version tag (`v0.1.0`) after updating `"version"` in `src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml`. Unsigned builds trigger SmartScreen and Gatekeeper warnings on other machines.

### Android (`.apk`)

With Android Studio, an SDK platform, build-tools, command-line tools, and the NDK installed (typically under `$HOME/Android/Sdk` on Linux):

```bash
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
npx tauri android init
npx tauri android build --apk
```

## Known Limitations

- **No cross-device sync:** Each install writes to its own local `tasks.db`.
- **Touch drag-and-drop:** HTML5 drag events generally do not trigger from touch drags in Android WebView; use the `Column` buttons inside the task dialog instead.
- **Offline icons & fonts:** `index.html` links Google Fonts and Material Symbols. Offline builds fall back to system fonts and raw icon names unless bundled locally.
- **JSON export in embedded webviews:** `<a download>` blob links behave unevenly outside desktop browsers; switch to Tauri's dialog + filesystem plugins if exports fail silently.
- **Foreign keys:** SQLite generally leaves `PRAGMA foreign_keys` off by default, so `deleteEmployee` deletes a person's `tasks` rows explicitly.
- **Date/time picker variance:** `<input type="datetime-local">` renders differently across WebKitGTK, WKWebView, and WebView2.