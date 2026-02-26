import React, { useEffect, useState } from "react";
import api from "../services/api";
import { isAdminRole } from "../utils/roles";

function AuditPage({ user }) {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    const fetchLogs = async () => {
      if (!isAdminRole(user?.role)) return;
      const response = await api.get("/audit");
      setLogs(response.data);
    };
    fetchLogs();
  }, [user?.role]);

  if (!isAdminRole(user?.role)) return <p>Audit logs are available for HR / Manager only.</p>;

  return (
    <div>
      <h1>Activity Log / Audit Trail</h1>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>User</th>
              <th>Module</th>
              <th>Action</th>
              <th>IP</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log._id}>
                <td>{new Date(log.createdAt).toLocaleString()}</td>
                <td>{log.user?.email || "System"}</td>
                <td>{log.module}</td>
                <td>{log.action}</td>
                <td>{log.ipAddress || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AuditPage;
