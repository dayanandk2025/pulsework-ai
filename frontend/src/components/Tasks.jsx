import { useEffect, useState } from "react";
import api from "../api";
import { Link, useSearchParams } from "react-router";
import TaskForm from "./TaskForm";

const API_URL = "/api/tasks";
const statusFilters = ["All", "Open", "Active", "Completed"];

const Tasks = () => {
  const [searchParams] = useSearchParams();
  const query = (searchParams.get("q") ?? "").trim().toLowerCase();
  const [statusFilter, setStatusFilter] = useState("All");
  const [tasks, setTasks] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(API_URL)
      .then(({ data }) => setTasks(data))
      .catch((requestError) =>
        setError(
          requestError.response?.data?.message ??
            "Unable to load action items. Check that the API server is running."
        )
      )
      .finally(() => setLoading(false));
  }, []);

  const closeForm = () => {
    setEditingTask(null);
    setIsFormOpen(false);
  };

  const handleSave = async (formData) => {
    setError("");

    try {
      if (editingTask) {
        const { data } = await api.put(`${API_URL}/${editingTask._id}`, formData);

        setTasks((items) =>
          items.map((item) =>
            item._id === data.task._id ? data.task : item
          )
        );
      } else {
        const { data } = await api.post(API_URL, formData);
        setTasks((items) => [...items, data]);
      }

      closeForm();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ??
          requestError.response?.data?.error ??
          "Unable to save the action item."
      );
    }
  };

  const handleDelete = async (task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;

    try {
      await api.delete(`${API_URL}/${task._id}`);
      setTasks((items) => items.filter((item) => item._id !== task._id));
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ?? "Unable to delete the action item."
      );
    }
  };

  const filteredTasks = tasks.filter(
    (task) =>
      (statusFilter === "All" || task.status === statusFilter) &&
      [task.title, task.description, task.owner, task.status].some((value) =>
        String(value ?? "").toLowerCase().includes(query)
      )
  );

  const statusClass = {
    Open: "bg-[#6b8f71]",
    Active: "bg-[#15803d]",
    Completed: "bg-[#14532d]",
  };

  return (
    <main className="mx-auto max-w-6xl px-8 py-8 max-sm:px-4">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-[#14532d]">Action Items</h1>
        {!isFormOpen && (
          <button
            type="button"
            onClick={() => {
              setEditingTask(null);
              setIsFormOpen(true);
            }}
            className="rounded-lg bg-[#14532d] px-8 py-4 text-sm font-bold text-white hover:bg-[#0f3f22]"
          >
            + New Item
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-yellow-50 p-3 text-sm text-black">
          {error}
        </p>
      )}

      {isFormOpen && (
        <TaskForm
          key={editingTask?._id ?? "new"}
          task={editingTask}
          onSubmit={handleSave}
          onCancel={closeForm}
        />
      )}

      {!isFormOpen && (
        <>
          <div className="mb-8 flex flex-wrap gap-3" aria-label="Filter action items by status">
            {statusFilters.map((status) => (
              <button
                key={status}
                type="button"
                aria-pressed={statusFilter === status}
                onClick={() => setStatusFilter(status)}
                className={`min-w-[122px] rounded-full border border-[#86b89a] px-5 py-2 text-sm ${statusFilter === status ? "bg-[#dcfce7] text-[#14532d]" : "bg-[#f0fdf4] text-[#166534]"}`}
              >
                {status}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="text-sm text-[#4a6b56]">Loading action items...</p>
          ) : filteredTasks.length ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredTasks.map((task) => (
                <article
                  key={task._id}
                  className="flex min-h-[158px] flex-col rounded-[10px] border-2 border-[#86b89a] bg-white p-4"
                >
                  <Link to={`/tasks/${task._id}`} className="group flex flex-1 flex-col">
                    <h2 className="mb-3 text-base font-semibold text-[#14532d] group-hover:underline">
                      {task.title}
                    </h2>
                    <span
                      className={`mb-3 w-fit rounded-xl px-4 py-1.5 text-xs font-semibold text-white ${statusClass[task.status] ?? "bg-[#6b8f71]"}`}
                    >
                      {task.status}
                    </span>
                    {task.description && (
                      <p className="mb-3 line-clamp-2 text-sm text-[#4a6b56]">
                        {task.description}
                      </p>
                    )}
                    <p className="mt-auto text-sm text-[#5c7d68]">
                      Assignee: {task.owner || "Unassigned"}
                    </p>
                  </Link>

                  {task.canEdit && (
                    <div className="mt-3 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTask(task);
                          setIsFormOpen(true);
                        }}
                        className="rounded-md border border-[#86b89a] px-2.5 py-1 text-xs text-[#166534] hover:bg-[#f0fdf4]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(task)}
                        className="rounded-md border border-red-200 px-2.5 py-1 text-xs text-red-700"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          ) : (
            !error && (
              <p className="text-sm text-[#4a6b56]">
                {tasks.length ? "No action items match these filters." : "No action items yet."}
              </p>
            )
          )}
        </>
      )}
    </main>
  );
};

export default Tasks;
