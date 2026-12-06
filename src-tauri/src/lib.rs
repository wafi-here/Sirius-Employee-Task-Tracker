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