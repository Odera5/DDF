import { useEffect, useState } from "react";
import { appointmentTypes, dentalChartRows, legendItems, navItems } from "./dashboardData";
import { AlertIcon, buildPathologyRows, flagClass, formatFindingLabel, MiniChart, NavIcon, summarizeChartFindings } from "./dashboardHelpers";
import { NavLink } from "react-router-dom";
import { ModalShell } from "./productPages";
import { createStaffUser, deleteStaffUser, fetchStaffUsers, resetStaffUserPassword, updateStaffUser } from "./clinicApi";
import { useClinicStore } from "./useClinicStore";

export function Sidebar({ currentUser, onSignOut }) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const userRole = currentUser?.role;
  const visibleNavItems = navItems.filter((item) => {
    if (item.id === "images") return ["ADMIN", "DENTIST"].includes(userRole);
    if (item.id === "billing") return ["ADMIN", "DENTIST", "RECEPTIONIST"].includes(userRole);
    if (item.id === "reports" || item.id === "business") return ["ADMIN", "DENTIST"].includes(userRole);
    return true;
  });

  return (
    <>
      <nav aria-label="Primary" className="sidebar">
        <div aria-hidden="true" className="sidebar-logo">
          <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
            <path d="M12 2C8 2 5 5.5 5 9c0 4 2 6 3 8 .5 1 1 2 1 3h6c0-1 .5-2 1-3 1-2 3-4 3-8 0-3.5-3-7-7-7z" />
            <path d="M9 20h6" />
          </svg>
        </div>
        {visibleNavItems.map((item) => (
          <NavLink
            key={item.id}
            to={`/${item.id === "dashboard" ? "" : item.id}`}
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
            title={item.label}
          >
            <NavIcon type={item.icon} />
            {item.dot ? <div className="nav-dot" /> : null}
          </NavLink>
        ))}
        <div className="sidebar-bottom">
          <button aria-label="Settings" className="nav-item" onClick={() => setIsSettingsOpen(true)} type="button" style={{ background: "transparent", border: "none" }}>
            <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14" />
            </svg>
          </button>
          <button aria-label="User Profile" className="avatar-sm" onClick={() => setIsSettingsOpen(true)} type="button" style={{ border: "none" }}>
            {getUserAvatarLabel(currentUser)}
          </button>
        </div>
      </nav>
      {isSettingsOpen ? <SettingsModal currentUser={currentUser} onClose={() => setIsSettingsOpen(false)} onSignOut={onSignOut} /> : null}
    </>
  );
}

