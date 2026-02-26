import React, { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import { isAdminRole } from "../utils/roles";

const initialForm = {
  title: "",
  description: "",
  assignedTo: "",
  priority: "Medium",
  category: "General",
  deadline: "",
  reminderAt: ""
};

const employeeStages = ["To-Do", "In-Progress", "Review"];

function TasksPage({ user }) {
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [commentByTask, setCommentByTask] = useState({});
  const [uploadByTask, setUploadByTask] = useState({});
  const [taskFilesById, setTaskFilesById] = useState({});
  const [taskFilesOpen, setTaskFilesOpen] = useState({});
  const [filesLoadingById, setFilesLoadingById] = useState({});
  const [filesErrorById, setFilesErrorById] = useState({});
  const [previewByTask, setPreviewByTask] = useState({});
  const adminView = isAdminRole(user?.role);

  const fetchTasks = async () => {
    try {
      setError("");
      const response = await api.get("/tasks");
      setTasks(response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load tasks");
      setTasks([]);
    }
  };

  const fetchUsers = async () => {
    const response = await api.get("/users");
    setUsers(response.data);
  };

  useEffect(() => {
    fetchTasks();
    if (adminView) fetchUsers();
  }, [user?.role]);

  const employeeTasks = useMemo(
    () => tasks.filter((task) => String(task.assignedTo?._id || "") === String(user?._id || "")),
    [tasks, user?._id]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    const payload = {
      ...form,
      assignedTo: form.assignedTo || null,
      deadline: form.deadline || null,
      reminderAt: form.reminderAt || null
    };
    try {
      if (editingId) await api.put(`/tasks/${editingId}`, payload);
      else await api.post("/tasks", payload);
      setForm(initialForm);
      setEditingId("");
      setSuccess(editingId ? "Task updated" : "Task created");
      fetchTasks();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save task");
    }
  };

  const startEdit = (task) => {
    setEditingId(task._id);
    setForm({
      title: task.title || "",
      description: task.description || "",
      assignedTo: task.assignedTo?._id || "",
      priority: task.priority || "Medium",
      category: task.category || "General",
      deadline: task.deadline ? task.deadline.slice(0, 16) : "",
      reminderAt: task.reminderAt ? task.reminderAt.slice(0, 16) : ""
    });
  };

  const handleDelete = async (taskId) => {
    try {
      await api.delete(`/tasks/${taskId}`);
      setSuccess("Task deleted");
      fetchTasks();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete task");
    }
  };

  const updateStage = async (taskId, stage) => {
    if (!stage) return;
    try {
      await api.put(`/tasks/${taskId}`, { stage });
      setSuccess("Task status updated");
      fetchTasks();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update status");
    }
  };

  const uploadWork = async (taskId) => {
    const file = uploadByTask[taskId];
    if (!file) {
      setError("Select a file first");
      return;
    }
    const formData = new FormData();
    formData.append("file", file);
    formData.append("taskId", taskId);
    try {
      await api.post("/files/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setSuccess("Work file uploaded");
      setUploadByTask((prev) => ({ ...prev, [taskId]: null }));
      fetchTasks();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to upload work");
    }
  };

  const addComment = async (taskId) => {
    const message = (commentByTask[taskId] || "").trim();
    if (!message) {
      setError("Comment cannot be empty");
      return;
    }
    try {
      await api.post(`/tasks/${taskId}/comments`, { message });
      setCommentByTask((prev) => ({ ...prev, [taskId]: "" }));
      setSuccess("Comment added");
      fetchTasks();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add comment");
    }
  };

  const formatBytes = (bytes) => {
    if (!bytes && bytes !== 0) return "-";
    const units = ["B", "KB", "MB", "GB"];
    let value = bytes;
    let unitIndex = 0;
    while (value >= 1024 && unitIndex < units.length - 1) {
      value /= 1024;
      unitIndex += 1;
    }
    return `${value.toFixed(value >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
  };

  const loadTaskFiles = async (taskId, { force } = {}) => {
    if (!force && taskFilesById[taskId]) return;
    setFilesLoadingById((prev) => ({ ...prev, [taskId]: true }));
    setFilesErrorById((prev) => ({ ...prev, [taskId]: "" }));
    try {
      const response = await api.get(`/tasks/${taskId}/files`);
      setTaskFilesById((prev) => ({ ...prev, [taskId]: response.data }));
    } catch (err) {
      setFilesErrorById((prev) => ({
        ...prev,
        [taskId]: err.response?.data?.message || "Failed to load task files"
      }));
    } finally {
      setFilesLoadingById((prev) => ({ ...prev, [taskId]: false }));
    }
  };

  const toggleTaskFiles = async (taskId) => {
    const nextOpen = !taskFilesOpen[taskId];
    setTaskFilesOpen((prev) => ({ ...prev, [taskId]: nextOpen }));
    if (nextOpen) {
      await loadTaskFiles(taskId);
    }
  };

  const selectPreview = (taskId, file) => {
    setPreviewByTask((prev) => ({ ...prev, [taskId]: file }));
  };

  const clearPreview = (taskId) => {
    setPreviewByTask((prev) => ({ ...prev, [taskId]: null }));
  };

  const renderPreview = (file) => {
    if (!file) return null;
    if (file.mimetype?.startsWith("image/")) {
      return <img src={file.fileUrl} alt={file.originalName} className="file-preview-media" />;
    }
    if (file.mimetype === "application/pdf") {
      return (
        <iframe
          title={file.originalName}
          src={file.fileUrl}
          className="file-preview-media"
        />
      );
    }
    return (
      <div className="file-preview-fallback">
        <p>Preview not available for this file type.</p>
        <button type="button" onClick={() => window.open(file.fileUrl, "_blank", "noopener,noreferrer")}>
          View in new tab
        </button>
      </div>
    );
  };

  return (
    <div>
      <h1>Task Management</h1>
      {error && <p className="error">{error}</p>}
      {success && <p>{success}</p>}

      {adminView && (
        <form className="card" onSubmit={handleSubmit}>
          <h3>{editingId ? "Edit Task" : "Create & Assign Task"}</h3>
          <input name="title" placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <textarea name="description" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="grid-2">
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>
            <input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          </div>
          <div className="grid-2">
            <input type="datetime-local" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
            <input type="datetime-local" value={form.reminderAt} onChange={(e) => setForm({ ...form, reminderAt: e.target.value })} />
          </div>
          <select value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}>
            <option value="">Unassigned</option>
            {users.map((member) => (
              <option key={member._id} value={member._id}>
                {member.name} ({member.role})
              </option>
            ))}
          </select>
          <button type="submit">{editingId ? "Update Task" : "Create Task"}</button>
        </form>
      )}

      {!adminView && (
        <div className="card">
          <h3>Employee Work Area</h3>
          <p>View assigned tasks, update task status, upload work files, and comment for reviewer context.</p>
        </div>
      )}

      <div className="card">
        <h3>{adminView ? "Task List" : "My Assigned Tasks"}</h3>
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Priority</th>
              <th>Stage</th>
              <th>Assigned To</th>
              <th>Deadline</th>
              {adminView && <th>Files</th>}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {(adminView ? tasks : employeeTasks).map((task) => {
              const files = taskFilesById[task._id] || [];
              const previewFile = previewByTask[task._id];
              const isOpen = taskFilesOpen[task._id];
              return (
                <React.Fragment key={task._id}>
                  <tr>
                    <td>{task.title}</td>
                    <td>{task.priority}</td>
                    <td>{task.stage}</td>
                    <td>{task.assignedTo?.name || "-"}</td>
                    <td>{task.deadline ? new Date(task.deadline).toLocaleString() : "-"}</td>
                    {adminView && (
                      <td>
                        <div className="table-actions">
                          <button type="button" onClick={() => toggleTaskFiles(task._id)}>
                            {isOpen ? "Hide Files" : `Files (${task.attachments?.length || 0})`}
                          </button>
                        </div>
                      </td>
                    )}
                    <td>
                      {adminView && <button onClick={() => startEdit(task)}>Edit</button>}
                      {adminView && (
                        <button className="danger-btn" onClick={() => handleDelete(task._id)}>
                          Delete
                        </button>
                      )}
                      {!adminView && (
                        <select value="" onChange={(e) => updateStage(task._id, e.target.value)}>
                          <option value="">Update Status</option>
                          {employeeStages.map((stage) => (
                            <option key={stage} value={stage}>
                              {stage}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                  </tr>
                  {adminView && isOpen && (
                    <tr className="file-preview-row">
                      <td colSpan={7}>
                        <div className="file-panel">
                          <div className="file-panel-header">
                            <div>
                              <strong>Uploaded Files</strong>
                              <span className="file-panel-meta">{files.length} files</span>
                            </div>
                            <div className="file-panel-actions">
                              <button type="button" onClick={() => loadTaskFiles(task._id, { force: true })}>
                                Refresh
                              </button>
                              <button type="button" className="text-btn" onClick={() => toggleTaskFiles(task._id)}>
                                Close
                              </button>
                            </div>
                          </div>

                          {filesLoadingById[task._id] && <p>Loading files...</p>}
                          {filesErrorById[task._id] && <p className="error">{filesErrorById[task._id]}</p>}

                          {!filesLoadingById[task._id] && files.length === 0 && (
                            <p>No uploaded files for this task yet.</p>
                          )}

                          {!filesLoadingById[task._id] && files.length > 0 && (
                            <div className="file-list">
                              {files.map((file) => (
                                <div className="file-item" key={file._id}>
                                  <div className="file-item-info">
                                    <div className="file-name">{file.originalName}</div>
                                    <div className="file-meta">
                                      {file.employeeId?.name || file.uploadedBy?.name || "Unknown"}
                                      <span>•</span>
                                      {formatBytes(file.size)}
                                      <span>•</span>
                                      {new Date(file.createdAt).toLocaleString()}
                                    </div>
                                  </div>
                                  <div className="file-item-actions">
                                    <button type="button" onClick={() => window.open(file.fileUrl, "_blank", "noopener,noreferrer")}>
                                      View
                                    </button>
                                    <button type="button" className="text-btn" onClick={() => selectPreview(task._id, file)}>
                                      Preview
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {previewFile && (
                            <div className="file-preview">
                              <div className="file-preview-header">
                                <strong>{previewFile.originalName}</strong>
                                <button type="button" className="text-btn" onClick={() => clearPreview(task._id)}>
                                  Close Preview
                                </button>
                              </div>
                              {renderPreview(previewFile)}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {!adminView && employeeTasks.map((task) => (
        <div className="card" key={`work-${task._id}`}>
          <h3>{task.title} - Work Updates</h3>
          <div className="grid-2">
            <div>
              <label>Upload Work</label>
              <input
                type="file"
                onChange={(e) => setUploadByTask((prev) => ({ ...prev, [task._id]: e.target.files?.[0] }))}
              />
              <button type="button" onClick={() => uploadWork(task._id)}>
                Upload
              </button>
              <p>Files: {task.attachments?.length || 0}</p>
            </div>
            <div>
              <label>Add Comment</label>
              <textarea
                value={commentByTask[task._id] || ""}
                placeholder="Add progress note"
                onChange={(e) => setCommentByTask((prev) => ({ ...prev, [task._id]: e.target.value }))}
              />
              <button type="button" onClick={() => addComment(task._id)}>
                Comment
              </button>
            </div>
          </div>
          <div>
            <h4>Recent Comments</h4>
            {(task.comments || []).slice(-3).reverse().map((comment) => (
              <div className="row" key={comment._id || `${task._id}-${comment.createdAt}`}>
                <span>{comment.message}</span>
                <small>{comment.createdBy?.name || "Unknown"} at {new Date(comment.createdAt).toLocaleString()}</small>
              </div>
            ))}
            {(!task.comments || task.comments.length === 0) && <p>No comments yet.</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

export default TasksPage;
