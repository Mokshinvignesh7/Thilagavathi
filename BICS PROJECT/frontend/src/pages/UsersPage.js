import React, { useEffect, useState } from "react";
import api from "../services/api";
import { isAdminRole } from "../utils/roles";

function UsersPage({ user }) {
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState("");
  const [profileName, setProfileName] = useState("");
  const [preferences, setPreferences] = useState({ theme: "light", notifications: true });
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    password: "",
    role: "Employee"
  });
  const [editingId, setEditingId] = useState("");
  const [editForm, setEditForm] = useState({ name: "", email: "", role: "Employee" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchUsers = async () => {
    if (isAdminRole(user?.role)) {
      try {
        setError("");
        const response = await api.get("/users");
        setUsers(response.data);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load users");
      }
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [user?.role]);

  useEffect(() => {
    setProfileName(user?.name || "");
    setPreferences({
      theme: user?.preferences?.theme || "light",
      notifications: user?.preferences?.notifications ?? true
    });
  }, [user]);

  const handleDelete = async (userId) => {
    try {
      await api.delete(`/users/${userId}`);
      setSuccess("User deleted");
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete user");
    }
  };

  const updateProfile = async () => {
    try {
      await api.put("/users/profile", { name: profileName, preferences });
      setSuccess("Profile updated");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile");
    }
  };

  const createUser = async (e) => {
    e.preventDefault();
    try {
      await api.post("/users", newUser);
      setSuccess("User created");
      setNewUser({ name: "", email: "", password: "", role: "Employee" });
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create user");
    }
  };

  const startEdit = (selectedUser) => {
    setEditingId(selectedUser._id);
    setEditForm({
      name: selectedUser.name,
      email: selectedUser.email,
      role: selectedUser.role
    });
  };

  const saveEdit = async () => {
    try {
      await api.put(`/users/${editingId}`, editForm);
      setSuccess("User updated");
      setEditingId("");
      setEditForm({ name: "", email: "", role: "Employee" });
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update user");
    }
  };

  const filteredUsers = users.filter((u) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.role?.toLowerCase().includes(q)
    );
  });
  const roleCounts = filteredUsers.reduce((acc, u) => {
    acc[u.role] = (acc[u.role] || 0) + 1;
    return acc;
  }, {});

  return (
    <div>
      <h1>User Management</h1>
      {error && <p className="error">{error}</p>}
      {success && <p>{success}</p>}
      <div className="card">
        <h3>Profile Management</h3>
        <input
          placeholder="Display name"
          value={profileName}
          onChange={(e) => setProfileName(e.target.value)}
        />
        <div className="grid-2">
          <select
            value={preferences.theme}
            onChange={(e) =>
              setPreferences((prev) => ({ ...prev, theme: e.target.value }))
            }
          >
            <option value="light">Light Theme</option>
            <option value="dark">Dark Theme</option>
          </select>
          <select
            value={preferences.notifications ? "enabled" : "disabled"}
            onChange={(e) =>
              setPreferences((prev) => ({
                ...prev,
                notifications: e.target.value === "enabled"
              }))
            }
          >
            <option value="enabled">Notifications Enabled</option>
            <option value="disabled">Notifications Disabled</option>
          </select>
        </div>
        <button onClick={updateProfile}>Update Profile</button>
      </div>
      {isAdminRole(user?.role) && (
        <>
          <form className="card" onSubmit={createUser}>
            <h3>Employee / Admin Creation</h3>
            <input
              placeholder="Name"
              value={newUser.name}
              onChange={(e) => setNewUser((prev) => ({ ...prev, name: e.target.value }))}
              required
            />
            <input
              type="email"
              placeholder="Email"
              value={newUser.email}
              onChange={(e) => setNewUser((prev) => ({ ...prev, email: e.target.value }))}
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={newUser.password}
              onChange={(e) => setNewUser((prev) => ({ ...prev, password: e.target.value }))}
              required
            />
            <select
              value={newUser.role}
              onChange={(e) => setNewUser((prev) => ({ ...prev, role: e.target.value }))}
            >
              <option value="Employee">Employee</option>
              <option value="HR">HR</option>
              <option value="Manager">Manager</option>
              <option value="Admin">Admin</option>
            </select>
            <button type="submit">Create User</button>
          </form>
          <div className="card">
            <h3>All Users</h3>
            <div className="admin-summary-grid">
              <div className="stat-card">
                <h3>Total Users</h3>
                <p>{filteredUsers.length}</p>
              </div>
              <div className="stat-card">
                <h3>Employees</h3>
                <p>{roleCounts.Employee || 0}</p>
              </div>
              <div className="stat-card">
                <h3>HR + Managers</h3>
                <p>{(roleCounts.HR || 0) + (roleCounts.Manager || 0)}</p>
              </div>
            </div>
            <input
              placeholder="Search by name, email, role"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => (
                  <tr key={u._id}>
                    <td className="table-actions">
                      {editingId === u._id ? (
                        <input
                          value={editForm.name}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
                        />
                      ) : (
                        u.name
                      )}
                    </td>
                    <td>
                      {editingId === u._id ? (
                        <input
                          type="email"
                          value={editForm.email}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, email: e.target.value }))}
                        />
                      ) : (
                        u.email
                      )}
                    </td>
                    <td>
                      {editingId === u._id ? (
                        <select
                          value={editForm.role}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, role: e.target.value }))}
                        >
                          <option value="Employee">Employee</option>
                          <option value="HR">HR</option>
                          <option value="Manager">Manager</option>
                          <option value="Admin">Admin</option>
                        </select>
                      ) : (
                        u.role
                      )}
                    </td>
                    <td>
                      {editingId === u._id ? (
                        <>
                          <button onClick={saveEdit}>Save</button>
                          <button className="text-btn" onClick={() => setEditingId("")}>
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button onClick={() => startEdit(u)}>Edit</button>
                      )}
                      <button className="danger-btn" onClick={() => handleDelete(u._id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export default UsersPage;