function SettingsModal({ currentUser, onClose, onSignOut }) {
  const theme = useClinicStore((state) => state.theme);
  const setTheme = useClinicStore((state) => state.setTheme);
  const micSensitivity = useClinicStore((state) => state.micSensitivity);
  const setMicSensitivity = useClinicStore((state) => state.setMicSensitivity);
  const [staffUsers, setStaffUsers] = useState([]);
  const [staffStatus, setStaffStatus] = useState("idle");
  const [staffError, setStaffError] = useState("");
  const [staffMessage, setStaffMessage] = useState("");
  const [staffForm, setStaffForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "DENTIST",
  });
  const [editingUserId, setEditingUserId] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    role: "DENTIST",
    isActive: true,
  });
  const [passwordResetUserId, setPasswordResetUserId] = useState(null);
  const [passwordResetValue, setPasswordResetValue] = useState("");
  const isAdmin = currentUser?.role === "ADMIN";

  useEffect(() => {
    if (!isAdmin) return;
    void loadStaffUsers();
  }, [isAdmin]);

  async function loadStaffUsers() {
    try {
      setStaffStatus("loading");
      setStaffError("");
      setStaffMessage("");
      const users = await fetchStaffUsers();
      setStaffUsers(users);
      setStaffStatus("ready");
    } catch (error) {
      setStaffStatus("error");
      setStaffError(error?.message ?? "Unable to load staff users.");
    }
  }

  async function handleCreateStaffUser() {
    try {
      setStaffStatus("saving");
      setStaffError("");
      setStaffMessage("");
      const user = await createStaffUser(staffForm);
      setStaffUsers((current) => [...current, user].sort((a, b) => a.name.localeCompare(b.name)));
      setStaffForm({
        name: "",
        email: "",
        password: "",
        role: "DENTIST",
      });
      setStaffStatus("ready");
      setStaffMessage("Staff user created.");
    } catch (error) {
      setStaffStatus("error");
      setStaffError(error?.message ?? "Unable to create staff user.");
    }
  }

  async function handleUpdateStaffUser(userId) {
    try {
      setStaffStatus("saving");
      setStaffError("");
      setStaffMessage("");
      const user = await updateStaffUser(userId, editForm);
      setStaffUsers((current) =>
        current
          .map((item) => (item.id === userId ? user : item))
          .sort((a, b) => a.name.localeCompare(b.name)),
      );
      setEditingUserId(null);
      setStaffStatus("ready");
      setStaffMessage("Staff user updated.");
    } catch (error) {
      setStaffStatus("error");
      setStaffError(error?.message ?? "Unable to update staff user.");
    }
  }

  async function handleResetPassword(userId) {
    try {
      setStaffStatus("saving");
      setStaffError("");
      setStaffMessage("");
      await resetStaffUserPassword(userId, passwordResetValue);
      setPasswordResetUserId(null);
      setPasswordResetValue("");
      setStaffStatus("ready");
      setStaffMessage("Password reset completed. Existing sessions were cleared.");
    } catch (error) {
      setStaffStatus("error");
      setStaffError(error?.message ?? "Unable to reset password.");
    }
  }

  async function handleDeleteStaffUser(userId) {
    try {
      setStaffStatus("saving");
      setStaffError("");
      setStaffMessage("");
      await deleteStaffUser(userId);
      setStaffUsers((current) => current.filter((item) => item.id !== userId));
      setStaffStatus("ready");
      setStaffMessage("Staff user deleted.");
    } catch (error) {
      setStaffStatus("error");
      setStaffError(error?.message ?? "Unable to delete staff user.");
    }
  }

  return (
    <ModalShell onClose={onClose}>
      <div aria-labelledby="settings-modal-title" aria-modal="true" className="modal-card" role="dialog" style={{ maxWidth: 520 }}>
        <div className="panel-head">
          <div>
            <h3 id="settings-modal-title">Preferences</h3>
            <p>Manage your account, theme, and API connections.</p>
            <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 6 }}>
              {getUserDisplayName(currentUser)} | {getUserRoleLabel(currentUser)}
            </div>
          </div>
          <button aria-label="Close settings form" className="td-close" onClick={onClose} type="button">x</button>
        </div>
        <div className="form-grid">
          <label className="full">
            Color Theme
            <select value={theme} onChange={(e) => setTheme(e.target.value)}>
              <option value="light">Standard Light</option>
            </select>
          </label>
          <label className="full">
            Hardware Overrides
            <select>
              <option>Use Browser Default (Web Speech API)</option>
              <option>External Dictaphone Mapping</option>
            </select>
          </label>
          <label className="full">
            Microphone Sensitivity
            <div style={{ padding: "10px 0" }}>
              <input type="range" min="1" max="100" value={micSensitivity} onChange={(e) => setMicSensitivity(Number(e.target.value))} style={{ width: "100%" }} />
            </div>
          </label>
          {isAdmin ? (
            <>
              <div className="full" style={{ marginTop: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>Staff Access</div>
                <div style={{ fontSize: 11, color: "var(--text-3)", marginBottom: 10 }}>
                  Create doctors, admins, and reception users directly from the app.
                </div>
                <div className="form-grid" style={{ marginBottom: 10 }}>
                  <label>
                    Name
                    <input value={staffForm.name} onChange={(e) => setStaffForm((current) => ({ ...current, name: e.target.value }))} />
                  </label>
                  <label>
                    Role
                    <select value={staffForm.role} onChange={(e) => setStaffForm((current) => ({ ...current, role: e.target.value }))}>
                      <option value="DENTIST">Dentist</option>
                      <option value="RECEPTIONIST">Reception</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  </label>
                  <label className="full">
                    Email
                    <input type="email" value={staffForm.email} onChange={(e) => setStaffForm((current) => ({ ...current, email: e.target.value }))} />
                  </label>
                  <label className="full">
                    Password
                    <input type="password" value={staffForm.password} onChange={(e) => setStaffForm((current) => ({ ...current, password: e.target.value }))} />
                  </label>
                </div>
                <div className="action-row" style={{ marginBottom: 10 }}>
                  <button className="btn btn-primary" disabled={staffStatus === "saving"} onClick={handleCreateStaffUser} type="button">
                    {staffStatus === "saving" ? "Creating..." : "Create Staff User"}
                  </button>
                  <button className="btn" onClick={loadStaffUsers} type="button">Refresh Staff</button>
                </div>
                {staffError ? <div className="field-error" style={{ display: "block", marginBottom: 10 }}>{staffError}</div> : null}
                {staffMessage ? <div style={{ fontSize: 11, color: "var(--teal-d)", marginBottom: 10 }}>{staffMessage}</div> : null}
                <div className="stack-list">
                  {staffUsers.map((user) => (
                    <div className="mini-card" key={user.id}>
                      {editingUserId === user.id ? (
                        <>
                          <input value={editForm.name} onChange={(e) => setEditForm((current) => ({ ...current, name: e.target.value }))} />
                          <input value={editForm.email} onChange={(e) => setEditForm((current) => ({ ...current, email: e.target.value }))} />
                          <select
                            disabled={user.id === currentUser?.id}
                            value={editForm.role}
                            onChange={(e) => setEditForm((current) => ({ ...current, role: e.target.value }))}
                          >
                            <option value="DENTIST">Dentist</option>
                            <option value="RECEPTIONIST">Reception</option>
                            <option value="ADMIN">Admin</option>
                          </select>
                          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
                            <input
                              checked={editForm.isActive}
                              disabled={user.id === currentUser?.id}
                              onChange={(e) => setEditForm((current) => ({ ...current, isActive: e.target.checked }))}
                              type="checkbox"
                            />
                            Active
                          </label>
                          {user.id === currentUser?.id ? (
                            <div style={{ fontSize: 11, color: "var(--text-3)" }}>Your own role and active status are protected.</div>
                          ) : null}
                          <div className="action-row">
                            <button className="btn btn-primary btn-sm" onClick={() => handleUpdateStaffUser(user.id)} type="button">Save</button>
                            <button className="btn btn-sm" onClick={() => setEditingUserId(null)} type="button">Cancel</button>
                          </div>
                        </>
                      ) : (
                        <>
                          <strong>{user.name}</strong>
                          <span>{user.email}</span>
                          <span>{`${getUserRoleLabel(user)} | ${user.isActive ? "Active" : "Inactive"}`}</span>
                          <div className="action-row">
                            <button
                              className="btn btn-sm"
                              onClick={() => {
                                setEditingUserId(user.id);
                                setEditForm({
                                  name: user.name,
                                  email: user.email,
                                  role: user.role,
                                  isActive: user.isActive,
                                });
                              }}
                              type="button"
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-sm"
                              onClick={() => {
                                setPasswordResetUserId((current) => (current === user.id ? null : user.id));
                                setPasswordResetValue("");
                              }}
                              type="button"
                            >
                              Reset Password
                            </button>
                            {user.id !== currentUser?.id ? (
                              <button
                                className="btn btn-sm"
                                onClick={() => handleDeleteStaffUser(user.id)}
                                style={{ color: "var(--red)" }}
                                type="button"
                              >
                                Delete
                              </button>
                            ) : null}
                          </div>
                          {passwordResetUserId === user.id ? (
                            <div className="action-row">
                              <input
                                placeholder="New password"
                                type="password"
                                value={passwordResetValue}
                                onChange={(e) => setPasswordResetValue(e.target.value)}
                              />
                              <button className="btn btn-primary btn-sm" onClick={() => handleResetPassword(user.id)} type="button">
                                Save Password
                              </button>
                            </div>
                          ) : null}
                        </>
                      )}
                    </div>
                  ))}
                  {!staffUsers.length && staffStatus === "ready" ? <div className="empty-state">No staff users found.</div> : null}
                </div>
              </div>
            </>
          ) : null}
        </div>
        <div className="modal-actions" style={{ marginTop: 24, justifyContent: "space-between" }}>
          <button className="btn" onClick={onSignOut} style={{ color: "var(--red)" }} type="button">Sign Out</button>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn" onClick={onClose} type="button">Cancel</button>
            <button className="btn btn-primary" onClick={onClose} type="button">Save Preferences</button>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

export function Topbar({
  currentUser,
  onStartNewPatient,
  patients,
  permissions,
  searchResults = patients,
  searchValue,
  onPatientSelect,
  onSearchChange,
}) {
  const showDropdown = searchValue.trim().length > 0;
  const todayLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  return (
    <div className="topbar">
      <div>
        <div className="page-title">{`Good morning, ${getUserDisplayName(currentUser)}`}</div>
        <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>
          {todayLabel} | {patients.length} active patients loaded | {getUserRoleLabel(currentUser)}
        </div>
      </div>
      <div className="topbar-right">
        <div className={`search-wrap ${showDropdown ? "open" : ""}`}>
          <label className="sr-only" htmlFor="patient-search">
            Search patients by name, ID, or phone
          </label>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            aria-controls="patient-search-results"
            aria-expanded={showDropdown}
            className="search-input"
            id="patient-search"
            placeholder="Search patients, ID, phone..."
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
          />
          <div className="search-dropdown" id="patient-search-results" role="listbox">
            {searchResults.length ? (
              searchResults.map((patient, index) => {
                const patientKey = patient.key ?? patient.id ?? patient.patientId ?? `${patient.name ?? "patient"}-${index}`;
                const avatarStyle = {
                  background: patient.color?.bg ?? "var(--teal-l)",
                  color: patient.color?.text ?? "var(--teal-d)",
                };

                return (
                  <button key={patientKey} className="search-item" onClick={() => onPatientSelect(patientKey)} role="option" type="button">
                    <div className="search-avatar" style={avatarStyle}>{patient.initials}</div>
                    <div className="search-info">
                      <div className="name">{patient.name}</div>
                      <div className="sub">{`ID: ${patient.patientId ?? "N/A"}`} | Last: {patient.visits?.[0]?.date ?? "N/A"}</div>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="search-item" style={{ cursor: "default" }}>
                <div className="search-info">
                  <div className="name">No matching patients</div>
                  <div className="sub">Try a name, ID, or phone number.</div>
                </div>
              </div>
            )}
          </div>
        </div>
        {permissions?.canManagePatients ? (
          <button className="btn btn-primary btn-sm" onClick={onStartNewPatient} style={{ display: "flex", alignItems: "center", gap: 5, whiteSpace: "nowrap" }} type="button">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" width="12" height="12">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            New Patient
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function MetricGrid({ activeDateLabel, appointments, messages = [], patients }) {
  const todayAppointments = appointments.filter((appointment) => appointment.dateLabel === activeDateLabel);
  const checkedIn = todayAppointments.filter((appointment) => appointment.status === "Checked In").length;
  const pendingConsent = todayAppointments.filter((appointment) => appointment.status === "Needs Consent").length;
  const activeChairs = new Set(todayAppointments.map((appointment) => appointment.chair).filter(Boolean)).size;
  const todayVisitRecords = patients.flatMap((patient) =>
    (patient.clinicalRecords ?? []).filter((record) => isSameClinicDay(record.date || record.dateLabel, activeDateLabel)),
  );
  const imagingLoad = todayVisitRecords.reduce((total, record) => total + (record.images?.length ?? 0), 0);
  const treatmentLoad = todayVisitRecords.filter((record) => {
    const chartedTeeth = Object.keys(record.chartDetails?.teeth ?? {}).length;
    const noteCount = record.notes?.length ?? 0;
    const paymentCount = record.payments?.length ?? 0;
    const nonImagingEvents = (record.events ?? []).filter((event) => !/imaging|x-?ray/i.test(event.label ?? "")).length;
    return chartedTeeth > 0 || noteCount > 0 || paymentCount > 0 || nonImagingEvents > 1;
  }).length;
  const clinicalLoad = imagingLoad + treatmentLoad;
  const outstanding = patients.reduce((total, patient) => total + parseMoney(patient.billingSummary?.[0]?.value), 0);
  const outstandingPatients = patients.filter((patient) => parseMoney(patient.billingSummary?.[0]?.value) > 0).length;
  const highlightedMessages = messages.filter((message) => message.highlight).length;
  const derivedMetrics = [
    {
      label: "Chair Flow Today",
      value: String(todayAppointments.length),
      sub: `${checkedIn} checked in | ${activeChairs} chairs booked`,
      subColor: "var(--teal)",
    },
    {
      label: "Consent Queue",
      value: String(pendingConsent),
      sub: pendingConsent ? "Treatment cases waiting on consent" : "All required consents collected",
      subColor: pendingConsent ? "var(--amber-d)" : "var(--teal)",
    },
    {
      label: "Clinical Load",
      value: String(clinicalLoad),
      sub: `${imagingLoad} imaging | ${treatmentLoad} active treatment visit${treatmentLoad === 1 ? "" : "s"}`,
      subColor: "var(--text-3)",
    },
    {
      label: "Payment Follow-up",
      value: `N${(outstanding / 1000).toFixed(0)}k`,
      sub: `${outstandingPatients} patients with open balances`,
      subColor: "var(--text-3)",
      badge: highlightedMessages ? `${highlightedMessages} priority message${highlightedMessages === 1 ? "" : "s"}` : null,
      badgeClass: highlightedMessages ? "badge-up" : undefined,
    },
  ];

  return (
    <div className="metrics">
      {derivedMetrics.map((metric) => (
        <div className="metric-card" key={metric.label}>
          <div className="metric-label">{metric.label}</div>
          <div className="metric-val">{metric.value}</div>
          {metric.sub ? <div className="metric-sub" style={{ color: metric.subColor }}>{metric.sub}</div> : null}
          {metric.badge ? <div className={`metric-badge ${metric.badgeClass}`}>{metric.badge}</div> : null}
        </div>
      ))}
    </div>
  );
}

export function ScheduleSection({
  activeDateLabel,
  activeFilter,
  appointments,
  onChangeDateRange,
  onChangeFilter,
  onOpenPatient,
}) {
  const visibleAppointments = appointments.filter((appointment) => {
    if (appointment.dateLabel !== activeDateLabel) return false;
    if (appointment.status === "Checked In") return false;
    if (activeFilter === "All Chairs") return true;
    return appointment.chair === activeFilter;
  });

  return (
    <div>
      <div className="section-hd">
        <div className="section-title">Today's Schedule</div>
        <div className="action-row">
          <button className="btn btn-sm" onClick={() => onChangeDateRange?.("prev")} type="button">Prev</button>
          <button aria-disabled="true" className="btn btn-sm btn-static schedule-date-pill" type="button">{activeDateLabel}</button>
          <button className="btn btn-sm" onClick={() => onChangeDateRange?.("next")} type="button">Next</button>
        </div>
      </div>
      <div className="schedule-wrap">
        <div className="schedule-tabs">
          {["All Chairs", "Chair 1", "Chair 2", "Chair 3"].map((chair) => (
            <button
              key={chair}
              className={`sched-tab ${activeFilter === chair ? "active" : ""}`}
              onClick={() => onChangeFilter(chair)}
              type="button"
            >
              {chair}
            </button>
          ))}
        </div>
        <div className="schedule-grid">
          <div className="time-col">
            {["8:00", "9:00", "10:00", "11:00", "12:00"].map((time) => <div className="time-slot-label" key={time}>{time}</div>)}
          </div>
          <div className="appt-col">
            {visibleAppointments.map((appointment) => {
              return (
                <button key={`${appointment.patientId}-${appointment.time}-${appointment.id}`} className={`appt-block ${appointmentTypes[appointment.type] ?? appointmentTypes.check}`} onClick={() => onOpenPatient(appointment.patientId, appointment.id)} style={{ height: appointment.height }} type="button">
                  <div className="appt-name">{appointment.patientName ?? "Patient"}</div>
                  <div className="appt-type">{appointment.procedure}</div>
                  <div className="appt-time">{appointment.time}</div>
                </button>
              );
            })}
            {!visibleAppointments.length ? <div className="schedule-empty">No appointments for this chair on {activeDateLabel}.</div> : null}
          </div>
        </div>
        <div className="legend">
          {legendItems.map((item) => (
            <div className="legend-item" key={item.label}>
              <div className="legend-dot" style={{ background: item.color }} />
              {item.label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function parseMoney(value) {
  return Number((value ?? "0").replace(/[^0-9.-]+/g, "")) || 0;
}

function isSameClinicDay(recordLabel, activeDateLabel) {
  if (!recordLabel || !activeDateLabel) return false;

  const recordDate = parseClinicDate(recordLabel);
  const activeDate = parseClinicDate(activeDateLabel);
  if (!recordDate || !activeDate) return false;

  return (
    recordDate.getFullYear() === activeDate.getFullYear() &&
    recordDate.getMonth() === activeDate.getMonth() &&
    recordDate.getDate() === activeDate.getDate()
  );
}

function parseClinicDate(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return null;

  const withYear = /\d{4}/.test(raw) ? raw : `${raw}, ${new Date().getFullYear()}`;
  const parsed = new Date(withYear);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function AlertsSection({ activeDateLabel, appointments, patients }) {
  const todayAppointments = appointments.filter((appointment) => appointment.dateLabel === activeDateLabel);
  const consentQueue = todayAppointments.filter((appointment) => appointment.status === "Needs Consent");
  const pendingLabPatients = patients.filter((patient) => (patient.labFiles ?? []).some((file) => file.tone === "pending"));
  const imagingQueue = todayAppointments.filter((appointment) => appointment.type === "xray");
  const balanceFollowUp = patients.filter((patient) => parseMoney(patient.billingSummary?.[0]?.value) > 0);
  const liveAlerts = [
    consentQueue.length
      ? {
          type: "warn",
          title: "Consent Queue Active",
          sub: `${consentQueue[0]?.patientName ?? "A patient"} needs clearance before treatment starts.`,
          badge: String(consentQueue.length),
        }
      : {
          type: "info",
          title: "Consent Status Clear",
          sub: "All scheduled treatment cases have required consent in place.",
        },
    pendingLabPatients.length
      ? {
          type: "warn",
          title: "Lab Cases Pending",
          sub: `${pendingLabPatients[0]?.name ?? "A patient"} has lab work still in progress.`,
          badge: String(pendingLabPatients.length),
        }
      : {
          type: "info",
          title: "Lab Queue Clear",
          sub: "No pending lab cases are blocking active treatment plans.",
        },
    imagingQueue.length
      ? {
          type: "info",
          title: "Imaging Review Queue",
          sub: `${imagingQueue.length} imaging visit${imagingQueue.length === 1 ? "" : "s"} booked for ${activeDateLabel}.`,
          badge: String(imagingQueue.length),
        }
      : {
          type: "info",
          title: "Imaging Queue Light",
          sub: `No imaging visits booked for ${activeDateLabel}.`,
        },
    balanceFollowUp.length
      ? {
          type: "danger",
          title: "Balance Follow-up",
          sub: `${balanceFollowUp[0]?.name ?? "A patient"} is carrying an unpaid balance that may need front desk follow-up.`,
          badge: String(balanceFollowUp.length),
        }
      : {
          type: "info",
          title: "Balances Cleared",
          sub: "No outstanding balances need attention right now.",
        },
  ];

  return (
    <div>
      <div className="section-hd">
        <div className="section-title">Alerts & Reminders</div>
        <span className="section-link">Live queue</span>
      </div>
      <div className="alerts-wrap">
        {liveAlerts.map((alert) => (
          <div className="alert-card" key={`${alert.title}-${alert.sub}`}>
            <div className={`alert-icon alert-${alert.type}`}><AlertIcon type={alert.type} /></div>
            <div className="alert-text">
              <div className="title">{alert.title}</div>
              <div className="sub">{alert.sub}</div>
            </div>
            {alert.badge ? <div className={`alert-badge badge-${alert.type}`}>{alert.badge}</div> : null}
          </div>
        ))}
      </div>
    </div>
  );
}

export function RightPanel({
  activeSession,
  currentUser,
  messageDraft,
  messages,
  onChangeMessageDraft,
  onCloseDetail,
  onEndSession,
  onOpenFullChart,
  onOpenPatientWorkspace,
  onSelectTooth,
  onSendMessage,
  onStartSession,
  patient,
  permissions,
  sessionEvents,
  selectedTooth,
  isBusy,
}) {
  const chartMap = buildRightPanelChartMap(patient);
  const pathologyRows = buildPathologyRows(chartMap);
  const activeFindingCount = pathologyRows.reduce((total, row) => total + row.count, 0);
  const defaultTooth = patient.chartDetails.defaultTooth;
  const activeTooth = selectedTooth
    ? { number: selectedTooth.number, status: chartMap[selectedTooth.number] ?? selectedTooth.status ?? "healthy" }
    : { number: defaultTooth, status: chartMap[defaultTooth] ?? "healthy" };
  const patientSessionLabel = patient.rightPanelId ?? `ID #${patient.patientId} | ${patient.chair} | ${patient.time}`;
  const isCurrentSession = activeSession?.patientKey === patient.key;
  const groups = [
    dentalChartRows.upper.slice(0, 8).map((tooth) => ({ ...tooth, s: chartMap[tooth.n] ?? tooth.s })),
    dentalChartRows.upper.slice(8).map((tooth) => ({ ...tooth, s: chartMap[tooth.n] ?? tooth.s })),
    dentalChartRows.lower.slice(0, 8).map((tooth) => ({ ...tooth, s: chartMap[tooth.n] ?? tooth.s })),
    dentalChartRows.lower.slice(8).map((tooth) => ({ ...tooth, s: chartMap[tooth.n] ?? tooth.s })),
  ];

  return (
    <div className="right-panel">
      <div className="rp-section">
        <div className="rp-title">Active Patient</div>
        <div className="patient-profile">
          <div className="patient-avatar" style={{ background: patient.color.bg, color: patient.color.text }}>{patient.initials}</div>
          <div>
            <div className="patient-name">{patient.name}</div>
            <div className="patient-id">{patientSessionLabel}</div>
          </div>
        </div>
        <div className="flag-row">{patient.reminders.map((item) => <span className={flagClass(item)} key={item}>{item}</span>)}</div>
        {isCurrentSession ? (
          <div style={{ fontSize: 11, color: "var(--text-3)", marginBottom: 8 }}>
            {activeSession?.sessionDate ? `${activeSession.sessionDate} | ` : ""}
            {activeSession?.clinicianName ?? getUserDisplayName(currentUser)}
          </div>
        ) : null}
        <div className="action-row action-row-top">
          <button className="btn btn-sm" onClick={onOpenPatientWorkspace} type="button">View Full Profile</button>
          {isCurrentSession && permissions?.canManageSessions ? (
            <button className="btn btn-sm btn-primary" onClick={onEndSession} type="button">End Session</button>
          ) : null}
          {!isCurrentSession && permissions?.canManageSessions ? (
            <button className="btn btn-sm btn-primary" onClick={onStartSession} type="button">Start Session</button>
          ) : null}
        </div>
        {isCurrentSession ? <div className="session-chip">Session in progress</div> : null}
        {isCurrentSession && sessionEvents?.length ? (
          <div className="session-mini-log">
            {sessionEvents.slice(0, 3).map((event, index) => (
              <div className="session-mini-item" key={event.id ?? `${event.label}-${event.time}-${index}`}>
                <span>{event.label}</span>
                <span>{event.time}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
      {permissions?.canViewChart ? (
        <div className="rp-section">
          <div className="rp-title">Dental Chart</div>
          <MiniChart groups={groups} onSelectTooth={onSelectTooth} />
          <div className={`tooth-detail ${selectedTooth ? "visible" : ""}`}>
            <div className="td-header">
              <span>{`Tooth #${activeTooth.number} - ${formatFindingLabel(activeTooth.status)}`}</span>
              <button aria-label="Close tooth detail" className="td-close" onClick={onCloseDetail} type="button">x</button>
            </div>
            <div className="chart-summary-card chart-summary-card-compact">
              <div className="chart-summary-head">
                <div className="chart-summary-text">{summarizeChartFindings(chartMap, "No teeth have been charted for this patient yet.")}</div>
                <div className="chart-summary-badge">
                  {activeFindingCount} finding{activeFindingCount === 1 ? "" : "s"}
                </div>
              </div>
              <div className="finding-list finding-list-tight">
                {pathologyRows.length ? (
                  pathologyRows.slice(0, 4).map((row) => (
                    <RightPanelFindingRow entry={row} key={row.label} />
                  ))
                ) : (
                  <div className="finding-empty">No active pathology charted.</div>
                )}
              </div>
            </div>
            <button className="btn btn-sm btn-primary" style={{ marginTop: 6 }} onClick={onOpenFullChart} type="button">Open Full Chart</button>
          </div>
          <div className="chart-legend chart-legend-tight">
            <div className="cl-item"><div className="cl-dot" style={{ background: "var(--amber)" }} />Caries</div>
            <div className="cl-item"><div className="cl-dot" style={{ background: "var(--red)" }} />Fractured Tooth</div>
            <div className="cl-item"><div className="cl-dot" style={{ background: "var(--amber-d)" }} />Tender to Percussion</div>
          </div>
        </div>
      ) : null}
      <div className="rp-section" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <div className="rp-title">{`Team Messages | ${getUserRoleLabel(currentUser)}`}</div>
        <div className="msg-list">
          {messages.map((message, index) => (
            <div
              className="msg-item"
              key={message.id ?? `${message.from}-${message.time}-${message.text}-${index}`}
              style={message.highlight ? { background: "var(--teal-l)" } : undefined}
            >
              <span className="msg-time">{message.time}</span>
              <div className="msg-from" style={message.highlight ? { color: "var(--teal-d)" } : undefined}>{message.from}</div>
              <div className="msg-text">{message.text}</div>
            </div>
          ))}
        </div>
        <div className="msg-input-row">
          <label className="sr-only" htmlFor="team-message-input">
            Message the team
          </label>
          <input className="msg-input" id="team-message-input" placeholder="Message team..." value={messageDraft} onChange={(event) => onChangeMessageDraft(event.target.value)} onKeyDown={(event) => {
            if (event.key === "Enter" && !isBusy) onSendMessage();
          }} />
          <button className="msg-send" disabled={isBusy} onClick={onSendMessage} type="button">{isBusy ? "Sending..." : "Send"}</button>
        </div>
      </div>
    </div>
  );
}

function buildRightPanelChartMap(patient) {
  return {
    ...(patient.chartDetails?.teeth ?? {}),
  };
}

function RightPanelFindingRow({ entry }) {
  return (
    <div className="finding-row">
      <div className="finding-row-main">
        <div className="finding-row-label">{entry.label}</div>
        <div className="finding-row-meta">
          {entry.count} tooth{entry.count === 1 ? "" : "teeth"} affected
        </div>
      </div>
      <div className="finding-chip-group">
        {entry.teeth.slice(0, 3).map((tooth) => (
          <span className="finding-chip" key={`${entry.label}-${tooth}`}>{tooth}</span>
        ))}
        {entry.teeth.length > 3 ? <span className="finding-chip finding-chip-muted">{`+${entry.teeth.length - 3}`}</span> : null}
      </div>
    </div>
  );
}

function getUserDisplayName(user) {
  if (!user?.name) return "Team Member";

  if (user.role === "DENTIST" && !/^dr\.?\s/i.test(user.name)) {
    return `Dr. ${user.name}`;
  }

  if (user.role === "RECEPTIONIST") {
    return `Reception | ${user.name}`;
  }

  return user.name;
}

function getUserRoleLabel(user) {
  if (user?.role === "DENTIST") return "Dentist";
  if (user?.role === "RECEPTIONIST") return "Reception";
  if (user?.role === "ADMIN") return "Admin";
  return "Unknown Role";
}

function getUserAvatarLabel(user) {
  if (user?.role === "DENTIST") return "DR";
  if (user?.role === "RECEPTIONIST") return "FD";
  if (user?.role === "ADMIN") return "AD";
  return "US";
}
