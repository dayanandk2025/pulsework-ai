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
        setError(requestError.response?.data?.message ?? "Unable to load workspaces.");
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
    if (!socket.connected && localStorage.getItem("pulseworksToken")) socket.connect();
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
    setJoinStatus("Connecting to workspace...");
    socket.emit("workspace:join", selected._id, (result) => setJoinStatus(result.ok ? "Workspace joined" : result.message || "Workspace access denied"));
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
    catch (requestError) { setError(requestError.response?.data?.message ?? "Unable to create workspace."); }
    finally { setSaving(false); }
  };
  const createTask = async (event) => {
    event.preventDefault(); if (!selected?._id || !task.title.trim() || !task.owner.trim()) return;
    setSaving(true); setError("");
    try { const { data } = await api.post(`/api/workspaces/${selected._id}/tasks`, task); setWorkspaces((items) => items.map((item) => item._id === selected._id ? { ...item, tasks: [...(item.tasks ?? []).filter((old) => old._id !== data._id), data] } : item)); setTask({ title: "", description: "", owner: "" }); }
    catch (requestError) { setError(requestError.response?.data?.message ?? "Unable to create shared task."); }
    finally { setSaving(false); }
  };
  const addMember = async (event) => {
    event.preventDefault(); if (!selected?._id || !memberEmail.trim()) return;
    try { const { data } = await api.post(`/api/workspaces/${selected._id}/users`, { email: memberEmail }); setWorkspaces((items) => items.map((item) => item._id === selected._id ? { ...item, members: [...(item.members ?? []), data.user] } : item)); setMemberEmail(""); }
    catch (requestError) { setError(requestError.response?.data?.message ?? "Unable to add member."); }
  };

  return <main className="mx-auto max-w-6xl px-8 py-8 max-sm:px-4">
    <div className="mb-7 flex items-start justify-between gap-4"><div><h1 className="text-2xl font-semibold text-[#203b5e]">Workspaces</h1><p className="mt-1 text-sm text-[#65758b]">Share tasks with the people in each workspace.</p></div><Link to="/tasks" className="rounded-lg bg-[#203b5e] px-5 py-3 text-sm font-bold text-white">View all tasks</Link></div>
    {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="grid gap-6 lg:grid-cols-[370px_1fr]">
      <section className="rounded-xl border border-[#d6dce5] bg-[#f7f9fc] p-5"><h2 className="mb-4 font-semibold text-[#203b5e]">Your workspaces</h2>{loading ? <p className="text-sm text-[#65758b]">Loading workspaces...</p> : workspaces.length ? workspaces.map((workspace) => <button key={workspace._id} type="button" onClick={() => setSelectedId(workspace._id)} className={`mb-3 w-full rounded-lg border p-4 text-left ${selected?._id === workspace._id ? "border-[#315477] bg-[#e7eef8]" : "border-[#cbd4e1] bg-white"}`}><span className="block font-semibold text-[#315477]">{workspace.name}</span><span className="text-sm text-[#65758b]">{workspace.members?.length ?? 0} members · {workspace.tasks?.length ?? 0} tasks</span></button>) : <p className="mb-4 text-sm text-[#65758b]">No workspaces yet.</p>}<form onSubmit={createWorkspace} className="border-t border-[#d6dce5] pt-5"><label className="text-sm font-semibold text-[#203b5e]">Create a workspace<input value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} placeholder="Workspace name" className="mt-2 h-11 w-full rounded-md border border-[#929db0] px-3" /></label><button disabled={saving} className="mt-3 w-full rounded-lg bg-[#203b5e] py-3 text-sm font-bold text-white">Create workspace</button></form></section>
      <section className="rounded-xl border border-[#d6dce5] bg-white p-6">{selected ? <><div className="mb-5 flex items-start justify-between"><div><h2 className="text-2xl font-semibold text-[#203b5e]">{selected.name}</h2><p className="text-sm text-[#65758b]">{selected.members?.length ?? 0} members</p></div><span className="rounded-full bg-[#edf7f2] px-3 py-2 text-xs font-semibold text-[#27764f]">● {socketStatus}{joinStatus ? ` · ${joinStatus}` : ""}</span></div><h3 className="mb-3 text-sm font-semibold text-[#203b5e]">Members</h3><div className="mb-5 grid gap-3 sm:grid-cols-2">{selected.members?.map((member) => <div key={member.id} className="rounded-lg border border-[#e0e5ec] p-3"><p className="font-semibold text-[#315477]">{member.name}</p><p className="text-sm text-[#65758b]">{member.email} · {member.role}</p></div>)}</div><form onSubmit={addMember} className="mb-6 flex gap-2"><input value={memberEmail} onChange={(event) => setMemberEmail(event.target.value)} placeholder="Member email" className="min-w-0 flex-1 rounded-md border border-[#929db0] px-3 py-2 text-sm" /><button className="rounded-md border border-[#315477] px-3 py-2 text-sm font-semibold text-[#315477]">Add member</button></form><div className="border-t border-[#d6dce5] pt-5"><h3 className="mb-3 text-lg font-semibold text-[#203b5e]">Create shared task</h3><form onSubmit={createTask} className="grid gap-3 sm:grid-cols-2"><input required value={task.title} onChange={(event) => setTask({ ...task, title: event.target.value })} placeholder="Task title" className="rounded-md border border-[#929db0] px-3 py-2" /><input required value={task.owner} onChange={(event) => setTask({ ...task, owner: event.target.value })} placeholder="Owner" className="rounded-md border border-[#929db0] px-3 py-2" /><textarea value={task.description} onChange={(event) => setTask({ ...task, description: event.target.value })} placeholder="Description" className="rounded-md border border-[#929db0] px-3 py-2 sm:col-span-2" /><button disabled={saving} className="rounded-lg bg-[#203b5e] px-4 py-3 text-sm font-bold text-white sm:col-span-2">Create task in {selected.name}</button></form></div><div className="mt-6 border-t border-[#d6dce5] pt-5"><h3 className="mb-3 text-lg font-semibold text-[#203b5e]">Shared tasks</h3>{selected.tasks?.length ? selected.tasks.map((item) => <Link key={item._id} to={`/tasks/${item._id}`} className="mb-2 block rounded-lg border border-[#e0e5ec] p-3 hover:bg-[#f7f9fc]"><span className="font-semibold text-[#315477]">{item.title}</span><span className="ml-3 text-sm text-[#65758b]">{item.status} · {item.owner}</span></Link>) : <p className="text-sm text-[#65758b]">No shared tasks yet.</p>}</div></> : <p className="text-sm text-[#65758b]">Create a workspace to get started.</p>}</section>
    </div>
  </main>;
};

export default App;
