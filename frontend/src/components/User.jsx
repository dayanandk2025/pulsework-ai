import { useEffect, useState } from "react";
import api from "../api";
import { useSearchParams } from "react-router";
import UserForm from "./UserForm";

const API_URL = "/api/users";

const User = () => {
  const [searchParams] = useSearchParams();
  const query = (searchParams.get("q") ?? "").trim().toLowerCase();
  const [users, setUsers] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(API_URL)
      .then(({ data }) => setUsers(data))
      .catch((requestError) =>
        setError(
          requestError.response?.data?.message ??
            "Unable to load members. Check that the API server is running."
        )
      )
      .finally(() => setLoading(false));
  }, []);

  const closeForm = () => {
    setEditingUser(null);
    setIsFormOpen(false);
  };

  const handleSave = async (formData) => {
    try {
      if (editingUser) {
        const { data } = await api.put(
          `${API_URL}/${editingUser.id}`,
          formData
        );

        setUsers((items) =>
          items.map((item) =>
            item.id === data.Updateduser.id ? data.Updateduser : item
          )
        );
      } else {
        const { data } = await api.post(API_URL, formData);
        setUsers(data);
      }

      closeForm();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ?? "Unable to save the member."
      );
    }
  };

  const handleDelete = async (user) => {
    if (!window.confirm(`Delete "${user.username}"?`)) return;

    try {
      const { data } = await api.delete(`${API_URL}/${user.id}`);
      setUsers(data.users);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ?? "Unable to delete the member."
      );
    }
  };

  const filteredUsers = users.filter((user) =>
    [user.username, user.email, user.phonenumber].some((value) =>
      String(value ?? "").toLowerCase().includes(query)
    )
  );

  return (
    <main className="mx-auto max-w-6xl px-8 py-8 max-sm:px-4">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-[#14532d]">Members</h1>

        {!isFormOpen && (
          <button
            type="button"
            onClick={() => {
              setEditingUser(null);
              setIsFormOpen(true);
            }}
            className="rounded-lg bg-[#14532d] px-8 py-4 text-sm font-bold text-white hover:bg-[#0f3f22]"
          >
            + New Member
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {isFormOpen && (
        <UserForm
          key={editingUser?.id ?? "new"}
          user={editingUser}
          onSubmit={handleSave}
          onCancel={closeForm}
        />
      )}

      {!isFormOpen && (
        loading ? (
          <p className="text-sm text-zinc-600">Loading members...</p>
        ) : filteredUsers.length ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredUsers.map((user) => (
              <article
                key={user.id}
                className="flex min-h-[158px] flex-col rounded-[10px] border-2 border-[#86b89a] bg-white p-4"
              >
                <h2 className="mb-3 text-base font-semibold text-[#14532d]">
                  {user.username}
                </h2>
                <p className="mb-2 break-all text-sm text-[#4a6b56]">
                  {user.email}
                </p>
                <p className="mt-auto text-sm text-[#5c7d68]">
                  {user.phonenumber}
                </p>

                <div className="mt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingUser(user);
                      setIsFormOpen(true);
                    }}
                    className="rounded-md border border-[#86b89a] px-2.5 py-1 text-xs text-[#166534] hover:bg-[#f0fdf4]"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(user)}
                    className="rounded-md border border-red-200 px-2.5 py-1 text-xs text-red-700"
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          !error && (
            <p className="text-sm text-zinc-600">
              {users.length ? "No members match your search." : "No members yet."}
            </p>
          )
        )
      )}
    </main>
  );
};

export default User;
