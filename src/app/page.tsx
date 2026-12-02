"use client";

import { useEffect, useMemo, useState, type DragEvent, type FormEvent } from "react";
import {
  Activity, ArrowDown, ArrowUp, Bell, CalendarDays, Check, ChevronDown,
  ChevronRight, CircleHelp, Command, Filter, Grip, LayoutGrid,
  List, LogOut, Menu, MoreHorizontal, Plus, Search, Settings2, SlidersHorizontal,
  Sparkles, Sun, UserRoundPlus, Users, X, Zap,
} from "lucide-react";
import { completedPercentage, filterTasks, isDueThisWeek, moveTask, type TaskPriority, type TaskRecord, type TaskStatus } from "@/lib/task-utils";
import { mapApiTask, taskToApiPriority, taskToApiStatus, type ApiMember, type ApiProject, type ApiTask } from "@/lib/api-mapping";

type Status = TaskStatus;
type Priority = TaskPriority;
type Task = TaskRecord;

const initialTasks: Task[] = [
  { id: 1, title: "Refine onboarding checklist", project: "Website redesign", status: "In progress", priority: "High", due: "Today", assignee: "Maya Chen", initials: "MC", color: "coral", tags: ["Design", "Onboarding"] },
  { id: 2, title: "Review navigation concepts", project: "Website redesign", status: "In review", priority: "Medium", due: "Today", assignee: "Leo Park", initials: "LP", color: "blue", tags: ["Design"] },
  { id: 3, title: "Set up component tokens", project: "Design system", status: "In progress", priority: "Urgent", due: "Dec 04", assignee: "Noah Williams", initials: "NW", color: "violet", tags: ["Engineering", "UI kit"] },
  { id: 4, title: "Add empty state illustrations", project: "Design system", status: "Done", priority: "Low", due: "Dec 05", assignee: "Maya Chen", initials: "MC", color: "coral", tags: ["Design"] },
  { id: 5, title: "Map billing edge cases", project: "Mobile app", status: "In progress", priority: "High", due: "Dec 06", assignee: "Arjun Mehta", initials: "AM", color: "amber", tags: ["Product", "Research"] },
  { id: 6, title: "Prepare beta feedback form", project: "Mobile app", status: "In review", priority: "Medium", due: "Dec 06", assignee: "Leo Park", initials: "LP", color: "blue", tags: ["Research"] },
  { id: 7, title: "Update password requirements", project: "Website redesign", status: "Done", priority: "Low", due: "Dec 08", assignee: "Arjun Mehta", initials: "AM", color: "amber", tags: ["Engineering"] },
  { id: 8, title: "Audit mobile breakpoints", project: "Design system", status: "In progress", priority: "Medium", due: "Dec 09", assignee: "Noah Williams", initials: "NW", color: "violet", tags: ["Engineering"] },
];
const columns: Status[] = ["To do", "In progress", "In review", "Done"];
const projects = ["All projects", "Website redesign", "Mobile app", "Design system"];
const people = ["Maya Chen", "Leo Park", "Arjun Mehta", "Noah Williams"];
const initials = ["MC", "LP", "AM", "NW"];
const tones = ["coral", "blue", "amber", "violet"];

async function fetchServerWorkspace() {
  const [projectsResponse, tasksResponse] = await Promise.all([fetch("/api/projects"), fetch("/api/tasks")]);
  const projectsData = await projectsResponse.json();
  const tasksData = await tasksResponse.json();
  if (!projectsResponse.ok || !tasksResponse.ok) throw new Error(projectsData.error || tasksData.error || "Could not load your workspace.");
  const serverProjects = projectsData.projects as ApiProject[];
  const serverTasks = (tasksData.tasks as ApiTask[]).map(mapApiTask);
  const membersById = new Map<string, ApiMember>();
  for (const project of serverProjects) for (const { user, role } of project.members) membersById.set(user.id, { ...user, role });
  const members = Array.from(membersById.values());
  return { serverProjects, serverTasks, members };
}

function Avatar({ task, size = "normal" }: { task: Task; size?: "normal" | "small" }) {
  return <span className={`avatar ${task.color} ${size === "small" ? "avatar-small" : ""}`} title={task.assignee}>{task.initials}</span>;
}

