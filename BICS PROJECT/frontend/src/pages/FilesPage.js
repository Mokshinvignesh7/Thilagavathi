import React, { useEffect, useState } from "react";
import api from "../services/api";

function FilesPage() {
  const [files, setFiles] = useState([]);
  const [file, setFile] = useState(null);
  const [taskId, setTaskId] = useState("");

  const fetchFiles = async () => {
    const response = await api.get("/files");
    setFiles(response.data);
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  const uploadFile = async (e) => {
    e.preventDefault();
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    if (taskId) formData.append("taskId", taskId);
    await api.post("/files/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" }
    });
    setFile(null);
    setTaskId("");
    fetchFiles();
  };

  const downloadFile = async (id, originalName) => {
    const response = await api.get(`/files/${id}/download`, { responseType: "blob" });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", originalName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div>
      <h1>File & Document Management</h1>
      <form className="card" onSubmit={uploadFile}>
        <h3>Upload File</h3>
        <input type="file" onChange={(e) => setFile(e.target.files[0])} />
        <input placeholder="Optional task ID" value={taskId} onChange={(e) => setTaskId(e.target.value)} />
        <button type="submit">Upload</button>
      </form>
      <div className="card">
        <h3>Uploaded Files</h3>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>Size</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {files.map((f) => (
              <tr key={f._id}>
                <td>{f.originalName}</td>
                <td>{f.mimetype}</td>
                <td>{Math.ceil(f.size / 1024)} KB</td>
                <td>
                  <button onClick={() => downloadFile(f._id, f.originalName)}>
                    Download
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default FilesPage;
