import React, { useState } from "react";
import { loginAdmin, loginEmployee, register } from "../services/authService";

function AuthPage({ onAuth }) {
  const [mode, setMode] = useState("employee-login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const data = mode === "employee-login"
        ? await loginEmployee({ email: form.email, password: form.password })
        : mode === "admin-login"
          ? await loginAdmin({ email: form.email, password: form.password })
          : await register({ name: form.name, email: form.email, password: form.password });
      onAuth(data);
    } catch (err) {
      setError(err.response?.data?.message || "Authentication failed");
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-shell card">
        <form onSubmit={handleSubmit}>
          <h1>
            {mode === "employee-login" && "Employee Login"}
            {mode === "admin-login" && "Admin Login (HR / Manager)"}
            {mode === "register" && "Employee Register"}
          </h1>
          <div className="auth-tabs w-full">
            <button type="button" className={`tab-btn ${mode === "employee-login" ? "active" : ""}`} onClick={() => setMode("employee-login")}>
              Employee Login
            </button>
            <button type="button" className={`tab-btn ${mode === "admin-login" ? "active" : ""}`} onClick={() => setMode("admin-login")}>
              Admin Login
            </button>
            {/* <button type="button" className={`tab-btn ${mode === "register" ? "active" : ""}`} onClick={() => setMode("register")}>
              Register
            </button> */}
          </div>
          {mode === "register" && (
            <input
              name="name"
              placeholder="Full Name"
              value={form.name}
              onChange={handleChange}
              required
            />
          )}
          <input
            name="email"
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={handleChange}
            required
          />
          <input
            name="password"
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={handleChange}
            required
          />
          {error && <p className="error">{error}</p>}
          <button type="submit">
            {mode === "register" ? "Create Employee Account" : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default AuthPage;



