import { type FormEvent, useState } from "react";
import type { TaskInput, TaskRow, TaskStatus } from "../lib/tasks";

interface Props {
  employees: string[];
  defaultEmployee: string;
  editing: TaskRow | null;
  onClose: () => void;
  onSave: (input: TaskInput, existingId: number | null) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

const COLUMNS: readonly TaskStatus[] = ["requested", "processed", "reviewed"];

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const offsetMs = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
}

function formatError(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

export function TaskModal({
  employees,
  defaultEmployee,
  editing,
  onClose,
  onSave,
  onDelete,
}: Props) {
  const [employeeName, setEmployeeName] = useState(editing?.employee_name ?? defaultEmployee);
  const [title, setTitle] = useState(editing?.title ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [status, setStatus] = useState<TaskStatus>(editing?.status ?? "requested");
  const [stuckNote, setStuckNote] = useState(editing?.stuck_note ?? "");
  const [followUp, setFollowUp] = useState(toLocalInput(editing?.follow_up_at ?? null));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    setBusy(true);
    try {
      await onSave(
        {
          employeeName,
          title,
          description: description || null,
          status,
          stuckNote: stuckNote || null,
          followUpAt: followUp ? new Date(followUp).toISOString() : null,
        },
        editing?.id ?? null
      );
      onClose();
    } catch (err) {
      setSubmitError(formatError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove() {
    if (!editing) return;
    setSubmitError(null);
    setBusy(true);
    try {
      await onDelete(editing.id);
      onClose();
    } catch (err) {
      setSubmitError(formatError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
      className="fixed inset-0 z-50 bg-scrim/70 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-surface-container/95 backdrop-blur-2xl border border-outline-variant p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 id="task-modal-title" className="font-headline text-lg font-semibold">
            {editing ? `Edit TSK-${String(editing.id).padStart(3, "0")}` : "New Task"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant hover:text-on-surface flex items-center justify-center"
          >
            <span className="icon">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-xs text-on-surface-variant">
            Person (pick existing or type a new name)
            <input
              list="employee-options"
              required
              value={employeeName}
              onChange={(e) => setEmployeeName(e.target.value)}
              placeholder="e.g. Wafi"
              className="rounded-xl bg-surface-container-low border border-outline-variant text-sm text-on-surface px-3 py-2 focus:border-primary focus:outline-none"
            />
            <datalist id="employee-options">
              {employees.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </label>

          <label className="flex flex-col gap-1 text-xs text-on-surface-variant">
            Task title
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Export payroll CSV"
              className="rounded-xl bg-surface-container-low border border-outline-variant text-sm text-on-surface px-3 py-2 focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs text-on-surface-variant">
            Description
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Context or deliverable..."
              className="rounded-xl bg-surface-container-low border border-outline-variant text-sm text-on-surface px-3 py-2 focus:border-primary focus:outline-none"
            />
          </label>

          <div className="flex flex-col gap-1 text-xs text-on-surface-variant">
            <span>Column</span>
            <div role="radiogroup" aria-label="Column" className="grid grid-cols-3 gap-1.5">
              {COLUMNS.map((col) => {
                const active = status === col;
                return (
                  <button
                    key={col}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setStatus(col)}
                    className={`rounded-xl border px-2 py-2 text-xs font-medium capitalize ${
                      active
                        ? "bg-primary-container border-primary/60 text-on-primary-container"
                        : "bg-surface-container-low border-outline-variant text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {col}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex flex-col gap-1 text-xs text-on-surface-variant">
            Follow-up
            <input
              type="datetime-local"
              value={followUp}
              onChange={(e) => setFollowUp(e.target.value)}
              className="rounded-xl bg-surface-container-low border border-outline-variant text-sm text-on-surface px-3 py-2 focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs text-warning">
            Stuck on (leave empty when unblocked)
            <input
              value={stuckNote}
              onChange={(e) => setStuckNote(e.target.value)}
              placeholder="e.g. Waiting on staging API key"
              className="rounded-xl bg-surface-container-low border border-outline-variant text-sm text-on-surface px-3 py-2 focus:border-warning focus:outline-none"
            />
          </label>

          {submitError && <p className="text-xs text-error">{submitError}</p>}

          <div className="flex items-center justify-between gap-2 pt-2">
            {editing ? (
              confirmDelete ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRemove}
                  className="px-3 py-2 rounded-full bg-error-container text-on-error-container text-xs font-medium"
                >
                  Confirm delete
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDelete(true)}
                  className="px-3 py-2 rounded-full border border-error/50 text-error text-xs font-medium"
                >
                  Delete
                </button>
              )
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={onClose}
                className="px-4 py-2 rounded-full bg-surface-container-high border border-outline-variant text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-full bg-primary text-on-primary text-sm font-semibold hover:bg-secondary"
              >
                {editing ? "Save changes" : "Add task"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}