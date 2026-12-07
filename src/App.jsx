import React, { useEffect, useRef, useState } from "react";
import "./App.css";

const toLocalISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;

const today = toLocalISO(new Date());

const initialForm = {
  company: "",
  role: "",
  location: "",
  status: "Applied",
  date: today,
  followUp: "",
  notes: "",
};

const statuses = ["Applied", "Interview", "Selected", "Rejected"];
const closedStatuses = ["Selected", "Rejected"];

function App() {
  const [jobs, setJobs] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("jobtrack_jobs"));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const [activePage, setActivePage] = useState("Dashboard");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [applicationsView, setApplicationsView] = useState("board");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverStatus, setDragOverStatus] = useState(null);

  const [theme, setTheme] = useState(
    () => localStorage.getItem("jobtrack_theme") || "light"
  );

  const [form, setForm] = useState(initialForm);
  const formRef = useRef(null);
  const importRef = useRef(null);

  useEffect(() => {
    localStorage.setItem("jobtrack_jobs", JSON.stringify(jobs));
  }, [jobs]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("jobtrack_theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const scrollToForm = () => {
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  };

  const changePage = (page) => {
    setActivePage(page);
    setShowForm(false);
    setEditingId(null);
    setFormError("");
    setSearch("");
  };

  const openApplicationForm = () => {
    setForm({ ...initialForm, date: toLocalISO(new Date()) });
    setEditingId(null);
    setFormError("");
    setShowForm(true);
    scrollToForm();
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormError("");
    setForm({ ...initialForm, date: toLocalISO(new Date()) });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!form.company.trim() || !form.role.trim()) {
      setFormError("Enter a company name and a job role to save.");
      return;
    }

    if (editingId !== null) {
      setJobs((current) =>
        current.map((job) => (job.id === editingId ? { ...job, ...form } : job))
      );
    } else {
      setJobs((current) => [{ ...form, id: Date.now() }, ...current]);
    }

    closeForm();
  };

  const editJob = (job) => {
    setForm({
      company: job.company || "",
      role: job.role || "",
      location: job.location || "",
      status: job.status || "Applied",
      date: job.date || today,
      followUp: job.followUp || "",
      notes: job.notes || "",
    });

    setEditingId(job.id);
    setFormError("");
    setShowForm(true);
    scrollToForm();
  };

  const deleteJob = (id) => {
    if (window.confirm("Are you sure you want to delete this application?")) {
      setJobs((current) => current.filter((job) => job.id !== id));
    }
  };

  const updateJobStatus = (id, newStatus) => {
    setJobs((current) =>
      current.map((job) => (job.id === id ? { ...job, status: newStatus } : job))
    );
  };

  /* ---------- drag and drop (board) ---------- */

  const handleDragStart = (e, id) => {
    setDraggingId(id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(id));
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverStatus(null);
  };

  const handleDrop = (e, status) => {
    e.preventDefault();
    if (draggingId !== null) updateJobStatus(draggingId, status);
    handleDragEnd();
  };

  /* ---------- filtering and stats ---------- */

  const filteredJobs = jobs.filter((job) => {
    const searchText = search.toLowerCase();

    return (
      (job.company || "").toLowerCase().includes(searchText) ||
      (job.role || "").toLowerCase().includes(searchText) ||
      (job.location || "").toLowerCase().includes(searchText)
    );
  });

  const countStatus = (status) =>
    jobs.filter((job) => job.status === status).length;

  const weekAhead = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return toLocalISO(d);
  })();

  const dueSoon = jobs
    .filter(
      (job) =>
        job.followUp &&
        !closedStatuses.includes(job.status) &&
        job.followUp <= weekAhead
    )
    .sort((a, b) => a.followUp.localeCompare(b.followUp));

  const isOverdue = (job) =>
    job.followUp && !closedStatuses.includes(job.status) && job.followUp < today;

  const formatDate = (date) => {
    if (!date) return "—";

    const parsed = new Date(`${date}T00:00:00`);

    if (Number.isNaN(parsed.getTime())) return date;

    return parsed.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const statusClass = (status) =>
    (status || "Applied").toLowerCase().replace(/\s+/g, "-");

  /* ---------- backup: export and import ---------- */

  const exportData = () => {
    const blob = new Blob([JSON.stringify(jobs, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "jobtrack-backup.json";
    link.click();

    URL.revokeObjectURL(url);
  };

  const importData = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);

        if (!Array.isArray(data)) throw new Error("Not a list");

        const valid = data
          .filter((item) => item && item.company && item.role)
          .map((item, index) => ({
            id: item.id ?? Date.now() + index,
            company: String(item.company),
            role: String(item.role),
            location: item.location ? String(item.location) : "",
            status: statuses.includes(item.status) ? item.status : "Applied",
            date: item.date || today,
            followUp: item.followUp || "",
            notes: item.notes ? String(item.notes) : "",
          }));

        if (valid.length === 0) throw new Error("No applications found");

        setJobs((current) => {
          const existing = new Set(current.map((job) => job.id));
          const fresh = valid.filter((job) => !existing.has(job.id));
          return [...fresh, ...current];
        });

        setNotice("Backup imported. Duplicates were skipped.");
      } catch {
        setNotice("Import failed. Choose a JobTrack backup (.json) file.");
      }
    };

    reader.onerror = () =>
      setNotice("Import failed. The file could not be read.");

    reader.readAsText(file);
  };

  const clearData = () => {
    if (window.confirm("Delete all your saved applications? This cannot be undone.")) {
      setJobs([]);
    }
  };

  /* ---------- chart data (fixed month overflow) ---------- */

  const monthlyData = Array.from({ length: 6 }, (_, index) => {
    const now = new Date();
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);

    const month = date.toLocaleDateString("en-IN", { month: "short" });
    const monthKey = `${date.getFullYear()}-${String(
      date.getMonth() + 1
    ).padStart(2, "0")}`;

    const count = jobs.filter((job) =>
      (job.date || "").startsWith(monthKey)
    ).length;

    return { month, count };
  });

  const maxMonthly = Math.max(...monthlyData.map((item) => item.count), 1);

  /* ---------- render helpers ---------- */

  const renderForm = () => (
    <form className="job-form" ref={formRef} onSubmit={handleSubmit}>
      <div className="form-heading">
        <div>
          <h3>{editingId !== null ? "Edit Application" : "Add New Application"}</h3>
          <p>Enter your job application details below.</p>
        </div>
        <button type="button" className="close-btn" onClick={closeForm}>
          ✕
        </button>
      </div>

      {formError && (
        <div className="form-error" role="alert">
          {formError}
        </div>
      )}

      <div className="form-grid">
        <label>
          Company Name *
          <input
            value={form.company}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
            placeholder="e.g. Google"
          />
        </label>

        <label>
          Job Role *
          <input
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            placeholder="e.g. Software Developer"
          />
        </label>

        <label>
          Location
          <input
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            placeholder="e.g. Bengaluru"
          />
        </label>

        <label>
          Application Date
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
          />
        </label>

        <label>
          Application Status
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
          >
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>

        <label>
          Follow-up Date
          <input
            type="date"
            value={form.followUp}
            onChange={(e) => setForm({ ...form, followUp: e.target.value })}
          />
        </label>

        <label className="full-field">
          Notes
          <textarea
            rows="3"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Add interview details, recruiter information, etc."
          />
        </label>
      </div>

      <div className="form-actions">
        <button type="button" className="secondary-btn" onClick={closeForm}>
          Cancel
        </button>
        <button type="submit" className="primary-btn">
          {editingId !== null ? "Save Changes" : "Save Application"}
        </button>
      </div>
    </form>
  );

  const renderTable = (list) => (
    <div className="table-container">
      {list.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📂</div>
          <h3>No applications found</h3>
          <p>Add an application or try another search.</p>
        </div>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Company</th>
                <th>Job Role</th>
                <th>Location</th>
                <th>Date</th>
                <th>Follow-up</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {list.map((job) => (
                <tr key={job.id}>
                  <td className="company-cell">{job.company || "—"}</td>
                  <td>{job.role || "—"}</td>
                  <td>{job.location || "—"}</td>
                  <td>{formatDate(job.date)}</td>
                  <td className={isOverdue(job) ? "overdue-text" : ""}>
                    {formatDate(job.followUp)}
                  </td>
                  <td>
                    <select
                      className={`status-select ${statusClass(job.status)}`}
                      value={job.status || "Applied"}
                      onChange={(e) => updateJobStatus(job.id, e.target.value)}
                    >
                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="icon-btn"
                        title="Edit"
                        onClick={() => editJob(job)}
                      >
                        ✏️
                      </button>
                      <button
                        className="icon-btn delete-icon"
                        title="Delete"
                        onClick={() => deleteJob(job.id)}
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  const renderKanban = () => (
    <div className="kanban-board">
      {statuses.map((status) => {
        const columnJobs = filteredJobs.filter(
          (job) => (job.status || "Applied") === status
        );

        return (
          <div
            className={`kanban-column ${
              dragOverStatus === status ? "drag-over" : ""
            }`}
            key={status}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragOverStatus !== status) setDragOverStatus(status);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) {
                setDragOverStatus(null);
              }
            }}
            onDrop={(e) => handleDrop(e, status)}
          >
            <div className="kanban-column-header">
              <div className="column-title-wrap">
                <span className={`column-dot ${statusClass(status)}`}></span>
                <h3>{status}</h3>
              </div>
              <span className="column-count">{columnJobs.length}</span>
            </div>

            <div className="kanban-cards">
              {columnJobs.length === 0 ? (
                <div className="kanban-empty">Drop an application here</div>
              ) : (
                columnJobs.map((job) => (
                  <div
                    className={`kanban-card ${
                      draggingId === job.id ? "dragging" : ""
                    }`}
                    key={job.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, job.id)}
                    onDragEnd={handleDragEnd}
                  >
                    <div className="kanban-card-top">
                      <span className={`kanban-tag ${statusClass(status)}`}>
                        {status}
                      </span>

                      <div className="action-buttons">
                        <button
                          className="icon-btn"
                          onClick={() => editJob(job)}
                          title="Edit"
                        >
                          ✏️
                        </button>
                        <button
                          className="icon-btn delete-icon"
                          onClick={() => deleteJob(job.id)}
                          title="Delete"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>

                    <h4>{job.company || "Unknown company"}</h4>
                    <p className="kanban-role">{job.role || "—"}</p>

                    <div className="kanban-meta">
                      <span>📍 {job.location || "Not specified"}</span>
                      <span>📅 {formatDate(job.date)}</span>
                      {job.followUp && (
                        <span className={isOverdue(job) ? "overdue-text" : ""}>
                          🔔 Follow up {formatDate(job.followUp)}
                        </span>
                      )}
                    </div>

                    {job.notes && <p className="kanban-notes">{job.notes}</p>}

                    <div className="kanban-card-footer">
                      <select
                        value={job.status || "Applied"}
                        onChange={(e) => updateJobStatus(job.id, e.target.value)}
                        aria-label={`Change status for ${job.company}`}
                      >
                        {statuses.map((item) => (
                          <option key={item} value={item}>
                            Move to {item}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderDueSoon = () => (
    <section className="content-section due-section">
      <div className="section-heading">
        <div>
          <h3>Follow-ups Due</h3>
          <p>Overdue and due within the next 7 days</p>
        </div>
      </div>

      {dueSoon.length === 0 ? (
        <p className="due-empty">
          Nothing due. Add a follow-up date to an application to see it here.
        </p>
      ) : (
        <ul className="due-list">
          {dueSoon.map((job) => (
            <li key={job.id}>
              <div>
                <strong>{job.company}</strong>
                <span>{job.role}</span>
              </div>
              <div className="due-right">
                <span className={isOverdue(job) ? "overdue-text" : ""}>
                  {isOverdue(job) ? "Overdue · " : ""}
                  {formatDate(job.followUp)}
                </span>
                <button className="icon-btn" title="Edit" onClick={() => editJob(job)}>
                  ✏️
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  const renderDashboard = () => (
    <>
      <section className="welcome">
        <div>
          <span className="eyebrow">YOUR CAREER JOURNEY</span>
          <h1>Welcome back! 👋</h1>
          <p>Keep moving forward. Every application is a new opportunity.</p>
        </div>

        <button className="primary-btn" onClick={openApplicationForm}>
          + Add Application
        </button>
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon blue">📁</div>
          <p>Total Applications</p>
          <h2>{jobs.length}</h2>
          <span>All applications tracked</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon purple">📨</div>
          <p>Applied</p>
          <h2>{countStatus("Applied")}</h2>
          <span>Applications submitted</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon orange">🤝</div>
          <p>Interviews</p>
          <h2>{countStatus("Interview")}</h2>
          <span>Interview opportunities</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">🎉</div>
          <p>Selected</p>
          <h2>{countStatus("Selected")}</h2>
          <span>Successful applications</span>
        </div>
      </section>

      <section className="analytics-grid">
        <div className="analytics-card">
          <div className="section-heading">
            <div>
              <h3>Application Overview</h3>
              <p>Your application activity over the last six months</p>
            </div>
          </div>

          <div className="bar-chart">
            {monthlyData.map((item) => (
              <div className="bar-item" key={item.month + item.count}>
                <span className="bar-value">{item.count}</span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{
                      height: `${Math.max(
                        item.count === 0 ? 0 : 8,
                        (item.count / maxMonthly) * 100
                      )}%`,
                    }}
                  ></div>
                </div>
                <span className="bar-label">{item.month}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="analytics-card">
          <div className="section-heading">
            <div>
              <h3>Application Status</h3>
              <p>Current progress</p>
            </div>
          </div>

          <div className="status-breakdown">
            {statuses.map((status) => (
              <div className="status-row" key={status}>
                <div>
                  <span className={`column-dot ${statusClass(status)}`}></span>
                  {status}
                </div>
                <strong>{countStatus(status)}</strong>
              </div>
            ))}
          </div>
        </div>
      </section>

      {renderDueSoon()}

      <section className="content-section">
        <div className="section-heading">
          <div>
            <h3>Recent Applications</h3>
            <p>Your latest job applications</p>
          </div>

          <button
            className="text-btn"
            onClick={() => changePage("My Applications")}
          >
            View all →
          </button>
        </div>

        {renderTable(jobs.slice(0, 5))}
      </section>

      {showForm && renderForm()}
    </>
  );

  const renderApplications = () => (
    <>
      <section className="page-intro">
        <div>
          <h1>My Applications</h1>
          <p>Manage and track all your job applications in one place.</p>
        </div>

        <button className="primary-btn" onClick={openApplicationForm}>
          + Add Application
        </button>
      </section>

      <div className="applications-toolbar">
        <input
          className="search-input"
          placeholder="🔍 Search company, role or location..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="view-controls">
          <button
            className={applicationsView === "board" ? "view-btn active" : "view-btn"}
            onClick={() => setApplicationsView("board")}
          >
            ▦ Board
          </button>
          <button
            className={applicationsView === "list" ? "view-btn active" : "view-btn"}
            onClick={() => setApplicationsView("list")}
          >
            ☰ List
          </button>
        </div>
      </div>

      {applicationsView === "board" ? renderKanban() : renderTable(filteredJobs)}

      {showForm && renderForm()}
    </>
  );

  const renderInterviews = () => {
    const interviews = jobs.filter((job) => job.status === "Interview");

    return (
      <>
        <section className="page-intro">
          <div>
            <h1>Interviews</h1>
            <p>Keep track of your interview opportunities.</p>
          </div>
        </section>

        <div className="stats-grid interview-stats">
          <div className="stat-card">
            <div className="stat-icon orange">🤝</div>
            <p>Total Interviews</p>
            <h2>{interviews.length}</h2>
            <span>Applications in interview stage</span>
          </div>
        </div>

        {renderTable(interviews)}

        {showForm && renderForm()}
      </>
    );
  };

  const renderSettings = () => (
    <>
      <section className="page-intro">
        <div>
          <h1>Settings</h1>
          <p>Customize your JobTrack experience.</p>
        </div>
      </section>

      <div className="settings-layout">
        <div className="settings-card">
          <div className="settings-icon">🎨</div>
          <div className="settings-info">
            <h3>Appearance</h3>
            <p>Choose the theme that feels comfortable to you.</p>
          </div>

          <div className="theme-options">
            <button
              className={`theme-btn ${theme === "light" ? "active" : ""}`}
              onClick={() => setTheme("light")}
            >
              ☀️ Light Mode
              {theme === "light" && <span>✓</span>}
            </button>

            <button
              className={`theme-btn ${theme === "dark" ? "active" : ""}`}
              onClick={() => setTheme("dark")}
            >
              🌙 Dark Mode
              {theme === "dark" && <span>✓</span>}
            </button>
          </div>
        </div>

        <div className="settings-card">
          <div className="settings-icon">💾</div>
          <div className="settings-info">
            <h3>Data & Storage</h3>
            <p>
              Your {jobs.length} applications are saved locally in this browser.
              Export a backup to move them to another browser or device.
            </p>
          </div>

          <div className="settings-actions">
            <button className="secondary-btn" onClick={exportData}>
              Export Backup
            </button>
            <button
              className="secondary-btn"
              onClick={() => importRef.current?.click()}
            >
              Import Backup
            </button>
            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              onChange={importData}
              hidden
            />
          </div>
        </div>

        <div className="settings-card danger-card">
          <div className="settings-icon">⚠️</div>
          <div className="settings-info">
            <h3>Clear All Data</h3>
            <p>Remove all saved applications from this browser.</p>
          </div>

          <button className="danger-btn" onClick={clearData}>
            Clear Applications
          </button>
        </div>

        <div className="about-card">
          <h3>About JobTrack</h3>
          <p>
            JobTrack helps you organize your job search, manage applications
            and track your career progress.
          </p>
          <span>Version 1.1.0</span>
        </div>
      </div>
    </>
  );

  const menuItems = [
    { name: "Dashboard", icon: "▦" },
    { name: "My Applications", icon: "📋" },
    { name: "Interviews", icon: "🤝" },
    { name: "Settings", icon: "⚙️" },
  ];

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">J</div>
          <div>
            <h2>JobTrack</h2>
            <span>CAREER DASHBOARD</span>
          </div>
        </div>

        <div className="menu-label">MENU</div>

        <nav className="sidebar-menu">
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={`menu ${activePage === item.name ? "active" : ""}`}
              onClick={() => changePage(item.name)}
            >
              <span className="menu-icon">{item.icon}</span>
              {item.name}
              {item.name === "Dashboard" && dueSoon.length > 0 && (
                <span className="menu-badge">{dueSoon.length}</span>
              )}
              {activePage === item.name && <span className="menu-indicator"></span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span>💡</span>
            <h4>Keep going!</h4>
            <p>Every application brings you one step closer to your goal.</p>
          </div>

          <div className="sidebar-profile">
            <div className="profile-avatar">U</div>
            <div>
              <strong>Job Seeker</strong>
              <span>Personal Workspace</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <h2>{activePage}</h2>
            <p>Track your job search journey.</p>
          </div>

          <div className="topbar-actions">
            <button
              className="top-theme-btn"
              title="Toggle theme"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            >
              {theme === "light" ? "🌙" : "☀️"}
            </button>
            <div className="avatar">U</div>
          </div>
        </header>

        <div className="page-content">
          {activePage === "Dashboard" && renderDashboard()}
          {activePage === "My Applications" && renderApplications()}
          {activePage === "Interviews" && renderInterviews()}
          {activePage === "Settings" && renderSettings()}
        </div>

        <footer className="app-footer">
          Made with care for your career journey. © 2026 JobTrack
        </footer>
      </main>

      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </div>
  );
}

export default App;
