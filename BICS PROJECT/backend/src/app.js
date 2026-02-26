const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const path = require("path");
const errorHandler = require("./middleware/errorMiddleware");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const taskRoutes = require("./routes/taskRoutes");
const workflowRoutes = require("./routes/workflowRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const auditRoutes = require("./routes/auditRoutes");
const fileRoutes = require("./routes/fileRoutes");
const taskFileRoutes = require("./routes/taskFileRoutes");
const settingsRoutes = require("./routes/settingsRoutes");

const app = express();

app.set("etag", false);
app.use(cors({ origin: process.env.CLIENT_URL || "*" }));
app.use(express.json());
app.use(morgan("dev"));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/workflow", workflowRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/audit", auditRoutes);
app.use("/api/files", fileRoutes);
app.use("/api/task", taskFileRoutes);
app.use("/api/settings", settingsRoutes);

app.use(errorHandler);

module.exports = app;
