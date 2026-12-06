import { type DragEvent, useEffect, useMemo, useRef, useState } from "react";
import { AnalyticsView } from "./components/AnalyticsView";
import { SiriusLogo } from "./components/SiriusLogo";
import { SettingsView } from "./components/SettingsView";
import { TaskModal } from "./components/TaskModal";
import {
  clearReviewedTasks,
  createTask,
  deleteAllData,
  deleteEmployee,
  deleteTask,
  listEmployees,
  listTasks,
  moveTaskStatus,
  updateTask,
  type EmployeeSummary,
  type TaskInput,
  type TaskRow,
  type TaskStatus,
} from "./lib/tasks";

type ActivePage = "board" | "analytics" | "settings";
type FilterMode = "all" | "stuck" | "due";

const COLUMNS: { status: TaskStatus; label: string; dot: string; ring: string }[] = [
  { status: "requested", label: "Requested", dot: "bg-tertiary", ring: "border-outline-variant/70" },
  { status: "processed", label: "Processed", dot: "bg-primary", ring: "border-primary/35" },
  { status: "reviewed", label: "Reviewed", dot: "bg-secondary", ring: "border-outline-variant/70" },
];

export default function App() {
  const [employees, setEmployees] = useState<EmployeeSummary[]>([]);
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [page, setPage] = useState<ActivePage>("board");
  const [selectedPerson, setSelectedPerson] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskRow | null>(null);
  const [draggedTask, setDraggedTask] = useState<TaskRow | null>(null);
  const [dropTarget, setDropTarget] = useState<TaskStatus | null>(null);
  const [confirmSidebarEmpId, setConfirmSidebarEmpId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const didDragRef = useRef(false);

  async function refresh() {
    const [emps, rows] = await Promise.all([listEmployees(), listTasks()]);
    setEmployees(emps);
    setTasks(rows);
    if (selectedPerson !== "ALL" && !emps.some((e) => e.name === selectedPerson)) {
      setSelectedPerson("ALL");
    }
  }

  useEffect(() => {
    refresh().catch((err) => setError(String(err)));
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!(e.metaKey || e.ctrlKey)) return;
      const key = e.key.toLowerCase();
      if (key === "k") {
        e.preventDefault();
        setPage("board");
        setTimeout(() => searchRef.current?.focus(), 0);
      } else if (key === "n") {
        e.preventDefault();
        setEditingTask(null);
        setModalOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const visibleTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter((t) => {
      if (selectedPerson !== "ALL" && t.employee_name !== selectedPerson) return false;
      if (filterMode === "stuck" && !t.stuck_note) return false;
      if (filterMode === "due" && (!t.follow_up_at || Date.parse(t.follow_up_at) > Date.now())) {
        return false;
      }
      if (!q) return true;
      return `${t.title} ${t.description ?? ""} ${t.stuck_note ?? ""} ${t.employee_name}`
        .toLowerCase()
        .includes(q);
    });
  }, [tasks, selectedPerson, filterMode, query]);

  async function handleSave(input: TaskInput, existingId: number | null) {
    setError(null);
    try {
      if (existingId == null) {
        await createTask(input);
      } else {
        await updateTask(existingId, input);
      }
      await refresh();
    } catch (err) {
      setError(String(err));
      throw err;
    }
  }

  async function handleDelete(id: number) {
    setError(null);
    try {
      await deleteTask(id);
      await refresh();
    } catch (err) {
      setError(String(err));
      throw err;
    }
  }

  async function handleDrop(e: DragEvent<HTMLDivElement>, targetStatus: TaskStatus) {
    e.preventDefault();
    const droppedId = e.dataTransfer.getData("text/plain");
    const moving = draggedTask ?? tasks.find((t) => String(t.id) === droppedId) ?? null;
    setDraggedTask(null);
    setDropTarget(null);
    if (!moving || moving.status === targetStatus) return;

    setError(null);
    const now = new Date().toISOString();
    setTasks((prev) =>
      prev.map((t) => (t.id === moving.id ? { ...t, status: targetStatus, updated_at: now } : t))
    );

    try {
      await moveTaskStatus(moving.id, targetStatus);
    } catch (err) {
      setError(String(err));
      await refresh();
    }
  }

  async function handleSidebarDeleteEmployee(emp: EmployeeSummary) {
    setError(null);
    try {
      await deleteEmployee(emp.id);
      setConfirmSidebarEmpId(null);
      if (selectedPerson === emp.name) {
        setSelectedPerson("ALL");
      }
      await refresh();
    } catch (err) {
      setError(String(err));
    }
  }

  async function runMaintenance(fn: () => Promise<void>) {
    setError(null);
    try {
      await fn();
      await refresh();
    } catch (err) {
      setError(String(err));
    }
  }

  function cycleFilter() {
    setFilterMode((prev) => (prev === "all" ? "stuck" : prev === "stuck" ? "due" : "all"));
  }

  const headerTitle =
    page === "analytics"
      ? "Analytics"
      : page === "settings"
        ? "Settings"
        : selectedPerson === "ALL"
          ? "All People"
          : selectedPerson;

  return (
    <div className="min-h-screen w-full bg-surface grid grid-cols-1 md:grid-cols-[240px_1fr]">
      <aside className="bg-surface-container-low/80 backdrop-blur-xl border-b md:border-b-0 md:border-r border-outline-variant/60 p-4 flex flex-col justify-between gap-6">
        <div className="flex flex-col gap-6">
          <div className="p-4 rounded-2xl bg-surface-container/75 border border-outline-variant/80 flex items-center gap-2.5">
            <div className="w-8 h-8 shrink-0 rounded-xl bg-surface-container-high border border-outline-variant flex items-center justify-center">
              <SiriusLogo className="w-5.5 h-5.5 text-white" />
            </div>
            <div>
              <div className="font-headline text-base font-semibold">SIRIUS</div>
              <div className="text-xs text-on-surface-variant">Member Task Tracker</div>
            </div>
          </div>

          <nav aria-label="People" className="flex flex-col gap-1">
            <span className="text-xs text-outline px-2 mb-1">People</span>

            <button
              type="button"
              onClick={() => {
                setPage("board");
                setSelectedPerson("ALL");
                setConfirmSidebarEmpId(null);
              }}
              className={`w-full px-3 py-2 rounded-xl flex items-center justify-between text-sm ${
                page === "board" && selectedPerson === "ALL"
                  ? "bg-primary-container/80 border border-primary/50 text-on-primary-container"
                  : "text-on-surface-variant hover:bg-surface-container-high/70 hover:text-on-surface"
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="icon">group</span>
                All People
              </span>
              <span className="font-mono text-xs tabular-nums">{tasks.length}</span>
            </button>

            {employees.map((emp) => {
              const active = page === "board" && selectedPerson === emp.name;
              const confirming = confirmSidebarEmpId === emp.id;

              return (
                <div
                  key={emp.id}
                  className={`group rounded-xl flex items-center gap-1 pr-1 ${
                    active
                      ? "bg-primary-container/80 border border-primary/50 text-on-primary-container"
                      : "text-on-surface-variant hover:bg-surface-container-high/70 hover:text-on-surface"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setPage("board");
                      setSelectedPerson(emp.name);
                      setConfirmSidebarEmpId(null);
                    }}
                    className="flex-1 min-w-0 px-3 py-2 flex items-center justify-between gap-2 text-sm text-left"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span className="icon">person</span>
                      <span className="truncate">{emp.name}</span>
                    </span>
                    <span className="font-mono text-xs tabular-nums">{emp.task_count}</span>
                  </button>

                  {confirming ? (
                    <button
                      type="button"
                      onClick={() => handleSidebarDeleteEmployee(emp)}
                      aria-label={`Confirm delete ${emp.name}`}
                      className="px-2 py-1 rounded-lg bg-error-container text-on-error-container text-[11px] font-medium shrink-0"
                    >
                      Del
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmSidebarEmpId(emp.id)}
                      aria-label={`Delete ${emp.name}`}
                      title={`Delete ${emp.name} and their tasks`}
                      className="w-7 h-7 rounded-lg flex items-center justify-center opacity-60 group-hover:opacity-100 hover:text-error shrink-0"
                    >
                      <span className="icon">delete</span>
                    </button>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        <nav aria-label="Utilities" className="pt-4 border-t border-outline-variant/50 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => {
              setPage("analytics");
              setConfirmSidebarEmpId(null);
            }}
            className={`w-full px-3 py-2 rounded-xl flex items-center gap-2 text-sm ${
              page === "analytics"
                ? "bg-primary-container/80 border border-primary/50 text-on-primary-container"
                : "text-on-surface-variant hover:bg-surface-container-high/70 hover:text-on-surface"
            }`}
          >
            <span className="icon">bar_chart</span>
            Analytics
          </button>
          <button
            type="button"
            onClick={() => {
              setPage("settings");
              setConfirmSidebarEmpId(null);
            }}
            className={`w-full px-3 py-2 rounded-xl flex items-center gap-2 text-sm ${
              page === "settings"
                ? "bg-primary-container/80 border border-primary/50 text-on-primary-container"
                : "text-on-surface-variant hover:bg-surface-container-high/70 hover:text-on-surface"
            }`}
          >
            <span className="icon">settings</span>
            Settings
          </button>
        </nav>
      </aside>

      <main className="p-6 flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="font-headline text-2xl font-semibold">{headerTitle}</h1>
            {page === "board" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container/80 border border-outline-variant text-xs text-on-surface-variant tabular-nums">
                <span className="w-2 h-2 rounded-full bg-primary" />
                {visibleTasks.length} tasks
              </span>
            )}
          </div>

          {page === "board" && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center w-64 rounded-full bg-surface-container/80 border border-outline-variant px-3 py-1.5 focus-within:border-primary/70">
                <span className="icon text-on-surface-variant mr-2">search</span>
                <input
                  ref={searchRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search tasks..."
                  className="w-full bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={cycleFilter}
                className="px-4 py-2 rounded-full bg-surface-container/80 border border-outline-variant text-sm hover:bg-surface-container-high"
              >
                Filter: {filterMode}
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingTask(null);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-primary text-on-primary text-sm font-semibold hover:bg-secondary"
              >
                <span className="icon">add</span>
                New Task
              </button>
            </div>
          )}
        </div>

        {error && <p className="text-sm text-error">{error}</p>}

        {page === "analytics" ? (
          <AnalyticsView
            employees={employees}
            tasks={tasks}
            onSelectPerson={(name) => {
              setSelectedPerson(name);
              setPage("board");
            }}
          />
        ) : page === "settings" ? (
          <SettingsView
            employees={employees}
            tasks={tasks}
            onClearReviewed={() => runMaintenance(clearReviewedTasks)}
            onDeleteEmployee={(id) => runMaintenance(() => deleteEmployee(id))}
            onDeleteAll={() => runMaintenance(deleteAllData)}
          />
        ) : (
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {COLUMNS.map((col) => {
              const colTasks = visibleTasks.filter((t) => t.status === col.status);
              const isOver = dropTarget === col.status && draggedTask?.status !== col.status;

              return (
                <div
                  key={col.status}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    if (dropTarget !== col.status) setDropTarget(col.status);
                  }}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                      setDropTarget((prev) => (prev === col.status ? null : prev));
                    }
                  }}
                  onDrop={(e) => handleDrop(e, col.status)}
                  className={`rounded-3xl bg-surface-container-low/60 backdrop-blur-xl border ${
                    isOver ? "border-primary bg-primary-container/15" : col.ring
                  } p-4 flex flex-col gap-4 transition-colors`}
                >
                  <header className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${col.dot}`} />
                      <h2 className="font-headline text-lg font-semibold">{col.label}</h2>
                    </div>
                    <span className="min-w-6 h-6 px-2 rounded-full bg-surface-container-highest border border-outline-variant font-mono text-xs flex items-center justify-center tabular-nums">
                      {colTasks.length}
                    </span>
                  </header>

                  <div className="flex flex-col gap-2 min-h-32">
                    {colTasks.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-outline-variant/60 py-8 text-center text-xs text-on-surface-variant">
                        Drop tasks here
                      </div>
                    ) : (
                      colTasks.map((task) => (
                        <div
                          key={task.id}
                          role="button"
                          tabIndex={0}
                          draggable
                          onDragStart={(e) => {
                            didDragRef.current = true;
                            setDraggedTask(task);
                            e.dataTransfer.effectAllowed = "move";
                            e.dataTransfer.setData("text/plain", String(task.id));
                          }}
                          onDragEnd={() => {
                            setDraggedTask(null);
                            setDropTarget(null);
                            setTimeout(() => {
                              didDragRef.current = false;
                            }, 0);
                          }}
                          onClick={() => {
                            if (didDragRef.current) return;
                            setEditingTask(task);
                            setModalOpen(true);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setEditingTask(task);
                              setModalOpen(true);
                            }
                          }}
                          className={`text-left p-4 rounded-2xl bg-surface-container/75 border ${
                            task.stuck_note ? "border-warning/60" : "border-outline-variant"
                          } hover:bg-surface-container-high/85 hover:border-primary/60 cursor-grab active:cursor-grabbing flex flex-col gap-2 ${
                            draggedTask?.id === task.id ? "opacity-50" : ""
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs text-primary tabular-nums">
                              TSK-{String(task.id).padStart(3, "0")}
                            </span>
                            {task.stuck_note ? (
                              <span className="px-2 py-0.5 rounded-full bg-warning/15 border border-warning/40 text-warning text-xs">
                                Stuck
                              </span>
                            ) : (
                              <span className="text-xs text-on-surface-variant">
                                {task.employee_name}
                              </span>
                            )}
                          </div>

                          <div>
                            <h3 className="font-title text-[15px] font-semibold">{task.title}</h3>
                            {task.description && (
                              <p className="text-xs text-on-surface-variant mt-1">
                                {task.description}
                              </p>
                            )}
                            {task.stuck_note && (
                              <p className="text-xs text-warning mt-1">Blocker: {task.stuck_note}</p>
                            )}
                          </div>

                          <div className="pt-2 border-t border-outline-variant/50 flex items-center justify-between text-xs text-on-surface-variant font-mono tabular-nums">
                            <span>{task.employee_name}</span>
                            <span>
                              {new Date(task.follow_up_at ?? task.updated_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </main>

      {modalOpen && (
        <TaskModal
          employees={employees.map((e) => e.name)}
          defaultEmployee={selectedPerson === "ALL" ? "" : selectedPerson}
          editing={editingTask}
          onClose={() => setModalOpen(false)}
          onSave={handleSave}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}