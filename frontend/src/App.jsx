import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import api from "./api";
import socket from "./socket";

const App = () => {
  const [workspaces, setWorkspaces] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [task, setTask] = useState({ title: "", description: "", owner: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [socketStatus, setSocketStatus] = useState(socket.connected ? "Connected" : "Connecting");
  const [joinStatus, setJoinStatus] = useState("");
  const selected = useMemo(() => workspaces.find((item) => item._id === selectedId) ?? workspaces[0], [workspaces, selectedId]);

  useEffect(() => {
    const loadWorkspaces = async () => {
      try {
        const { data } = await api.get("/api/workspaces");
        setWorkspaces(data);
        setSelectedId((current) => current || data[0]?._id || "");
      } catch (requestError) {
        setError(requestError.response?.data?.message ?? "Unable to load projects.");
      } finally { setLoading(false); }
    };
    loadWorkspaces();
  }, []);

  useEffect(() => {
    function onConnect() { setSocketStatus("Connected"); }
    function onDisconnect() { setSocketStatus("Disconnected"); setJoinStatus(""); }
    function onConnectError() { setSocketStatus("Unable to connect"); setJoinStatus(""); }
    function onTaskCreated(newTask) {
      setWorkspaces((items) => items.map((item) => item._id === newTask.workspaceId ? { ...item, tasks: [...(item.tasks ?? []).filter((old) => old._id !== newTask._id), newTask] } : item));
    }
    function onMemberAdded(event) {
      setWorkspaces((items) => items.map((item) => item._id === event.workspaceId ? { ...item, members: [...(item.members ?? []).filter((member) => member.id !== event.user.id), event.user] } : item));
    }
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("workspace:task-created", onTaskCreated);
    socket.on("workspace:member-added", onMemberAdded);
    if (!socket.connected && localStorage.getItem("tasknestToken")) socket.connect();
    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("workspace:task-created", onTaskCreated);
      socket.off("workspace:member-added", onMemberAdded);
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!selected?._id || !socket.connected) return undefined;
    setJoinStatus("Connecting to project...");
    socket.emit("workspace:join", selected._id, (result) => setJoinStatus(result.ok ? "Project joined" : result.message || "Project access denied"));
    return () => { socket.emit("workspace:leave", selected._id); setJoinStatus(""); };
  }, [selected?._id, socketStatus]);

  const createWorkspace = async (event) => {
    event.preventDefault(); if (!workspaceName.trim()) return;
    setSaving(true); setError("");
    try {
      const { data } = await api.post("/api/workspaces", { name: workspaceName.trim() });
      const { data: refreshedWorkspaces } = await api.get("/api/workspaces");
      setWorkspaces(refreshedWorkspaces);
      setSelectedId(data.workspace._id);
      setWorkspaceName("");
    }
    catch (requestError) { setError(requestError.response?.data?.message ?? "Unable to create project."); }
    finally { setSaving(false); }
  };
  const createTask = async (event) => {
    event.preventDefault(); if (!selected?._id || !task.title.trim() || !task.owner.trim()) return;
    setSaving(true); setError("");
    try { const { data } = await api.post(`/api/workspaces/${selected._id}/tasks`, task); setWorkspaces((items) => items.map((item) => item._id === selected._id ? { ...item, tasks: [...(item.tasks ?? []).filter((old) => old._id !== data._id), data] } : item)); setTask({ title: "", description: "", owner: "" }); }
    catch (requestError) { setError(requestError.response?.data?.message ?? "Unable to create shared action item."); }
    finally { setSaving(false); }
  };
  const addMember = async (event) => {
    event.preventDefault(); if (!selected?._id || !memberEmail.trim()) return;
    try { const { data } = await api.post(`/api/workspaces/${selected._id}/users`, { email: memberEmail }); setWorkspaces((items) => items.map((item) => item._id === selected._id ? { ...item, members: [...(item.members ?? []), data.user] } : item)); setMemberEmail(""); }
    catch (requestError) { setError(requestError.response?.data?.message ?? "Unable to add member."); }
  };

  return <main className="mx-auto max-w-6xl px-8 py-8 max-sm:px-4">
    <div className="mb-7 flex items-start justify-between gap-4"><div><h1 className="text-2xl font-semibold text-[#14532d]">Projects</h1><p className="mt-1 text-sm text-[#4a6b56]">Coordinate action items with your team in each project.</p></div><Link to="/tasks" className="rounded-lg bg-[#14532d] px-5 py-3 text-sm font-bold text-white hover:bg-[#0f3f22]">View all items</Link></div>
    {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="grid gap-6 lg:grid-cols-[370px_1fr]">
      <section className="rounded-xl border border-[#b7d9c4] bg-[#f0fdf4] p-5"><h2 className="mb-4 font-semibold text-[#14532d]">Your projects</h2>{loading ? <p className="text-sm text-[#4a6b56]">Loading projects...</p> : workspaces.length ? workspaces.map((workspace) => <button key={workspace._id} type="button" onClick={() => setSelectedId(workspace._id)} className={`mb-3 w-full rounded-lg border p-4 text-left ${selected?._id === workspace._id ? "border-[#15803d] bg-[#dcfce7]" : "border-[#b7d9c4] bg-white"}`}><span className="block font-semibold text-[#166534]">{workspace.name}</span><span className="text-sm text-[#4a6b56]">{workspace.members?.length ?? 0} members · {workspace.tasks?.length ?? 0} items</span></button>) : <p className="mb-4 text-sm text-[#4a6b56]">No projects yet.</p>}<form onSubmit={createWorkspace} className="border-t border-[#b7d9c4] pt-5"><label className="text-sm font-semibold text-[#14532d]">Create a project<input value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} placeholder="Project name" className="mt-2 h-11 w-full rounded-md border border-[#86b89a] bg-white px-3" /></label><button disabled={saving} className="mt-3 w-full rounded-lg bg-[#14532d] py-3 text-sm font-bold text-white hover:bg-[#0f3f22]">Create project</button></form></section>
      <section className="rounded-xl border border-[#b7d9c4] bg-white p-6">{selected ? <><div className="mb-5 flex items-start justify-between"><div><h2 className="text-2xl font-semibold text-[#14532d]">{selected.name}</h2><p className="text-sm text-[#4a6b56]">{selected.members?.length ?? 0} members</p></div><span className="rounded-full bg-[#dcfce7] px-3 py-2 text-xs font-semibold text-[#166534]">● {socketStatus}{joinStatus ? ` · ${joinStatus}` : ""}</span></div><h3 className="mb-3 text-sm font-semibold text-[#14532d]">Members</h3><div className="mb-5 grid gap-3 sm:grid-cols-2">{selected.members?.map((member) => <div key={member.id} className="rounded-lg border border-[#cfe5d7] p-3"><p className="font-semibold text-[#166534]">{member.name}</p><p className="text-sm text-[#4a6b56]">{member.email} · {member.role}</p></div>)}</div><form onSubmit={addMember} className="mb-6 flex gap-2"><input value={memberEmail} onChange={(event) => setMemberEmail(event.target.value)} placeholder="Member email" className="min-w-0 flex-1 rounded-md border border-[#86b89a] px-3 py-2 text-sm" /><button className="rounded-md border border-[#166534] px-3 py-2 text-sm font-semibold text-[#166534] hover:bg-[#f0fdf4]">Add member</button></form><div className="border-t border-[#cfe5d7] pt-5"><h3 className="mb-3 text-lg font-semibold text-[#14532d]">Create shared action item</h3><form onSubmit={createTask} className="grid gap-3 sm:grid-cols-2"><input required value={task.title} onChange={(event) => setTask({ ...task, title: event.target.value })} placeholder="Item title" className="rounded-md border border-[#86b89a] px-3 py-2" /><input required value={task.owner} onChange={(event) => setTask({ ...task, owner: event.target.value })} placeholder="Assignee" className="rounded-md border border-[#86b89a] px-3 py-2" /><textarea value={task.description} onChange={(event) => setTask({ ...task, description: event.target.value })} placeholder="Description" className="rounded-md border border-[#86b89a] px-3 py-2 sm:col-span-2" /><button disabled={saving} className="rounded-lg bg-[#14532d] px-4 py-3 text-sm font-bold text-white hover:bg-[#0f3f22] sm:col-span-2">Create item in {selected.name}</button></form></div><div className="mt-6 border-t border-[#cfe5d7] pt-5"><h3 className="mb-3 text-lg font-semibold text-[#14532d]">Shared action items</h3>{selected.tasks?.length ? selected.tasks.map((item) => <Link key={item._id} to={`/tasks/${item._id}`} className="mb-2 block rounded-lg border border-[#cfe5d7] p-3 hover:bg-[#f0fdf4]"><span className="font-semibold text-[#166534]">{item.title}</span><span className="ml-3 text-sm text-[#4a6b56]">{item.status} · {item.owner}</span></Link>) : <p className="text-sm text-[#4a6b56]">No shared action items yet.</p>}</div></> : <p className="text-sm text-[#4a6b56]">Create a project to get started.</p>}</section>
    </div>
  </main>;
};

export default App;
