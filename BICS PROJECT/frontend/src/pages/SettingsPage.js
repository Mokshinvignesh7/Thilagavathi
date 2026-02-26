import React, { useEffect, useState } from "react";
import api from "../services/api";
import { isAdminRole } from "../utils/roles";

function SettingsPage({ user }) {
  const [settings, setSettings] = useState([]);
  const [key, setKey] = useState("workflowStages");
  const [customKey, setCustomKey] = useState("");
  const [value, setValue] = useState('["To-Do","In-Progress","Review","Completed"]');
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchSettings = async () => {
    try {
      setError("");
      const response = await api.get("/settings");
      setSettings(response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load settings");
    }
  };

  useEffect(() => {
    fetchSettings();
  }, [user?.role]);

  const saveSetting = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    let parsedValue = value;
    try {
      parsedValue = JSON.parse(value);
    } catch (error) {
      parsedValue = value;
    }
    const finalKey = key === "custom" ? customKey.trim() : key;
    if (!finalKey) return;
    try {
      await api.post("/settings", { key: finalKey, value: parsedValue });
      setSuccess("Setting saved successfully");
      setKey("workflowStages");
      setCustomKey("");
      setValue("");
      fetchSettings();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save setting");
    }
  };

  return (
    <div>
      <h1>Settings & Configuration</h1>
      <div className="card">
        <h3>Profile Preferences</h3>
        <p>User: {user?.name}</p>
        <p>Role: {user?.role}</p>
        {error && <p className="error">{error}</p>}
        {success && <p>{success}</p>}
      </div>
      {isAdminRole(user?.role) && (
        <form className="card" onSubmit={saveSetting}>
          <h3>Manage Roles / Workflow Stages / Preferences</h3>
          <select value={key} onChange={(e) => setKey(e.target.value)} required>
            <option value="workflowStages">Workflow Stages</option>
            <option value="roles">Roles</option>
            <option value="deadlineReminderHours">Deadline Reminder Hours</option>
            <option value="custom">Custom Key</option>
          </select>
          {key === "custom" && (
            <input
              placeholder="Custom key"
              value={customKey}
              onChange={(e) => setCustomKey(e.target.value)}
              required
            />
          )}
          <textarea placeholder="Value (string or JSON text)" value={value} onChange={(e) => setValue(e.target.value)} required />
          <button type="submit">Save Setting</button>
        </form>
      )}
      <div className="card">
        <h3>Current Settings</h3>
        <table>
          <thead>
            <tr>
              <th>Key</th>
              <th>Value</th>
            </tr>
          </thead>
          <tbody>
            {settings.map((s) => (
              <tr key={s._id}>
                <td>{s.key}</td>
                <td>{typeof s.value === "string" ? s.value : JSON.stringify(s.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default SettingsPage;
