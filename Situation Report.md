# Current Condition After Implementation

```bash
wafiannafis@wafixyz:~/my_Project/employee_task_tracker$ grep -n -C 2 "add_description_and_kanban_statuses" src-tauri/src/lib.rs
find ~ -name "tasks.db*" 2>/dev/null
python3 -c '
import sqlite3, sys
con = sqlite3.connect(f"file:{sys.argv[1]}?mode=ro", uri=True)
print("migrations ->", con.execute("SELECT version, description, success FROM _sqlx_migrations").fetchall())
print("columns ->", [row[1] for row in con.execute("PRAGMA table_info(tasks)").fetchall()])
' /home/wafiannafis/.config/com.wafiannafis.employeetracker/tasks.db
28-        Migration {
29-            version: 2,
30:            description: "add_description_and_kanban_statuses",
31-            sql: "
32-                ALTER TABLE tasks ADD COLUMN description TEXT;
Traceback (most recent call last):
  File "<string>", line 3, in <module>
sqlite3.OperationalError: unable to open database file
wafiannafis@wafixyz:~/my_Project/employee_task_tracker$ npm run tauri dev
.... somethings common success
wafiannafis@wafixyz:~/my_Project/employee_task_tracker$ python3 -c '
import sqlite3, sys
con = sqlite3.connect(f"file:{sys.argv[1]}?mode=ro", uri=True)
print("migrations ->", con.execute("SELECT version, description, success FROM _sqlx_migrations").fetchall())
print("columns ->", [row[1] for row in con.execute("PRAGMA table_info(tasks)").fetchall()])
' /home/wafiannafis/.config/com.wafiannafis.employeetracker/tasks.db
migrations -> [(1, 'create_employee_tasks', 1), (2, 'add_description_and_kanban_statuses', 1)]
columns -> ['id', 'employee_id', 'title', 'status', 'stuck_note', 'stuck_since', 'follow_up_at', 'updated_at', 'description']
wafiannafis@wafixyz:~/my_Project/employee_task_tracker$ 

```

```/home/wafiannafis/my_Project/employee_task_tracker/src-tauri/src/lib.rs
use tauri_plugin_sql::{Builder, Migration, MigrationKind};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let migrations = vec![
        Migration {
            version: 1,
            description: "create_employee_tasks",
            sql: "
                CREATE TABLE IF NOT EXISTS employees (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL UNIQUE
                );
                CREATE TABLE IF NOT EXISTS tasks (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    employee_id INTEGER NOT NULL,
                    title TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'active',
                    stuck_note TEXT,
                    stuck_since TEXT,
                    follow_up_at TEXT,
                    updated_at TEXT NOT NULL,
                    FOREIGN KEY (employee_id) REFERENCES employees(id)
                );
            ",
            kind: MigrationKind::Up,
        },
        Migration {
            version: 2,
            description: "add_description_and_kanban_statuses",
            sql: "
                ALTER TABLE tasks ADD COLUMN description TEXT;
                UPDATE tasks SET stuck_since = COALESCE(stuck_since, updated_at) WHERE status = 'stuck';
                UPDATE tasks SET status = 'requested' WHERE status = 'active';
                UPDATE tasks SET status = 'processed' WHERE status = 'stuck';
                UPDATE tasks SET status = 'reviewed' WHERE status = 'done';
            ",
            kind: MigrationKind::Up,
        },
    ];

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(
            Builder::default()
                .add_migrations("sqlite:tasks.db", migrations)
                .build(),
        )
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

