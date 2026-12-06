import type { EmployeeSummary, TaskRow } from "../lib/tasks";

interface Props {
  employees: EmployeeSummary[];
  tasks: TaskRow[];
  onSelectPerson: (name: string) => void;
}

export function AnalyticsView({ employees, tasks, onSelectPerson }: Props) {
  const stuckTasks = tasks.filter((t) => t.stuck_note && t.status !== "reviewed");
  const reviewedCount = tasks.filter((t) => t.status === "reviewed").length;
  const dueCount = tasks.filter(
    (t) => t.status !== "reviewed" && t.follow_up_at && Date.parse(t.follow_up_at) <= Date.now()
  ).length;

  const cards = [
    { label: "Total tasks", value: tasks.length, tone: "text-on-surface" },
    { label: "Currently stuck", value: stuckTasks.length, tone: "text-warning" },
    { label: "Follow-ups due", value: dueCount, tone: "text-error" },
    { label: "Reviewed", value: reviewedCount, tone: "text-primary" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div
            key={c.label}
            className="rounded-2xl bg-surface-container/75 border border-outline-variant p-4"
          >
            <div className="text-xs text-on-surface-variant">{c.label}</div>
            <div className={`font-mono text-2xl font-semibold mt-1 tabular-nums ${c.tone}`}>
              {c.value}
            </div>
          </div>
        ))}
      </div>

      <section className="rounded-2xl bg-surface-container-low/70 border border-outline-variant p-5 flex flex-col gap-4">
        <h2 className="font-headline text-base font-semibold">Workload by person</h2>
        {employees.length === 0 ? (
          <p className="text-sm text-on-surface-variant">No people added yet.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {employees.map((emp) => {
              const mine = tasks.filter((t) => t.employee_id === emp.id);
              const req = mine.filter((t) => t.status === "requested").length;
              const proc = mine.filter((t) => t.status === "processed").length;
              const rev = mine.filter((t) => t.status === "reviewed").length;
              const stuck = mine.filter((t) => t.stuck_note && t.status !== "reviewed").length;
              const pct = mine.length ? Math.round((rev / mine.length) * 100) : 0;

              return (
                <button
                  key={emp.id}
                  type="button"
                  onClick={() => onSelectPerson(emp.name)}
                  className="text-left rounded-xl bg-surface-container/75 border border-outline-variant hover:border-primary/60 p-3 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold">{emp.name}</span>
                    <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                      Req {req} · Proc {proc} · Rev {rev} · Stuck {stuck}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-container-highest overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-2xl bg-surface-container-low/70 border border-outline-variant p-5 flex flex-col gap-3">
        <h2 className="font-headline text-base font-semibold">Oldest blockers</h2>
        {stuckTasks.length === 0 ? (
          <p className="text-sm text-on-surface-variant">Nobody is flagged stuck.</p>
        ) : (
          stuckTasks.map((t) => (
            <div
              key={t.id}
              className="rounded-xl bg-surface-container/75 border border-warning/40 p-3 flex items-center justify-between gap-4"
            >
              <div>
                <div className="text-sm font-medium">
                  {t.employee_name} — {t.title}
                </div>
                <div className="text-xs text-warning mt-0.5">{t.stuck_note}</div>
              </div>
              <span className="font-mono text-xs text-on-surface-variant shrink-0">
                {t.stuck_since ? new Date(t.stuck_since).toLocaleDateString() : ""}
              </span>
            </div>
          ))
        )}
      </section>
    </div>
  );
}