function TaskCard({ task, onDragStart, onStatus, onOpen }: { task: Task; onDragStart: (event: DragEvent, id: number) => void; onStatus: (id: number) => void; onOpen: (task: Task) => void }) {
  return <article draggable onDragStart={(event) => onDragStart(event, task.id)} className="task-card" onClick={() => onOpen(task)}>
    <div className="task-card-top"><span className="project-dot" /> <span>{task.project}</span><button className="icon-quiet card-menu" aria-label="Open task details" onClick={(event) => { event.stopPropagation(); onOpen(task); }}><MoreHorizontal size={17} /></button></div>
    <button className={`task-check ${task.status === "Done" ? "checked" : ""}`} aria-label={task.status === "Done" ? "Mark in progress" : "Mark done"} onClick={(event) => { event.stopPropagation(); onStatus(task.id); }}>{task.status === "Done" && <Check size={12} strokeWidth={3} />}</button>
    <h3>{task.title}</h3>
    <div className="task-tags">{task.tags.map(tag => <span className={`tag tag-${tag.toLowerCase().replaceAll(" ", "-")}`} key={tag}>{tag}</span>)}</div>
    <div className="task-card-bottom"><span className={`priority priority-${task.priority.toLowerCase()}`}>{task.priority === "Urgent" ? <Zap size={12} fill="currentColor" /> : task.priority === "High" ? <ArrowUp size={12} /> : task.priority === "Low" ? <ArrowDown size={12} /> : <span className="priority-dash" />} {task.priority}</span><span className="due-date"><CalendarDays size={13} />{task.due}</span><Avatar task={task} size="small" /></div>
  </article>;
}

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [project, setProject] = useState("All projects");
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const [priorityFirst, setPriorityFirst] = useState(true);
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"Board" | "List">("Board");
  const [modal, setModal] = useState(false);
  const [selected, setSelected] = useState<Task | null>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [dark, setDark] = useState(false);
  const [notice, setNotice] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formProject, setFormProject] = useState("Website redesign");
  const [formPriority, setFormPriority] = useState<Priority>("Medium");
  const [formStatus, setFormStatus] = useState<Status>("In progress");
  const [account, setAccount] = useState<{ id: string; name: string; email: string } | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [serverProjects, setServerProjects] = useState<ApiProject[]>([]);
  const [serverMembers, setServerMembers] = useState<ApiMember[]>([]);
  const [projectNames, setProjectNames] = useState(projects.slice(1));
  const [projectModal, setProjectModal] = useState(false);
  const [projectNameInput, setProjectNameInput] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteError, setInviteError] = useState("");
  const [formError, setFormError] = useState("");
  const [formDueDate, setFormDueDate] = useState("");
  const [formPerson, setFormPerson] = useState(people[0]);

  useEffect(() => {
    const saved = localStorage.getItem("taskflow.tasks");
    if (saved) { try { setTasks(JSON.parse(saved) as Task[]); } catch { localStorage.removeItem("taskflow.tasks"); } }
    const savedProjects = localStorage.getItem("taskflow.projects");
    if (savedProjects) { try { setProjectNames(JSON.parse(savedProjects) as string[]); } catch { localStorage.removeItem("taskflow.projects"); } }
    setDark(localStorage.getItem("taskflow.theme") === "dark");
    void (async () => {
      try {
        const response = await fetch("/api/auth/me");
        if (response.ok) {
          const data = await response.json();
          const workspace = await fetchServerWorkspace();
          setAccount(data.user);
          setServerProjects(workspace.serverProjects);
          setServerMembers(workspace.members);
          setTasks(workspace.serverTasks);
          if (workspace.serverProjects[0]) setFormProject(workspace.serverProjects[0].name);
          setFormPerson(data.user.id);
        }
      } catch { setNotice("Could not connect to your account. The sample workspace is still available."); }
      finally { setAuthReady(true); }
    })();
  }, []);
  useEffect(() => { if (typeof window !== "undefined" && authReady && !account) localStorage.setItem("taskflow.tasks", JSON.stringify(tasks)); }, [tasks, account, authReady]);
  useEffect(() => { if (typeof window !== "undefined" && authReady && !account) localStorage.setItem("taskflow.projects", JSON.stringify(projectNames)); }, [projectNames, account, authReady]);
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; if (typeof window !== "undefined") localStorage.setItem("taskflow.theme", dark ? "dark" : "light"); }, [dark]);
  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      const typing = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || (event.target instanceof HTMLElement && event.target.isContentEditable);
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); document.querySelector<HTMLInputElement>(".global-search input")?.focus(); }
      else if (!typing && event.key.toLowerCase() === "n") { event.preventDefault(); setModal(true); }
      else if (event.key === "Escape") { setModal(false); setSelected(null); setProjectMenuOpen(false); }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    if (!account) return;
    const timer = window.setInterval(() => {
      void fetchServerWorkspace().then(workspace => {
        setServerProjects(workspace.serverProjects);
        setServerMembers(workspace.members);
        setTasks(workspace.serverTasks);
      }).catch(() => setNotice("Sync paused. Check your connection and try again."));
    }, 8000);
    return () => window.clearInterval(timer);
  }, [account]);

  const filtered = useMemo(() => [...filterTasks(tasks, project, query)].sort((a, b) => {
    const rank: Record<Priority, number> = { Urgent: 0, High: 1, Medium: 2, Low: 3 };
    return priorityFirst ? rank[a.priority] - rank[b.priority] : rank[b.priority] - rank[a.priority];
  }), [tasks, project, query, priorityFirst]);
  const done = tasks.filter(task => task.status === "Done").length;
  const dueSoon = tasks.filter(task => isDueThisWeek(task));
  const urgentCount = tasks.filter(task => task.priority === "Urgent" && task.status !== "Done").length;
  const completion = completedPercentage(tasks);
  const projectOptions = account ? serverProjects.map(item => item.name) : projectNames;
  const projectFilters = ["All projects", ...projectOptions];

  async function refreshWorkspace() {
    const workspace = await fetchServerWorkspace();
    setServerProjects(workspace.serverProjects);
    setServerMembers(workspace.members);
    setTasks(workspace.serverTasks);
  }
  async function updateStatus(id: number, status: Status) {
    const task = tasks.find(item => item.id === id);
    if (!task) return;
    setTasks(prev => moveTask(prev, id, status));
    if (account && task.serverId) {
      const response = await fetch(`/api/tasks/${task.serverId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: taskToApiStatus(status) }) });
      if (!response.ok) { await refreshWorkspace(); setNotice("Task update did not save. Your latest server data was restored."); }
    }
  }
  function toggleDone(id: number) {
    const task = tasks.find(item => item.id === id);
    if (task) void updateStatus(id, task.status === "Done" ? "In progress" : "Done");
  }
  async function addTask(event: FormEvent) {
    event.preventDefault(); setFormError("");
    if (!formTitle.trim()) return;
    if (account) {
      const selectedProject = serverProjects.find(item => item.name === formProject) ?? serverProjects[0];
      if (!selectedProject) { setFormError("Create a project before adding a task."); return; }
      const body = { title: formTitle.trim(), projectId: selectedProject.id, assigneeId: formPerson || null, status: taskToApiStatus(formStatus), priority: taskToApiPriority(formPriority), dueDate: formDueDate ? new Date(`${formDueDate}T00:00:00`).toISOString() : null };
      const response = await fetch("/api/tasks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok) { setFormError(data.error || "Could not save this task."); return; }
      const mapped = mapApiTask(data.task as ApiTask, tasks.length);
      setTasks(prev => [mapped, ...prev]);
    } else {
      const assignee = people.includes(formPerson) ? formPerson : people[0];
      const personIndex = Math.max(0, people.indexOf(assignee));
      setTasks(prev => [{ id: Date.now(), title: formTitle.trim(), project: formProject, status: formStatus, priority: formPriority, due: formDueDate ? new Intl.DateTimeFormat("en", { month: "short", day: "2-digit" }).format(new Date(`${formDueDate}T12:00:00`)) : "No due date", dueDate: formDueDate || null, assignee, initials: initials[personIndex], color: tones[personIndex], tags: ["New task"] }, ...prev]);
    }
    setFormTitle(""); setFormDueDate(""); setModal(false); setNotice("Task added to your workspace"); window.setTimeout(() => setNotice(""), 2600);
  }
  function dropTask(event: DragEvent, status: Status) { event.preventDefault(); const id = Number(event.dataTransfer.getData("task-id")); if (id) void updateStatus(id, status); }
  async function authenticate(event: FormEvent) {
    event.preventDefault(); setAuthError(""); setAuthBusy(true);
    try {
      const response = await fetch(`/api/auth/${authMode === "register" ? "register" : "login"}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(authMode === "register" ? { name: authName, email: authEmail, password: authPassword } : { email: authEmail, password: authPassword }) });
      const data = await response.json();
      if (!response.ok) { setAuthError(data.error || "Could not sign in."); return; }
      const workspace = await fetchServerWorkspace();
      setAccount(data.user); setServerProjects(workspace.serverProjects); setServerMembers(workspace.members); setTasks(workspace.serverTasks);
      setFormProject(workspace.serverProjects[0]?.name ?? "");
      setFormPerson(data.user.id); setAuthOpen(false); setAuthPassword(""); setNotice(authMode === "register" ? "Account created. Your workspace is ready." : "You’re signed in.");
    } catch { setAuthError("Could not connect to TaskFlow. Check the database setup and try again."); }
    finally { setAuthBusy(false); }
  }
  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAccount(null); setServerProjects([]); setServerMembers([]); setProject("All projects"); setFormPerson(people[0]);
    const saved = localStorage.getItem("taskflow.tasks");
    if (saved) { try { setTasks(JSON.parse(saved) as Task[]); } catch { setTasks(initialTasks); } } else setTasks(initialTasks);
    setNotice("Signed out. Your sample workspace is ready.");
  }
  async function createProject(event: FormEvent) {
    event.preventDefault();
    const name = projectNameInput.trim(); if (name.length < 2) return;
    if (account) {
      const response = await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
      const data = await response.json();
      if (!response.ok) { setFormError(data.error || "Could not create the project."); return; }
      await refreshWorkspace();
    } else {
      setProjectNames(prev => prev.includes(name) ? prev : [...prev, name]);
    }
    setFormProject(name); setProject(name); setProjectNameInput(""); setFormError(""); setProjectModal(false); setNotice("Project created.");
  }
  async function inviteMember(event: FormEvent) {
    event.preventDefault(); setInviteError("");
    const selectedProject = serverProjects.find(item => item.name === project) ?? serverProjects[0];
    if (!selectedProject) { setInviteError("Create a project first."); return; }
    const response = await fetch(`/api/projects/${selectedProject.id}/members`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: inviteEmail }) });
    const data = await response.json();
    if (!response.ok) { setInviteError(data.error || "Could not add this teammate."); return; }
    await refreshWorkspace(); setInviteEmail(""); setInviteOpen(false); setNotice(`${data.member.name} joined ${selectedProject.name}.`);
  }
  async function deleteTask(id: number) {
    const task = tasks.find(item => item.id === id);
    if (!task) return;
    if (account && task.serverId) {
      const response = await fetch(`/api/tasks/${task.serverId}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) { setNotice(data.error || "Could not delete this task."); return; }
    }
    setTasks(prev => prev.filter(item => item.id !== id)); setSelected(null); setNotice("Task deleted.");
  }

  return <main className={dark ? "app-shell dark" : "app-shell"}>
    <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
      <div className="brand-row"><div className="brand-mark"><span /><span /><span /><span /></div><span className="brand-name">taskflow</span><button className="icon-quiet sidebar-toggle" aria-label="Close menu" onClick={() => setMobileNav(false)}><X size={18} /></button></div>
      <button className="workspace-select" onClick={() => account ? setNotice(`${account.email} · signed in`) : setNotice("Studio North is sample data for this standalone demo.")}><span className="workspace-avatar">{account?.name.slice(0, 1).toUpperCase() ?? "S"}</span><span className="workspace-copy"><strong>{account ? `${account.name}'s workspace` : "Studio North"}</strong><small>{account ? "PostgreSQL workspace" : "Sample workspace"}</small></span><ChevronDown size={15} /></button>
      <div className="nav-group"><p className="nav-label">WORKSPACE</p><button className="nav-item" onClick={() => setNotice("The overview is shown on this page.")}><LayoutGrid size={17} /> Overview <span className="nav-count">⌘ 1</span></button><button className="nav-item active" onClick={() => setProject("All projects")}><Check size={17} /> My tasks <span className="nav-pill">{tasks.length - done}</span></button><button className="nav-item" onClick={() => setNotice("Calendar view is planned for a future release.")}><CalendarDays size={17} /> Calendar</button><button className="nav-item" onClick={() => setNotice("Reports view is planned for a future release.")}><Activity size={17} /> Reports</button></div>
      <div className="nav-group project-nav"><div className="nav-heading"><p className="nav-label">YOUR PROJECTS</p><button className="icon-quiet add-project" aria-label="Create project" onClick={() => { setProjectNameInput(""); setFormError(""); setProjectModal(true); }}><Plus size={16} /></button></div>{projectOptions.map((item, index) => <button key={item} className="nav-item project-link" onClick={() => setProject(item)}><span className={`mini-project mini-${index % 3}`} />{item}<span className="project-count">{account ? serverProjects.find(record => record.name === item)?._count?.tasks ?? 0 : tasks.filter(task => task.project === item).length}</span></button>)}</div>
      <div className="sidebar-bottom">{!account && <div className="upgrade-card"><div className="upgrade-icon"><Sparkles size={16} /></div><strong>Make room for more</strong><p>Sign in to keep your projects and tasks in PostgreSQL.</p><button onClick={() => { setAuthMode("register"); setAuthOpen(true); }}>Create an account <ChevronRight size={14} /></button><div className="upgrade-orbit" /></div>}<button className="nav-item" onClick={() => setNotice("Help documentation is available in the project README.")}><CircleHelp size={17} /> Help center</button><button className="nav-item" onClick={() => setNotice("Workspace settings are planned for a future release.")}><Settings2 size={17} /> Settings</button><div className="profile-row"><span className="avatar profile-avatar">{account?.name.split(/\s+/).map(part => part[0]).join("").slice(0, 2).toUpperCase() ?? "AD"}</span><span className="profile-copy"><strong>{account?.name ?? "Aadi Desai"}</strong><small>{account?.email ?? "Sample workspace"}</small></span><button className="icon-quiet" aria-label={account ? "Sign out" : "Sign in"} onClick={() => account ? void signOut() : setAuthOpen(true)}>{account ? <LogOut size={17} /> : <MoreHorizontal size={18} />}</button></div></div>
    </aside>
    {mobileNav && <button aria-label="Close navigation" className="nav-scrim" onClick={() => setMobileNav(false)} />}
    <section className="main-area">
      <header className="topbar"><div className="breadcrumb"><button className="icon-quiet mobile-menu" aria-label="Open navigation" onClick={() => setMobileNav(true)}><Menu size={20} /></button><span>Workspace</span><ChevronRight size={14} /><strong>My tasks</strong></div><div className="top-actions"><label className="global-search"><Search size={16} /><input aria-label="Search tasks" placeholder="Search anything..." value={query} onChange={event => setQuery(event.target.value)} /><kbd><Command size={10} /> K</kbd></label><button className="icon-quiet theme-toggle" aria-label="Toggle theme" onClick={() => setDark(value => !value)}><Sun size={17} /></button>{account && <button className="invite-button" onClick={() => { setInviteError(""); setInviteOpen(true); }}><UserRoundPlus size={15}/><span>Invite</span></button>}<button className="icon-quiet notification" aria-label="Notifications" onClick={() => setNotice("You’re all caught up. Notifications will appear here when connected.")}><Bell size={17} /><i /></button>{account ? <span className="avatar top-avatar" title={account.email}>{account.name.split(/\s+/).map(part => part[0]).join("").slice(0, 2).toUpperCase()}</span> : <button className="sign-in-button" onClick={() => { setAuthMode("login"); setAuthOpen(true); }}>Sign in</button>}</div></header>
      <div className="content-wrap">
        <section className="welcome-row"><div><div className="eyebrow"><span className="wave">✳</span> {new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(new Date()).toUpperCase()} {!account && <span className="demo-badge">SAMPLE WORKSPACE</span>}</div><h1>Your work, in <em>good flow.</em></h1><p className="welcome-subtitle">A little progress every day adds up. Here’s what’s moving.</p></div><button className="primary-button" onClick={() => setModal(true)}><Plus size={17} /> New task <kbd>N</kbd></button></section>
        <section className="stats-row" aria-label="Task summary"><article className="stat-card"><div className="stat-icon stat-lilac"><LayoutGrid size={17} /></div><span className="stat-label">OPEN TASKS</span><div className="stat-value">{tasks.length - done}</div><small>in this workspace</small></article><article className="stat-card"><div className="stat-icon stat-peach"><CalendarDays size={17} /></div><span className="stat-label">DUE THIS WEEK</span><div className="stat-value">{dueSoon.length}<span className="stat-change warning">{urgentCount} urgent</span></div><small>across {new Set(tasks.map(task => task.project)).size} projects</small></article><article className="stat-card progress-stat"><div className="stat-icon stat-mint"><Activity size={17} /></div><span className="stat-label">COMPLETION</span><div className="stat-value">{completion}%</div><small>{done} of {tasks.length} tasks completed</small><div className="progress-track"><span style={{ width: `${completion}%` }} /></div></article><article className="focus-card"><div className="focus-stars"><Sparkles size={16} /></div><span className="stat-label">YOUR FOCUS</span><h3>Make it a<br /><em>good week.</em></h3><p>You’ve completed {done} tasks so far. Keep that momentum going.</p><div className="focus-footer"><div className="avatar-stack"><span className="avatar coral">MC</span><span className="avatar blue">LP</span><span className="avatar amber">AM</span></div><span>sample project team</span></div><div className="focus-shape shape-one"/><div className="focus-shape shape-two"/></article></section>
        <section className="tasks-section"><div className="tasks-heading"><div><h2>My tasks <span>{filtered.length}</span></h2><p>Everything you’re working on, all in one place.</p></div><div className="task-tools"><div className="filter-wrap"><button className="tool-button" aria-expanded={projectMenuOpen} onClick={() => setProjectMenuOpen(value => !value)}><Filter size={15} /> <span>{project === "All projects" ? "Filter" : project}</span><ChevronDown size={14}/></button>{projectMenuOpen && <div className="filter-menu">{projectFilters.map(item => <button key={item} className={project === item ? "filter-option current" : "filter-option"} onClick={() => { setProject(item); setProjectMenuOpen(false); }}>{item}{project === item && <Check size={14}/>}</button>)}</div>}</div><button className="tool-button" onClick={() => setPriorityFirst(value => !value)}><SlidersHorizontal size={15} /> <span>Priority {priorityFirst ? "↓" : "↑"}</span></button><div className="view-switch"><button className={view === "Board" ? "selected" : ""} aria-label="Board view" onClick={() => setView("Board")}><Grip size={16} /></button><button className={view === "List" ? "selected" : ""} aria-label="List view" onClick={() => setView("List")}><List size={16} /></button></div><button className="primary-button compact" onClick={() => setModal(true)}><Plus size={16} /> Add task</button></div></div>
          {view === "Board" ? <div className="board-grid">{columns.map((column, index) => <section key={column} className="board-column" onDragOver={event => event.preventDefault()} onDrop={event => dropTask(event, column)}><div className="column-heading"><span className={`status-marker status-${index}`} /><h3>{column}</h3><span className="column-count">{filtered.filter(task => task.status === column).length}</span><button className="icon-quiet column-menu" aria-label={`Add task to ${column}`} onClick={() => { setFormStatus(column); setModal(true); }}><Plus size={16} /></button></div><div className="column-cards">{filtered.filter(task => task.status === column).map(task => <TaskCard key={task.id} task={task} onDragStart={(event, id) => event.dataTransfer.setData("task-id", String(id))} onStatus={toggleDone} onOpen={setSelected} />)}{filtered.filter(task => task.status === column).length === 0 && <p className="empty-column">Nothing here yet. Drag a task in or add one.</p>}</div><button className="add-card" onClick={() => { setFormStatus(column); setModal(true); }}><Plus size={15} /> Add task</button></section>)}</div> : <div className="list-view">{filtered.map(task => <button className="list-row" key={task.id} onClick={() => setSelected(task)}><span className={`list-status ${task.status === "Done" ? "is-done" : ""}`} onClick={event => { event.stopPropagation(); toggleDone(task.id); }}>{task.status === "Done" && <Check size={12}/>}</span><span className="list-title">{task.title}<small>{task.project}</small></span><span className="list-priority">{task.priority}</span><span>{task.due}</span><Avatar task={task} size="small" /></button>)}</div>}
        </section>
        <footer className="page-footer"><span>Made for thoughtful work <span className="footer-heart">✳</span></span><div><span>Task changes are saved in this browser</span></div></footer>
      </div>
    </section>
    {modal && <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setModal(false); }}><form className="task-modal" onSubmit={addTask}>
      <div className="modal-header"><div><span className="modal-kicker">NEW TASK</span><h2>Make a little progress.</h2></div><button type="button" className="icon-quiet" aria-label="Close" onClick={() => setModal(false)}><X size={19}/></button></div>
      <label className="field-label" htmlFor="task-title">What needs doing?</label><input id="task-title" autoFocus className="title-input" placeholder="Give your task a clear name..." value={formTitle} onChange={event => setFormTitle(event.target.value)} required maxLength={120} />
      <div className="form-grid"><label className="field-label">Project<select value={formProject} onChange={event => setFormProject(event.target.value)}>{projectOptions.map(item => <option key={item}>{item}</option>)}</select></label>
        <label className="field-label">Assignee<select value={formPerson} onChange={event => setFormPerson(event.target.value)}>{account ? <><option value="">Unassigned</option>{serverMembers.map(member => <option key={member.id} value={member.id}>{member.name}</option>)}</> : people.map(person => <option key={person} value={person}>{person}</option>)}</select></label>
        <label className="field-label">Due date<input className="date-input" type="date" value={formDueDate} onChange={event => setFormDueDate(event.target.value)} /></label>
        <label className="field-label">Priority<select value={formPriority} onChange={event => setFormPriority(event.target.value as Priority)}>{["Urgent", "High", "Medium", "Low"].map(item => <option key={item}>{item}</option>)}</select></label>
        <label className="field-label">Status<select value={formStatus} onChange={event => setFormStatus(event.target.value as Status)}>{columns.map(item => <option key={item}>{item}</option>)}</select></label>
      </div>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <div className="modal-actions"><span>{account ? "Saved to PostgreSQL" : "Saved in this browser"}</span><button type="button" className="secondary-button" onClick={() => setModal(false)}>Cancel</button><button className="primary-button" type="submit"><Plus size={16}/> Create task</button></div>
    </form></div>}
    {selected && <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setSelected(null); }}><section className="task-modal detail-modal"><div className="modal-header"><span className="modal-kicker">TASK DETAILS</span><button className="icon-quiet" aria-label="Close" onClick={() => setSelected(null)}><X size={19}/></button></div><h2>{selected.title}</h2><p className="detail-project"><span className="project-dot" /> {selected.project}</p><div className="detail-properties"><div><span>STATUS</span><strong>{selected.status}</strong></div><div><span>PRIORITY</span><strong>{selected.priority}</strong></div><div><span>DUE DATE</span><strong>{selected.due}</strong></div><div><span>ASSIGNEE</span><strong><Avatar task={selected} size="small"/> {selected.assignee}</strong></div></div><div className="detail-tags">{selected.tags.map(tag => <span className="tag" key={tag}>{tag}</span>)}</div><div className="modal-actions"><button className="secondary-button" onClick={() => void deleteTask(selected.id)}>Delete task</button><button className="secondary-button" onClick={() => { toggleDone(selected.id); setSelected(null); }}>{selected.status === "Done" ? "Reopen task" : "Mark complete"}</button><button className="primary-button" onClick={() => setSelected(null)}>Done</button></div></section></div>}
    {projectModal && <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setProjectModal(false); }}><form className="task-modal narrow-modal" onSubmit={createProject}><div className="modal-header"><div><span className="modal-kicker">NEW PROJECT</span><h2>Give the work a home.</h2></div><button type="button" className="icon-quiet" aria-label="Close" onClick={() => setProjectModal(false)}><X size={19}/></button></div><label className="field-label" htmlFor="project-name">Project name</label><input id="project-name" className="title-input" value={projectNameInput} onChange={event => setProjectNameInput(event.target.value)} maxLength={80} minLength={2} required placeholder="For example, Website redesign"/>{formError && <p className="form-error" role="alert">{formError}</p>}<div className="modal-actions"><span>{account ? "Shared with project members" : "Stored in this browser"}</span><button type="button" className="secondary-button" onClick={() => setProjectModal(false)}>Cancel</button><button className="primary-button" type="submit"><Plus size={16}/> Create project</button></div></form></div>}
    {authOpen && <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setAuthOpen(false); }}><form className="task-modal narrow-modal" onSubmit={authenticate}><div className="modal-header"><div><span className="modal-kicker">{authMode === "register" ? "CREATE ACCOUNT" : "WELCOME BACK"}</span><h2>{authMode === "register" ? "Start your workspace." : "Sign in to TaskFlow."}</h2></div><button type="button" className="icon-quiet" aria-label="Close" onClick={() => setAuthOpen(false)}><X size={19}/></button></div>{authMode === "register" && <label className="field-label">Your name<input className="title-input" autoComplete="name" value={authName} onChange={event => setAuthName(event.target.value)} minLength={2} maxLength={80} required/></label>}<label className="field-label">Email<input className="title-input" type="email" autoComplete="email" value={authEmail} onChange={event => setAuthEmail(event.target.value)} maxLength={254} required/></label><label className="field-label">Password<input className="title-input" type="password" autoComplete={authMode === "register" ? "new-password" : "current-password"} value={authPassword} onChange={event => setAuthPassword(event.target.value)} minLength={authMode === "register" ? 12 : 1} maxLength={128} required/>{authMode === "register" && <small className="field-hint">Use at least 12 characters.</small>}</label>{authError && <p className="form-error" role="alert">{authError}</p>}<div className="modal-actions auth-actions"><button type="button" className="text-button" onClick={() => { setAuthMode(authMode === "login" ? "register" : "login"); setAuthError(""); }}>{authMode === "login" ? "Create an account" : "I already have an account"}</button><button type="button" className="secondary-button" onClick={() => setAuthOpen(false)}>Cancel</button><button className="primary-button" type="submit" disabled={authBusy}>{authBusy ? "Working…" : authMode === "register" ? "Create account" : "Sign in"}</button></div></form></div>}
    {inviteOpen && <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setInviteOpen(false); }}><form className="task-modal narrow-modal" onSubmit={inviteMember}><div className="modal-header"><div><span className="modal-kicker">TEAM COLLABORATION</span><h2>Bring someone in.</h2></div><button type="button" className="icon-quiet" aria-label="Close" onClick={() => setInviteOpen(false)}><X size={19}/></button></div><p className="modal-description">Add an existing TaskFlow account to the selected project. Only project owners can add members.</p><label className="field-label">Team member email<input className="title-input" type="email" value={inviteEmail} onChange={event => setInviteEmail(event.target.value)} required maxLength={254}/></label>{inviteError && <p className="form-error" role="alert">{inviteError}</p>}<div className="modal-actions"><span>{serverMembers.length} workspace member{serverMembers.length === 1 ? "" : "s"}</span><button type="button" className="secondary-button" onClick={() => setInviteOpen(false)}>Cancel</button><button className="primary-button" type="submit"><Users size={15}/> Add member</button></div></form></div>}
    {notice && <div className="toast"><Check size={16}/>{notice}<button aria-label="Dismiss notification" onClick={() => setNotice("")}><X size={14}/></button></div>}
  </main>;
}
