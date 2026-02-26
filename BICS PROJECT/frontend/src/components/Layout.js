import React from "react";
import { NavLink } from "react-router-dom";
import { canAccessRoute, isAdminRole } from "../utils/roles";

function Layout({ user, theme, onToggleTheme, onLogout, children }) {
  const allLinks = [
    { to: "/dashboard", label: "Dashboard & Analytics" },
    { to: "/tasks", label: "Tasks", employeeLabel: "My Tasks" },
    { to: "/workflow", label: "Workflow", employeeLabel: "Submit Task" },
    { to: "/users", label: "Users" },
    { to: "/notifications", label: "Notifications" },
    { to: "/audit", label: "Activity Logs" }
  ];
  const links = allLinks
    .filter((link) => canAccessRoute(user?.role, link.to))
    .map((link) => ({
      ...link,
      label: !canAccessRoute(user?.role, "/users") && link.employeeLabel ? link.employeeLabel : link.label
    }));

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <h2>TaskFlow</h2>
        <p>{user?.name}</p>
        <p className="muted-line">{isAdminRole(user?.role) ? "Admin Access" : "Employee Access"}</p>
        <button type="button" className="text-btn theme-toggle" onClick={onToggleTheme}>
          Switch to {theme === "dark" ? "Light" : "Dark"} mode
        </button>
        <nav>
          {links.map((link) => (
            <NavLink key={link.to} to={link.to}>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <button className="danger-btn" onClick={onLogout}>
          Logout
        </button>
      </aside>
      <main className="content">{children}</main>
    </div>
  );
}

export default Layout;



