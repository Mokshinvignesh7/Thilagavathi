import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  ResponsiveContainer
} from "recharts";
import api from "../services/api";
import { isAdminRole } from "../utils/roles";

const COLORS = ["#005f73", "#0a9396", "#94d2bd", "#ee9b00", "#ca6702"];

function DashboardPage({ user }) {
  const [data, setData] = useState(null);
  const [taskFiles, setTaskFiles] = useState([]);
  const [sortBy, setSortBy] = useState("date");
  const [sortOrder, setSortOrder] = useState("desc");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const adminView = isAdminRole(user?.role);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/dashboard");
      setData(response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  const fetchTaskFiles = async () => {
    if (!adminView) return;
    try {
      const response = await api.get(`/files?sortBy=${sortBy}&order=${sortOrder}`);
      setTaskFiles(response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load task files");
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  useEffect(() => {
    fetchTaskFiles();
  }, [sortBy, sortOrder, adminView]);

  useEffect(() => {
    if (!adminView) return undefined;
    const timer = setInterval(() => {
      fetchTaskFiles();
    }, 8000);
    return () => clearInterval(timer);
  }, [sortBy, sortOrder, adminView]);

  const downloadFile = async (id, originalName) => {
    try {
      const response = await api.get(`/files/${id}/download`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", originalName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to download file");
    }
  };

  const performance = useMemo(() => data?.performance || [], [data]);
  const hasPerformance = performance.length > 0;
  const topPerformer = hasPerformance
    ? [...performance].sort((a, b) => b.completionRate - a.completionRate)[0]
    : null;
  const timeline = data?.timeline || [];

  if (error) return <p className="error">{error}</p>;
  if (loading) {
    return (
      <div className="dashboard-shell">
        <div className="loading-wave" />
        <div className="dashboard-loader-grid">
          <div className="card loading-card" />
          <div className="card loading-card" />
          <div className="card loading-card" />
        </div>
      </div>
    );
  }
  if (!data) return <p>Loading dashboard...</p>;

  return (
    <div className={`dashboard-shell ${adminView ? "dashboard-admin" : "dashboard-employee"}`}>
      <h1>Dashboard & Analytics</h1>
      <div className="admin-summary-grid">
        <div className="card motion-card">
          <h3>Execution Health</h3>
          <p>{data.pendingTasks > data.completedTasks ? "Pending tasks need attention" : "Delivery is on track"}</p>
        </div>
        <div className="card motion-card">
          <h3>{adminView ? "Top Performer" : "My Progress"}</h3>
          <p>
            {adminView
              ? (topPerformer ? `${topPerformer.userName} (${topPerformer.completionRate}%)` : "No user metrics yet")
              : `${data.completionRate || 0}% completion`}
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card motion-card"><h3>Total Tasks</h3><p>{data.totalTasks}</p></div>
        <div className="stat-card motion-card"><h3>Completed</h3><p>{data.completedTasks}</p></div>
        <div className="stat-card motion-card"><h3>Pending</h3><p>{data.pendingTasks}</p></div>
      </div>

      <div className="card motion-card">
        <h3>Progress Indicator</h3>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${Math.min(data.completionRate || 0, 100)}%` }} />
        </div>
        <p>{data.completionRate || 0}% completed</p>
      </div>

      <div className={adminView ? "charts-grid" : ""}>
        <div className="card motion-card">
          <h3>Tasks by Stage</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.charts.byStage}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#005f73" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {adminView && (
          <div className="card motion-card">
            <h3>Tasks by Priority</h3>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={data.charts.byPriority} dataKey="value" nameKey="name" outerRadius={90} label>
                  {data.charts.byPriority.map((item, index) => (
                    <Cell key={item.name} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {adminView && (
        <div className="card motion-card">
          <h3>User Performance</h3>
          {hasPerformance ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={performance}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="userName" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="total" fill="#0a9396" name="Assigned Tasks" />
                <Bar dataKey="completed" fill="#005f73" name="Completed Tasks" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p>No assignments yet. Create and assign tasks to see user performance analytics.</p>
          )}
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>Total</th>
                <th>Completed</th>
                <th>Completion Rate</th>
              </tr>
            </thead>
            <tbody>
              {performance.map((item) => (
                <tr key={item.userId}>
                  <td>{item.userName}</td>
                  <td>{item.total}</td>
                  <td>{item.completed}</td>
                  <td>{item.completionRate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}


      <div className="card motion-card">
        <h3>Task Timeline</h3>
        {timeline.length === 0 && <p>No timeline events yet.</p>}
        <div className="timeline-list">
          {timeline.map((event) => (
            <div className="timeline-item" key={event._id}>
              <p><b>{event.taskTitle}</b> moved from {event.fromStage} to {event.toStage}</p>
              <small>{event.changedBy} at {new Date(event.createdAt).toLocaleString()}</small>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;
