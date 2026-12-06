import { getDb } from "./db";

export type TaskStatus = "requested" | "processed" | "reviewed";

export interface EmployeeSummary {
  id: number;
  name: string;
  task_count: number;
}

export interface TaskRow {
  id: number;
  employee_id: number;
  employee_name: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  stuck_note: string | null;
  stuck_since: string | null;
  follow_up_at: string | null;
  updated_at: string;
}

export interface TaskInput {
  employeeName: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  stuckNote: string | null;
  followUpAt: string | null;
}

export async function ensureEmployee(name: string): Promise<number> {
  const db = await getDb();
  const clean = name.trim();
  if (!clean) throw new Error("Person name is required.");

  await db.execute("INSERT OR IGNORE INTO employees (name) VALUES ($1)", [clean]);
  const rows = await db.select<{ id: number }[]>(
    "SELECT id FROM employees WHERE name = $1",
    [clean]
  );
  return rows[0].id;
}

export async function listEmployees(): Promise<EmployeeSummary[]> {
  const db = await getDb();
  return db.select<EmployeeSummary[]>(
    `SELECT e.id, e.name, COUNT(t.id) AS task_count
     FROM employees e
     LEFT JOIN tasks t ON t.employee_id = e.id
     GROUP BY e.id, e.name
     ORDER BY LOWER(e.name) ASC`
  );
}

export async function listTasks(): Promise<TaskRow[]> {
  const db = await getDb();
  return db.select<TaskRow[]>(
    `SELECT t.id, t.employee_id, e.name AS employee_name, t.title, t.description,
            t.status, t.stuck_note, t.stuck_since, t.follow_up_at, t.updated_at
     FROM tasks t
     JOIN employees e ON e.id = t.employee_id
     ORDER BY (t.stuck_since IS NULL), t.stuck_since ASC,
              (t.follow_up_at IS NULL), t.follow_up_at ASC,
              t.updated_at DESC`
  );
}

export async function createTask(input: TaskInput): Promise<number> {
  const db = await getDb();
  const title = input.title.trim();
  if (!title) throw new Error("Task title is required.");

  const employeeId = await ensureEmployee(input.employeeName);
  const description = input.description?.trim() || null;
  const stuckNote = input.stuckNote?.trim() || null;
  const now = new Date().toISOString();

  const res = await db.execute(
    `INSERT INTO tasks (
       employee_id, title, description, status,
       stuck_note, stuck_since, follow_up_at, updated_at
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [employeeId, title, description, input.status, stuckNote, stuckNote ? now : null, input.followUpAt, now]
  );
  if (res.lastInsertId == null) throw new Error("SQLite did not return an insert ID.");
  return res.lastInsertId;
}

export async function updateTask(id: number, input: TaskInput): Promise<void> {
  const db = await getDb();
  const title = input.title.trim();
  if (!title) throw new Error("Task title is required.");

  const employeeId = await ensureEmployee(input.employeeName);
  const description = input.description?.trim() || null;
  const stuckNote = input.stuckNote?.trim() || null;
  const now = new Date().toISOString();

  await db.execute(
    `UPDATE tasks
     SET employee_id = $1,
         title = $2,
         description = $3,
         status = $4,
         stuck_note = $5,
         stuck_since = CASE WHEN $5 IS NULL THEN NULL ELSE COALESCE(stuck_since, $6) END,
         follow_up_at = $7,
         updated_at = $6
     WHERE id = $8`,
    [employeeId, title, description, input.status, stuckNote, now, input.followUpAt, id]
  );
}

export async function deleteTask(id: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM tasks WHERE id = $1", [id]);
}

export async function deleteEmployee(employeeId: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM tasks WHERE employee_id = $1", [employeeId]);
  await db.execute("DELETE FROM employees WHERE id = $1", [employeeId]);
}

export async function clearReviewedTasks(): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM tasks WHERE status = 'reviewed'");
}

export async function deleteAllData(): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM tasks");
  await db.execute("DELETE FROM employees");
  await db.execute("DELETE FROM sqlite_sequence WHERE name IN ('tasks', 'employees')");
}

export async function moveTaskStatus(id: number, status: TaskStatus): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.execute(
    `UPDATE tasks
     SET status = $1, updated_at = $2
     WHERE id = $3`,
    [status, now, id]
  );
}