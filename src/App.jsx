
JSX

import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  Circle,
  ListTodo,
  LogOut,
  Plus,
  Trash2,
  Pencil,
  X,
  LoaderCircle,
  List,
  LayoutDashboard,
} from "lucide-react";
import { supabase, isConfigured } from "./supabase";

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState("login");
  const [tasks, setTasks] = useState([]);
  const [lists, setLists] = useState([]);
  const [activeList, setActiveList] = useState("all");
  const [filter, setFilter] = useState("all");
  const [newTask, setNewTask] = useState("");
  const [newList, setNewList] = useState("");
  const [editingTask, setEditingTask] = useState(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!isConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) setMessage(error.message);
      setSession(data?.session ?? null);
      setLoading(false);
    }).catch((error) => {
      if (mounted) {
        setMessage(error.message);
        setLoading(false);
      }
    });

    const { data } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
      }
    );

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (session?.user) {
      loadData();
    } else {
      setTasks([]);
      setLists([]);
    }
  }, [session?.user?.id]);

  async function authenticate(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      const result =
        authMode === "login"
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({ email, password });

      if (result.error) throw result.error;

      if (authMode === "signup" && !result.data.session) {
        setMessage("Account created. Check your email to confirm your account.");
      }
    } catch (error) {
      setMessage(error.message || "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  async function loadData() {
    if (!supabase || !session?.user) return;

    setBusy(true);
    setMessage("");

    try {
      const [taskResult, listResult] = await Promise.all([
        supabase
          .from("tasks")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("task_lists")
          .select("*")
          .order("created_at", { ascending: true }),
      ]);

      if (taskResult.error) throw taskResult.error;
      if (listResult.error) throw listResult.error;

      setTasks(taskResult.data || []);
      setLists(listResult.data || []);
    } catch (error) {
      setMessage(
        error.message ||
          "Could not load your tasks. Check your Supabase database setup."
      );
    } finally {
      setBusy(false);
    }
  }

  async function addTask(event) {
    event.preventDefault();

    const title = newTask.trim();
    if (!title || !session?.user) return;

    setBusy(true);

    try {
      const { data, error } = await supabase
        .from("tasks")
        .insert({
          title,
          user_id: session.user.id,
          is_complete: false,
          list_id: activeList === "all" ? null : activeList,
        })
        .select()
        .single();

      if (error) throw error;

      setTasks((current) => [data, ...current]);
      setNewTask("");
      setMessage("");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleTask(task) {
    const { error } = await supabase
      .from("tasks")
      .update({ is_complete: !task.is_complete })
      .eq("id", task.id);

    if (error) {
      setMessage(error.message);
      return;
    }

    setTasks((current) =>
      current.map((item) =>
        item.id === task.id
          ? { ...item, is_complete: !item.is_complete }
          : item
      )
    );
  }

  async function deleteTask(id) {
    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", id);

    if (error) {
      setMessage(error.message);
      return;
    }

    setTasks((current) => current.filter((task) => task.id !== id));
  }

  async function saveEdit(id) {
    const title = editingTitle.trim();
    if (!title) return;

    const { error } = await supabase
      .from("tasks")
      .update({ title })
      .eq("id", id);

    if (error) {
      setMessage(error.message);
      return;
    }

    setTasks((current) =>
      current.map((task) =>
        task.id === id ? { ...task, title } : task
      )
    );

    setEditingTask(null);
    setEditingTitle("");
  }

  async function createList(event) {
    event.preventDefault();

    const name = newList.trim();
    if (!name) return;

    const { data, error } = await supabase
      .from("task_lists")
      .insert({
        name,
        user_id: session.user.id,
      })
      .select()
      .single();

    if (error) {
      setMessage(error.message);
      return;
    }

    setLists((current) => [...current, data]);
    setNewList("");
    setActiveList(data.id);
  }

  async function deleteList(id) {
    const { error } = await supabase
      .from("task_lists")
      .delete()
      .eq("id", id);

    if (error) {
      setMessage(error.message);
      return;
    }

    setLists((current) => current.filter((list) => list.id !== id));
    setTasks((current) =>
      current.map((task) =>
        task.list_id === id ? { ...task, list_id: null } : task
      )
    );

    if (activeList === id) setActiveList("all");
  }

  async function renameList(id) {
    const name = window.prompt("Enter the new list name:");
    if (!name?.trim()) return;

    const { error } = await supabase
      .from("task_lists")
      .update({ name: name.trim() })
      .eq("id", id);

    if (error) {
      setMessage(error.message);
      return;
    }

    setLists((current) =>
      current.map((list) =>
        list.id === id ? { ...list, name: name.trim() } : list
      )
    );
  }

  async function logout() {
    const { error } = await supabase.auth.signOut();
    if (error) setMessage(error.message);
  }

  const visibleTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesList =
        activeList === "all"
          ? true
          : activeList === "uncategorized"
            ? !task.list_id
            : task.list_id === activeList;

      const matchesFilter =
        filter === "all"
          ? true
          : filter === "active"
            ? !task.is_complete
            : task.is_complete;

      return matchesList && matchesFilter;
    });
  }, [tasks, activeList, filter]);

  const completedCount = tasks.filter((task) => task.is_complete).length;
  const activeCount = tasks.length - completedCount;

  if (loading) {
    return (
      <div className="center">
        <LoaderCircle className="spin" size={32} />
        <p>Loading NovaTask...</p>
      </div>
    );
  }

  if (!isConfigured || !supabase) {
    return (
      <div className="center">
        <div className="setup-card">
          <h1>NovaTask setup required</h1>
          <p>Supabase configuration is missing. Check your GitHub Actions secrets.</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="auth-wrap">
        <form className="auth-card" onSubmit={authenticate}>
          <div className="brand-icon">
            <ListTodo size={30} />
          </div>
          <h1>NovaTask</h1>
          <p>Your tasks. Your progress. Your productivity.</p>

          <h2>{authMode === "login" ? "Welcome back" : "Create your account"}</h2>

          <label>Email address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />

          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            minLength={6}
            required
          />

          {message && <p className="notice">{message}</p>}

          <button className="primary full" disabled={busy}>
            {busy
              ? "Please wait..."
              : authMode === "login"
                ? "Log in"
                : "Create account"}
          </button>

          <p className="switch-auth">
            {authMode === "login"
              ? "Don't have an account?"
              : "Already have an account?"}
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setAuthMode(authMode === "login" ? "signup" : "login");
                setMessage("");
              }}
            >
              {authMode === "login" ? "Sign up" : "Log in"}
            </button>
          </p>
        </form>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <ListTodo size={27} />
          <span>NovaTask</span>
        </div>

        <div className="user-area">
          <span>{session.user.email}</span>
          <button className="icon-button" onClick={logout} title="Log out">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <main className="content">
        <section className="welcome">
          <div>
            <p className="eyebrow">YOUR PRODUCTIVITY SPACE</p>
            <h1>My tasks</h1>
            <p>Plan your work and make progress every day.</p>
          </div>
        </section>

        <section className="stats">
          <div className="stat-card">
            <span>Total tasks</span>
            <strong>{tasks.length}</strong>
          </div>
          <div className="stat-card">
            <span>Active</span>
            <strong>{activeCount}</strong>
          </div>
          <div className="stat-card">
            <span>Completed</span>
            <strong>{completedCount}</strong>
          </div>
        </section>

        {message && <div className="notice">{message}</div>}

        <div className="workspace">
          <aside className="sidebar">
            <h3>MY WORKSPACE</h3>

            <button
              className={`nav-item ${activeList === "all" ? "selected" : ""}`}
              onClick={() => setActiveList("all")}
            >
              <LayoutDashboard size={18} />
              All tasks
              <span>{tasks.length}</span>
            </button>

            <button
              className={`nav-item ${activeList === "uncategorized" ? "selected" : ""}`}
              onClick={() => setActiveList("uncategorized")}
            >
              <List size={18} />
              Uncategorized
            </button>

            <h3 className="list-heading">CUSTOM LISTS</h3>

            {lists.map((list) => (
              <div className="list-row" key={list.id}>
                <button
                  className={`nav-item ${activeList === list.id ? "selected" : ""}`}
                  onClick={() => setActiveList(list.id)}
                >
                  <List size={17} />
                  {list.name}
                </button>
                <button
                  className="small-icon"
                  onClick={() => renameList(list.id)}
                  title="Rename list"
                >
                  <Pencil size={14} />
                </button>
                <button
                  className="small-icon"
                  onClick={() => deleteList(list.id)}
                  title="Delete list"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}

            <form className="new-list-form" onSubmit={createList}>
              <input
                value={newList}
                onChange={(e) => setNewList(e.target.value)}
                placeholder="New list name"
              />
              <button className="small-add" type="submit" title="Create list">
                <Plus size={17} />
              </button>
            </form>
          </aside>

          <section className="task-panel">
            <div className="task-heading">
              <h2>
                {activeList === "all"
                  ? "All tasks"
                  : activeList === "uncategorized"
                    ? "Uncategorized"
                    : lists.find((list) => list.id === activeList)?.name || "Tasks"}
              </h2>
              <span>{visibleTasks.length} tasks</span>
            </div>

            <form className="add-task-form" onSubmit={addTask}>
              <input
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                placeholder="What needs to be done?"
                required
              />
              <button className="primary" type="submit" disabled={busy}>
                <Plus size={18} /> Add task
              </button>
            </form>

            <div className="filters">
              {["all", "active", "completed"].map((item) => (
                <button
                  key={item}
                  className={filter === item ? "filter active-filter" : "filter"}
                  onClick={() => setFilter(item)}
                >
                  {item.charAt(0).toUpperCase() + item.slice(1)}
                </button>
              ))}
            </div>

            <div className="task-list">
              {visibleTasks.length === 0 ? (
                <div className="empty-state">
                  <ListTodo size={36} />
                  <h3>No tasks yet</h3>
                  <p>Add a task to get started.</p>
                </div>
              ) : (
                visibleTasks.map((task) => (
                  <div className="task-item" key={task.id}>
                    <button
                      className="check-button"
                      onClick={() => toggleTask(task)}
                      title="Toggle completion"
                    >
                      {task.is_complete ? (
                        <Check size={20} />
                      ) : (
                        <Circle size={20} />
                      )}
                    </button>

                    {editingTask === task.id ? (
                      <form
                        className="edit-form"
                        onSubmit={(e) => {
                          e.preventDefault();
                          saveEdit(task.id);
                        }}
                      >
                        <input
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          autoFocus
                        />
                        <button type="submit" className="small-icon">
                          <Check size={17} />
                        </button>
                        <button
                          type="button"
                          className="small-icon"
                          onClick={() => setEditingTask(null)}
                        >
                          <X size={17} />
                        </button>
                      </form>
                    ) : (
                      <>
                        <span
                          className={
                            task.is_complete ? "task-title completed" : "task-title"
                          }
                        >
                          {task.title}
                        </span>
                        <button
                          className="small-icon"
                          onClick={() => {
                            setEditingTask(task.id);
                            setEditingTitle(task.title);
                          }}
                          title="Edit task"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          className="small-icon delete-icon"
                          onClick={() => deleteTask(task.id)}
                          title="Delete task"
                        >
                          <Trash2 size={16} />
                        </button>
                      </>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        <footer>
          Built with care by <strong>Team Nova Minds</strong> · ATF Team Warmup
        </footer>
      </main>
    </div>
  );
}
