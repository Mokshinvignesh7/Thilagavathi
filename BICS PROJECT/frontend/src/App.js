import React, { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";
import UsersPage from "./pages/UsersPage";
import TasksPage from "./pages/TasksPage";
import WorkflowPage from "./pages/WorkflowPage";
import NotificationsPage from "./pages/NotificationsPage";
import AuditPage from "./pages/AuditPage";
import { getMe } from "./services/authService";
import api from "./services/api";
import { canAccessRoute, isAdminRole } from "./utils/roles";

function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState("light");

  const loadMe = async () => {
    if (!token) return;
    try {
      const me = await getMe();
      setUser(me);
    } catch (error) {
      localStorage.removeItem("token");
      setToken("");
      setUser(null);
    }
  };

  useEffect(() => {
    loadMe();
  }, [token]);

  useEffect(() => {
    const activeTheme = user?.preferences?.theme || theme || "light";
    setTheme(activeTheme);
    document.body.setAttribute("data-theme", activeTheme);
  }, [user?.preferences?.theme]);

  const handleAuth = (data) => {
    localStorage.setItem("token", data.token);
    setToken(data.token);
    setUser({
      _id: data._id,
      name: data.name,
      email: data.email,
      role: data.role
    });
  };

  const handleToggleTheme = async () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    document.body.setAttribute("data-theme", nextTheme);
    try {
      const response = await api.put("/users/profile", {
        name: user?.name,
        preferences: {
          ...(user?.preferences || {}),
          theme: nextTheme
        }
      });
      setUser(response.data);
    } catch (error) {
      // Keep local fallback theme even if API persistence fails.
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken("");
    setUser(null);
  };

  return (
    <Routes>
      <Route path="/auth" element={token ? <Navigate to="/" replace /> : <AuthPage onAuth={handleAuth} />} />
      <Route
        path="*"
        element={
          <ProtectedRoute token={token}>
            <Layout user={user} theme={theme} onToggleTheme={handleToggleTheme} onLogout={handleLogout}>
              <Routes>
                <Route path="/" element={<Navigate to={isAdminRole(user?.role) ? "/dashboard" : "/tasks"} replace />} />
                <Route path="/dashboard" element={<DashboardPage user={user} />} />
                <Route
                  path="/users"
                  element={canAccessRoute(user?.role, "/users") ? <UsersPage user={user} /> : <Navigate to="/" replace />}
                />
                <Route path="/tasks" element={<TasksPage user={user} />} />
                <Route path="/workflow" element={<WorkflowPage user={user} />} />
                <Route path="/notifications" element={<NotificationsPage user={user} />} />
                <Route
                  path="/audit"
                  element={canAccessRoute(user?.role, "/audit") ? <AuditPage user={user} /> : <Navigate to="/" replace />}
                />
                <Route path="*" element={<Navigate to={isAdminRole(user?.role) ? "/dashboard" : "/tasks"} replace />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default App;
