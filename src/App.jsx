
import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Circle,
  ListTodo,
  LogOut,
  Plus,
  Trash2,
  Pencil,
  X,
  LoaderCircle
} from "lucide-react";
import { isConfigured, supabase } from "./supabase";

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [tasks, setTasks] = useState([]);
  const [taskText, setTaskText] = useState("");
  const [taskBusy, setTaskBusy] = useState(false);
  const [filter, setFilter] = useState("all");
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState("");

  useEffect(() => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: listener } =
      supabase.auth.onAuthStateChange((_event, nextSession) => {
        setSession(nextSession);
      });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user) loadTasks();
    else setTasks([]);
  }, [session?.user?.id]);

  async function loadTasks() {
    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) setMessage(error.message);
    else setTasks(data || []);
  }

  async function handleAuth(event) {
    event.preventDefault();
    setMessage("");
    setAuthBusy(true);

    const action =
      authMode === "login"
        ? supabase.auth.signInWithPassword({
            email: email.trim(),
            password
          })
        : supabase.auth.signUp({
            email: email.trim(),
            password
          });

    const { error, data } = await action;
    setAuthBusy(false);

    if (error) {
      setMessage(error.message);
    } else if (authMode === "signup" && !data.session) {
      setMessage(
        "Account created. Check your email to confirm your address, then sign in."
      );
    } else {
      setMessage("");
    }
  }

  async function addTask(event) {
    event.preventDefault();

    const title = taskText.trim();
    if (!title || !session?.user) return;

    setTaskBusy(true);

    const { data, error } = await supabase
      .from("tasks")
      .insert({
        title,
        user_id: session.user.id
      })
      .select()
      .single();

    setTaskBusy(false);

    if (error) {
      setMessage(error.message);
    } else {
      setTasks(current => [data, ...current]);
      setTaskText("");
      setMessage("");
    }
  }

  async function toggleTask(task) {
    const { data, error } = await supabase
      .from("tasks")
      .update({ is_complete: !task.is_complete })
      .eq("id", task.id)
      .select()
      .single();

    if (error) setMessage(error.message);
    else {
      setTasks(current =>
        current.map(item => item.id === task.id ? data : item)
      );
    }
  }

  async function deleteTask(id) {
    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", id);

    if (error) setMessage(error.message);
    else {
      setTasks(current => current.filter(task => task.id !== id));
    }
  }

  async function saveEdit(id) {
    const title = editingText.trim();
    if (!title) return;

    const { data, error } = await supabase
      .from("tasks")
      .update({ title })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      setMessage(error.message);
    } else {
      setTasks(current =>
        current.map(task => task.id === id ? data : task)
      );
      setEditingId(null);
      setEditingText("");
    }
  }

  const visibleTasks = useMemo(
    () =>
      tasks.filter(task => {
        if (filter === "active") return !task.is_complete;
        if (filter === "completed") return task.is_complete;
        return true;
      }),
    [tasks, filter]
  );

  const remaining = tasks.filter(task => !task.is_complete).length;

  if (!isConfigured) return <SetupScreen />;

  if (loading) {
    return (
      <div className="center">
        <LoaderCircle className="spin" />
        Loading NovaTask…
      </div>
    );
  }

  if (!session) {
    return (
      <main className="auth-wrap">
        <section className="auth-card">
          <div className="brand-mark">
            <ListTodo size={25} />
          </div>

          <p className="eyebrow">TEAM NOVA MINDS</p>

          <h1>
            Make room for
            <br />
            <span>what matters.</span>
          </h1>

          <p className="muted">
            A simple space to organise your day, one task at a time.
          </p>

          <form onSubmit={handleAuth} className="auth-form">
            <label>Email address</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />

            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              minLength="6"
              required
            />

            <button className="primary full" disabled={authBusy}>
              {authBusy
                ? "Please wait…"
                : authMode === "login"
                  ? "Sign in"
                  : "Create account"}
            </button>
          </form>

          <p className="switch-auth">
            {authMode === "login"
              ? "New to NovaTask?"
              : "Already have an account?"}

            <button
              onClick={() => {
                setAuthMode(
                  authMode === "login" ? "signup" : "login"
                );
                setMessage("");
              }}
            >
              {authMode === "login"
                ? "Create account"
                : "Sign in"}
            </button>
          </p>

          {message && <p className="notice">{message}</p>}
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark small">
            <ListTodo size={20} />
          </span>
          <strong>NovaTask</strong>
        </div>

        <div className="user-area">
          <span>{session.user.email}</span>
          <button
            className="icon-btn"
            aria-label="Sign out"
            title="Sign out"
            onClick={() => supabase.auth.signOut()}
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <section className="content">
        <p className="eyebrow">YOUR PERSONAL WORKSPACE</p>

        <h1>
          Today, made <span>simpler.</span>
        </h1>

        <p className="muted">
          Capture your tasks. Keep moving forward.
        </p>

        <div className="stats">
          <div>
            <strong>{tasks.length}</strong>
            <span>Total tasks</span>
          </div>
          <div>
            <strong>{remaining}</strong>
            <span>Still to do</span>
          </div>
          <div>
            <strong>{tasks.length - remaining}</strong>
            <span>Completed</span>
          </div>
        </div>

        <form className="add-form" onSubmit={addTask}>
          <Plus size={20} />

          <input
            value={taskText}
            onChange={e => setTaskText(e.target.value)}
            placeholder="What needs to get done?"
            maxLength="160"
            aria-label="New task"
          />

          <button
            className="primary"
            disabled={taskBusy || !taskText.trim()}
          >
            {taskBusy ? "Adding…" : "Add task"}
          </button>
        </form>

        <div className="task-heading">
          <h2>Your tasks</h2>

          <div className="filters">
            {["all", "active", "completed"].map(item => (
              <button
                key={item}
                className={
                  filter === item ? "filter active" : "filter"
                }
                onClick={() => setFilter(item)}
              >
                {item[0].toUpperCase() + item.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {message && <p className="notice">{message}</p>}

        <section className="task-list">
          {visibleTasks.length === 0 ? (
            <div className="empty">
              <ListTodo size={30} />
              <strong>
                {tasks.length
                  ? "Nothing in this view"
                  : "Your list is clear"}
              </strong>
              <span>
                {tasks.length
                  ? "Try another filter."
                  : "Add your first task above to get started."}
              </span>
            </div>
          ) : (
            visibleTasks.map(task => (
              <article className="task-row" key={task.id}>
                <button
                  className={
                    task.is_complete ? "check checked" : "check"
                  }
                  onClick={() => toggleTask(task)}
                  aria-label={
                    task.is_complete
                      ? "Mark active"
                      : "Mark complete"
                  }
                >
                  {task.is_complete
                    ? <Check size={17} />
                    : <Circle size={19} />}
                </button>

                {editingId === task.id ? (
                  <input
                    className="edit-input"
                    value={editingText}
                    onChange={e => setEditingText(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === "Enter") saveEdit(task.id);
                      if (e.key === "Escape") setEditingId(null);
                    }}
                    autoFocus
                  />
                ) : (
                  <span
                    className={
                      task.is_complete
                        ? "task-title done"
                        : "task-title"
                    }
                  >
                    {task.title}
                  </span>
                )}

                <div className="task-actions">
                  {editingId === task.id ? (
                    <>
                      <button
                        className="icon-btn"
                        onClick={() => saveEdit(task.id)}
                        aria-label="Save"
                      >
                        <Check size={17} />
                      </button>

                      <button
                        className="icon-btn"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancel"
                      >
                        <X size={17} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="icon-btn"
                        onClick={() => {
                          setEditingId(task.id);
                          setEditingText(task.title);
                        }}
                        aria-label="Edit task"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        className="icon-btn danger"
                        onClick={() => deleteTask(task.id)}
                        aria-label="Delete task"
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))
          )}
        </section>

        <footer>
          Built with care by <strong>Team Nova Minds</strong>
          {" "}· ATF Team Warmup
        </footer>
      </section>
    </main>
  );
}

function SetupScreen() {
  return (
    <main className="setup-wrap">
      <section className="setup-card">
        <div className="brand-mark">
          <ListTodo size={25} />
        </div>

        <p className="eyebrow">TEAM NOVA MINDS</p>

        <h1>
          One quick setup
          <br />
          <span>before launch.</span>
        </h1>

        <p className="muted">
          Connect this app to a Supabase project to enable secure
          user accounts and task storage.
        </p>

        <ol>
          <li>Create a Supabase project.</li>
          <li>Run the SQL in <code>supabase/schema.sql</code>.</li>
          <li>
            Copy your Project URL and anon key into a local
            <code> .env </code>
            file using <code>.env.example</code>.
          </li>
        </ol>

        <p className="small-note">
          Never put your Supabase service-role key in this app
          or commit private credentials to GitHub.
        </p>
      </section>
    </main>
  );
}
