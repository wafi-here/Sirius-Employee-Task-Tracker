import { useState } from "react";
import type { EmployeeSummary, TaskRow } from "../lib/tasks";

interface Props {
  employees: EmployeeSummary[];
  tasks: TaskRow[];
  onClearReviewed: () => Promise<void>;
  onDeleteEmployee: (id: number) => Promise<void>;
  onDeleteAll: () => Promise<void>;
}

export function SettingsView({
  employees,
  tasks,
  onClearReviewed,
  onDeleteEmployee,
  onDeleteAll,
}: Props) {
  const [confirmAll, setConfirmAll] = useState(false);
  const [confirmEmpId, setConfirmEmpId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function exportJson() {
    const payload = JSON.stringify({ exportedAt: new Date().toISOString(), employees, tasks }, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `employee-tasks-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice("Exported JSON backup.");
  }

  return (
    <div className="max-w-2xl flex flex-col gap-5">
      {notice && <p className="text-sm text-primary">{notice}</p>}

      <section className="rounded-2xl bg-surface-container/75 border border-outline-variant p-5 flex flex-col gap-3">
        <h2 className="font-headline text-base font-semibold">Workspace data</h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={exportJson}
            className="px-4 py-2 rounded-full bg-surface-container-high border border-outline-variant text-sm hover:border-primary/60"
          >
            Export JSON backup
          </button>
          <button
            type="button"
            onClick={async () => {
              await onClearReviewed();
              setNotice("Cleared Reviewed tasks.");
            }}
            className="px-4 py-2 rounded-full bg-surface-container-high border border-outline-variant text-sm hover:border-primary/60"
          >
            Clear Reviewed tasks
          </button>
        </div>
      </section>

      <section className="rounded-2xl bg-surface-container/75 border border-outline-variant p-5 flex flex-col gap-3">
        <h2 className="font-headline text-base font-semibold">People</h2>
        {employees.length === 0 ? (
          <p className="text-sm text-on-surface-variant">No people stored yet.</p>
        ) : (
          employees.map((emp) => (
            <div
              key={emp.id}
              className="flex items-center justify-between py-2 border-b border-outline-variant/40 last:border-none"
            >
              <span className="text-sm">
                {emp.name}{" "}
                <span className="font-mono text-xs text-on-surface-variant">({emp.task_count})</span>
              </span>
              {confirmEmpId === emp.id ? (
                <button
                  type="button"
                  onClick={async () => {
                    await onDeleteEmployee(emp.id);
                    setConfirmEmpId(null);
                    setNotice(`Removed ${emp.name} and their tasks.`);
                  }}
                  className="px-3 py-1 rounded-full bg-error-container text-on-error-container text-xs"
                >
                  Confirm remove
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmEmpId(emp.id)}
                  className="px-3 py-1 rounded-full border border-outline-variant text-xs text-on-surface-variant hover:text-error"
                >
                  Remove
                </button>
              )}
            </div>
          ))
        )}
      </section>

      <section className="rounded-2xl bg-surface-container/75 border border-error/40 p-5 flex flex-col gap-3">
        <h2 className="font-headline text-base font-semibold text-error">Delete all data</h2>
        <p className="text-sm text-on-surface-variant">
          Removes every person and task while keeping SQLite migrations intact.
        </p>
        <div>
          {confirmAll ? (
            <button
              type="button"
              onClick={async () => {
                await onDeleteAll();
                setConfirmAll(false);
                setNotice("All tasks and people deleted.");
              }}
              className="px-4 py-2 rounded-full bg-error-container text-on-error-container text-sm font-medium"
            >
              Confirm delete everything
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmAll(true)}
              className="px-4 py-2 rounded-full border border-error/60 text-error text-sm font-medium"
            >
              Delete all tasks & people
            </button>
          )}
        </div>
      </section>

      <section className="rounded-2xl bg-surface-container/75 border border-outline-variant p-5 flex flex-col gap-2 text-sm text-on-surface-variant">
        <h2 className="font-headline text-base font-semibold text-on-surface">About</h2>
        <p>Click any card to update stage, blocker note, or follow-up time.</p>
        <p className="font-mono text-xs">
          Shortcuts: Ctrl/Cmd+K search · Ctrl/Cmd+N new task · Storage: sqlite:tasks.db
        </p>
      </section>
    </div>
  );
}