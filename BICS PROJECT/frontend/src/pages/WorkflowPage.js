import React, { useEffect, useState } from "react";
import api from "../services/api";
import { isAdminRole } from "../utils/roles";

const allStages = ["To-Do", "In-Progress", "Review", "Completed"];

function WorkflowPage({ user }) {
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [historyTaskId, setHistoryTaskId] = useState("");
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");

  const fetchTasks = async () => {
    try {
      setError("");
      const response = await api.get("/tasks");
      setTasks(response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load workflow tasks");
      setTasks([]);
    }
  };

  const fetchUsers = async () => {
    if (isAdminRole(user?.role)) {
      const response = await api.get("/users");
      setUsers(response.data);
    }
  };

  useEffect(() => {
    fetchTasks();
    fetchUsers();
  }, [user?.role]);

  const moveStage = async (taskId, toStage) => {
    if (!toStage) return;
    try {
      await api.post(`/workflow/${taskId}/move`, { toStage });
      fetchTasks();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to move stage");
    }
  };

  const submitTask = async (taskId) => {
    try {
      await api.post(`/workflow/${taskId}/move`, { toStage: "Review", note: "Submitted by employee" });
      fetchTasks();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit task");
    }
  };

  const assignReviewer = async (taskId, reviewerId) => {
    if (!reviewerId) return;
    try {
      await api.post(`/workflow/${taskId}/reviewer`, { reviewerId });
      fetchTasks();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to assign reviewer");
    }
  };

  const loadHistory = async (taskId) => {
    setHistoryTaskId(taskId);
    try {
      const response = await api.get(`/workflow/${taskId}/history`);
      setHistory(response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load history");
    }
  };

  const runAutomation = async () => {
    try {
      const response = await api.post("/workflow/automation/run");
      alert(`Automation complete: ${response.data.remindersCreated} reminders created`);
      fetchTasks();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to run automation");
    }
  };

  const stages = isAdminRole(user?.role)
    ? allStages
    : ["To-Do", "In-Progress", "Review"];
  const stageCounts = tasks.reduce((acc, task) => {
    acc[task.stage] = (acc[task.stage] || 0) + 1;
    return acc;
  }, {});

  return (
    <div>
      <h1>Workflow Management</h1>
      {error && <p className="error">{error}</p>}
      {isAdminRole(user?.role) ? (
        <button onClick={runAutomation}>Run Automation Rules</button>
      ) : (
        <p>Employee flow: move your assigned task to Review for admin validation.</p>
      )}
      {isAdminRole(user?.role) && (
        <div className="stats-grid">
          <div className="stat-card"><h3>To-Do</h3><p>{stageCounts["To-Do"] || 0}</p></div>
          <div className="stat-card"><h3>In-Progress</h3><p>{stageCounts["In-Progress"] || 0}</p></div>
          <div className="stat-card"><h3>Review</h3><p>{stageCounts.Review || 0}</p></div>
        </div>
      )}
      <div className="card">
        <h3>Task Stage Movement</h3>
        <table>
          <thead>
            <tr>
              <th>Task</th>
              <th>Current Stage</th>
              <th>Move To</th>
              <th>Submit</th>
              <th>Reviewer</th>
              <th>History</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => (
              <tr key={task._id}>
                <td>{task.title}</td>
                <td>{task.stage}</td>
                <td>
                  <select value="" onChange={(e) => moveStage(task._id, e.target.value)}>
                    <option value="">Select Stage</option>
                    {stages.map((stage) => (
                      <option key={stage} value={stage}>
                        {stage}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  {!isAdminRole(user?.role) && task.stage !== "Review" && task.stage !== "Completed" ? (
                    <button onClick={() => submitTask(task._id)}>Submit</button>
                  ) : (
                    "-"
                  )}
                </td>
                <td>
                  {isAdminRole(user?.role) ? (
                    <select value="" onChange={(e) => assignReviewer(task._id, e.target.value)}>
                      <option value="">{task.reviewer?.name || "Assign"}</option>
                      {users.map((u) => (
                        <option key={u._id} value={u._id}>
                          {u.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    task.reviewer?.name || "-"
                  )}
                </td>
                <td>
                  <button onClick={() => loadHistory(task._id)}>View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {historyTaskId && (
        <div className="card">
          <h3>Status History</h3>
          <ul>
            {history.map((h) => (
              <li key={h._id}>
                {h.fromStage || "-"} to {h.toStage} by {h.changedBy?.name || "Unknown"} at{" "}
                {new Date(h.createdAt).toLocaleString()}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default WorkflowPage;
