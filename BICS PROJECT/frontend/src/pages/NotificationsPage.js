import React, { useEffect, useState } from "react";
import api from "../services/api";
import { isAdminRole } from "../utils/roles";

const initialForm = {
  target: "single",
  userId: "",
  type: "TaskUpdate",
  message: ""
};

function NotificationsPage({ user }) {
  const [items, setItems] = useState([]);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchItems = async () => {
    const response = await api.get("/notifications");
    setItems(response.data);
  };

  const fetchUsers = async () => {
    if (!isAdminRole(user?.role)) return;
    const response = await api.get("/users");
    setUsers(response.data);
  };

  useEffect(() => {
    fetchItems();
    fetchUsers();
    const timer = setInterval(fetchItems, 20000);
    return () => clearInterval(timer);
  }, [user?.role]);

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    fetchItems();
  };

  const createNotification = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      const payload = {
        target: form.target,
        type: form.type,
        message: form.message
      };
      if (form.target === "single") payload.userId = form.userId;

      const response = await api.post("/notifications", payload);
      setSuccess(`${response.data.createdCount} notification(s) created`);
      setForm(initialForm);
      fetchItems();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create notification");
    }
  };

  return (
    <div className={`notification-center ${isAdminRole(user?.role) ? "notification-admin" : "notification-employee"}`}>
      <h1>Notifications</h1>
      {!isAdminRole(user?.role) && <p>Employee inbox: assignment, deadline, and task update alerts.</p>}
      {isAdminRole(user?.role) && (
        <form className="card motion-card" onSubmit={createNotification}>
          <h3>Create Notification</h3>
          <select
            value={form.target}
            onChange={(e) => setForm((prev) => ({ ...prev, target: e.target.value, userId: "" }))}
          >
            <option value="single">Single User</option>
            <option value="allEmployees">All Employees</option>
            <option value="allUsers">All Users</option>
          </select>
          {form.target === "single" && (
            <select
              value={form.userId}
              onChange={(e) => setForm((prev) => ({ ...prev, userId: e.target.value }))}
              required
            >
              <option value="">Select User</option>
              {users.map((member) => (
                <option key={member._id} value={member._id}>
                  {member.name} ({member.role})
                </option>
              ))}
            </select>
          )}
          <select
            value={form.type}
            onChange={(e) => setForm((prev) => ({ ...prev, type: e.target.value }))}
          >
            <option value="TaskUpdate">Task Update</option>
            <option value="DeadlineReminder">Deadline Reminder</option>
            <option value="AssignmentAlert">Assignment Alert</option>
          </select>
          <textarea
            placeholder="Notification message"
            value={form.message}
            onChange={(e) => setForm((prev) => ({ ...prev, message: e.target.value }))}
            required
          />
          {error && <p className="error">{error}</p>}
          {success && <p>{success}</p>}
          <button type="submit">Send Notification</button>
        </form>
      )}
      <div className="card motion-card">
        {items.length === 0 && <p>No notifications yet</p>}
        {items.map((n) => (
          <div key={n._id} className={`row notification-item ${n.isRead ? "read" : "unread"}`}>
            <div>
              <b>{n.type}</b> - {n.message}
            </div>
            {!n.isRead && <button onClick={() => markRead(n._id)}>Mark Read</button>}
          </div>
        ))}
      </div>
    </div>
  );
}

export default NotificationsPage;
