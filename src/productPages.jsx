import { useEffect, useMemo, useRef, useState } from "react";

export function PatientsPage({
  canEditPatients,
  canDeletePatients,
  canManageSessions,
  isBusy,
  onDeletePatient,
  onEditPatient,
  onOpenPatientImages,
  onSearchChange,
  onSelectPatient,
  onStartSession,
  patientSearch,
  patients,
  selectedPatient,
  selectedPatientKey,
}) {
  const [expandedRecordId, setExpandedRecordId] = useState(null);
  const filtered = useMemo(() => {
    const query = patientSearch.trim().toLowerCase();
    if (!query) return patients;
    return patients.filter((patient) =>
      [patient.name, patient.patientId, patient.phone, patient.email].join(" ").toLowerCase().includes(query),
    );
  }, [patientSearch, patients]);

  useEffect(() => {
    setExpandedRecordId(selectedPatient?.clinicalRecords?.[0]?.id ?? null);
  }, [selectedPatient?.id, selectedPatient?.clinicalRecords]);

  return (
    <div className="product-page">
      <div className="page-hero">
        <div>
          <div className="page-kicker">Patients</div>
          <h2 className="page-heading">People and care context</h2>
          <p className="page-copy">Review active patients, jump into a profile, and update records from one place.</p>
        </div>
        <input
          className="product-search"
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search directory..."
          value={patientSearch}
        />
      </div>
      <div className="product-grid two-up">
        <section className="panel-card">
          <div className="panel-head">
            <div>
              <h3>Patient Directory</h3>
              <p>{filtered.length} records</p>
            </div>
          </div>
          <div className="entity-list">
            {filtered.map((patient) => (
              <button
                key={patient.id}
                className={`entity-row ${selectedPatientKey === patient.key ? "selected" : ""}`}
                onClick={() => onSelectPatient(patient.key)}
                type="button"
              >
                <div
                  className="entity-avatar"
                  style={{ background: patient.color?.bg ?? "var(--teal-l)", color: patient.color?.text ?? "var(--teal-d)" }}
                >
                  {patient.initials}
                </div>
                <div className="entity-main">
                  <div className="entity-title">{patient.name}</div>
                  <div className="entity-meta">
                    ID #{patient.patientId} | {patient.phone} | {patient.chair}
                  </div>
                </div>
                <span className={`status-pill ${patient.status === "Attention" ? "warn" : "ok"}`}>
                  {patient.status}
                </span>
              </button>
            ))}
            {!filtered.length ? <div className="empty-state">No patient records match this search.</div> : null}
          </div>
        </section>
        <section className="panel-card">
          <div className="panel-head">
            <div>
              <h3>{selectedPatient ? selectedPatient.name : "Quick Actions"}</h3>
              <p>
                {selectedPatient
                  ? `Review past visit records and open a fresh record for today's care.`
                  : "Fast updates for front desk and clinical team"}
              </p>
            </div>
          </div>
          {selectedPatient ? (
            <>
              <div className="stack-list">
                {(selectedPatient.clinicalRecords ?? []).length ? (
                  selectedPatient.clinicalRecords.map((record) => (
                    <div
                      className="mini-card"
                      key={record.id}
                      style={{ alignItems: "flex-start", textAlign: "left", cursor: "pointer" }}
                    >
                      <button
                        onClick={() => setExpandedRecordId((current) => (current === record.id ? null : record.id))}
                        style={{
                          all: "unset",
                          cursor: "pointer",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "flex-start",
                          gap: 4,
                          width: "100%",
                        }}
                        type="button"
                      >
                        <strong>{record.date || record.dateLabel}</strong>
                        <span>{record.clinicianName || "Unassigned Doctor"}</span>
                        <span>
                          {record.notes?.length ?? 0} note{(record.notes?.length ?? 0) === 1 ? "" : "s"} |{" "}
                          {record.events?.length ?? 0} event{(record.events?.length ?? 0) === 1 ? "" : "s"} |{" "}
                          {record.payments?.length ?? 0} payment{(record.payments?.length ?? 0) === 1 ? "" : "s"} |{" "}
                          {record.images?.length ?? 0} image{(record.images?.length ?? 0) === 1 ? "" : "s"}
                        </span>
                      </button>
                      {expandedRecordId === record.id ? (
                        <>
                          <span>{record.startedAt ? `Started: ${record.startedAt}` : "Start time not captured"}</span>
                          <span>{record.endedAt ? `Ended: ${record.endedAt}` : "Visit still open or end time not captured"}</span>
                          <span>
                            Charted teeth: {Object.keys(record.chartDetails?.teeth ?? {}).length
                              ? Object.keys(record.chartDetails.teeth).map((tooth) => `#${tooth}`).join(", ")
                              : "None"}
                          </span>
                          {(record.events ?? []).length ? <strong>Events</strong> : null}
                          {(record.events ?? []).map((event) => (
                            <span key={`${record.id}-${event.id ?? `${event.label}-${event.time}`}`}>{event.time} | {event.label}</span>
                          ))}
                          {(record.notes ?? []).length ? <strong>Notes</strong> : null}
                          {(record.notes ?? []).map((note) => (
                            <span key={note.id}>{note.date} | {note.body}</span>
                          ))}
                          {(record.payments ?? []).length ? <strong>Payments</strong> : null}
                          {(record.payments ?? []).map((payment) => (
                            <span key={payment.id}>{payment.date} | {payment.amount} | {payment.description}</span>
                          ))}
                          {(record.images ?? []).length ? <strong>Images</strong> : null}
                          {(record.images ?? []).map((image) => (
                            <div
                              key={image.id}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 10,
                                padding: "8px 0",
                              }}
                            >
                              {image.previewImageUrl ? (
                                <img
                                  src={image.previewImageUrl}
                                  alt={image.title}
                                  style={{
                                    width: 64,
                                    height: 64,
                                    objectFit: "cover",
                                    borderRadius: 8,
                                    border: "1px solid var(--border)",
                                    background: "var(--gray-50)",
                                  }}
                                />
                              ) : null}
                              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                                <span>{image.studyDate || image.createdAt} | {image.title} | {image.modality || "XRAY"}</span>
                                {image.previewImageUrl ? (
                                  <button
                                    className="btn btn-sm"
                                    onClick={() => onOpenPatientImages?.(selectedPatient?.key)}
                                    style={{ width: "fit-content" }}
                                    type="button"
                                  >
                                    Open X-ray
                                  </button>
                                ) : null}
                              </div>
                            </div>
                          ))}
                        </>
                      ) : null}
                    </div>
                  ))
                ) : (
                  <div className="empty-state">No previous clinical records saved for this patient yet.</div>
                )}
              </div>
              <div className="action-row" style={{ marginTop: 12 }}>
                {canManageSessions ? (
                  <button className="btn btn-primary" onClick={onStartSession} type="button">
                    Start New Visit Record
                  </button>
                ) : null}
                {canEditPatients ? (
                  <button className="btn" onClick={onEditPatient} type="button">
                    Edit Selected Patient
                  </button>
                ) : null}
                {canDeletePatients ? (
                  <button className="btn" disabled={isBusy} onClick={onDeletePatient} style={{ color: "var(--red)" }} type="button">
                    Delete Patient
                  </button>
                ) : null}
              </div>
            </>
          ) : (
            <div className="empty-state">Select a patient to inspect previous clinical records.</div>
          )}
        </section>
      </div>
    </div>
  );
}

export function CalendarPage({
  appointments,
  canManageAppointments,
  onCancelAppointment,
  onCreateAppointment,
  onEditAppointment,
  onSelectPatient,
  patientsById,
}) {
  const visibleAppointments = appointments.filter((appointment) => appointment.status !== "Checked In");

  return (
    <div className="product-page">
      <div className="page-hero">
        <div>
          <div className="page-kicker">Schedule</div>
          <h2 className="page-heading">Appointments and chair flow</h2>
          <p className="page-copy">
            Manage who is coming in, where they are seated, and what the team needs to prepare.
          </p>
        </div>
        {canManageAppointments ? (
          <button className="btn btn-primary" onClick={onCreateAppointment} type="button">
            New Appointment
          </button>
        ) : null}
      </div>
      <section className="panel-card">
        <div className="panel-head">
          <div>
            <h3>Upcoming Schedule</h3>
            <p>{visibleAppointments.length} scheduled visits</p>
          </div>
        </div>
        <div className="entity-list">
          {visibleAppointments.length ? (
            visibleAppointments.map((appointment) => {
              const patient = patientsById[appointment.patientId];
                return (
                  <div className="entity-row static" key={appointment.id}>
                    <div className="entity-main">
                      <div className="entity-title">{appointment.procedure}</div>
                      <div className="entity-meta">
                      {patient?.name ?? appointment.patientName ?? "Unknown Patient"} | {appointment.dateLabel} |{" "}
                      {appointment.time}
                    </div>
                  </div>
                    <div className="entity-side">
                      <span className="status-pill neutral">{appointment.chair}</span>
                      <span className={`status-pill ${appointment.status === "Needs Consent" ? "warn" : "ok"}`}>
                        {appointment.status}
                      </span>
                    </div>
                    <div className="action-row">
                      <button
                        className="btn btn-sm"
                        onClick={() => patient?.key && onSelectPatient(patient.key, appointment.id)}
                        type="button"
                      >
                        Open Patient
                      </button>
                      {canManageAppointments ? (
                        <button className="btn btn-sm" onClick={() => onEditAppointment(appointment)} type="button">
                          Edit
                        </button>
                      ) : null}
                      {canManageAppointments ? (
                        <button className="btn btn-sm" onClick={() => onCancelAppointment(appointment)} type="button">
                          Cancel
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })
          ) : (
            <div className="empty-state">No appointments scheduled yet.</div>
          )}
        </div>
      </section>
    </div>
  );
}

export function ImagesPage({ patient }) {
  const imageItems = [
    ...((patient?.imagingStudies ?? []).filter((study) => Boolean(study.previewImageUrl)).map((study) => ({
      id: `study-${study.id}`,
      title: study.title,
      sub: study.studyDate || "Saved in imaging archive",
      url: study.previewImageUrl,
      sourceLabel: "Imaging Archive",
    }))),
    ...((patient?.labFiles ?? []).filter((file) => Boolean(file.url)).map((file, index) => ({
      id: `lab-${file.id ?? index}`,
      title: file.title,
      sub: file.sub ?? "Saved in lab files",
      url: file.url,
      sourceLabel: "Lab Files",
      tone: file.tone,
    }))),
  ];
  const [selectedImageId, setSelectedImageId] = useState(imageItems[0]?.id ?? null);
  const activeImage = imageItems.find((item) => item.id === selectedImageId) ?? imageItems[0] ?? null;

  useEffect(() => {
    setSelectedImageId(imageItems[0]?.id ?? null);
  }, [patient?.id]);

  if (!patient) {
    return (
      <div className="product-page">
        <section className="panel-card">
          <div className="panel-head">
            <div>
              <h3>No Patient Selected</h3>
              <p>Select a patient to review images, lab files, and reports.</p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="product-page">
      <div className="page-hero">
        <div>
          <div className="page-kicker">Files</div>
          <h2 className="page-heading">Images, labs, and documents</h2>
          <p className="page-copy">Centralize imaging and lab outputs for the currently selected patient.</p>
        </div>
      </div>
      <section className="panel-card">
        <div className="panel-head">
          <div>
            <h3>{patient.name}</h3>
            <p>{(patient.imagingStudies?.length ?? 0) + patient.labFiles.length} attached items</p>
          </div>
        </div>
        {imageItems.length ? (
          <div className="split-grid">
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>Image Viewer</div>
              <div className="xray-viewer">
                <div className="xray-canvas">
                  <div className="xray-label">{activeImage?.title ?? "Selected Image"}</div>
                  <div className="xray-date">{activeImage ? `${activeImage.sourceLabel} | ${activeImage.sub}` : ""}</div>
                  <div className="xray-image-wrap">
                    {activeImage ? <img className="xray-image" src={activeImage.url} alt={activeImage.title} /> : null}
                  </div>
                </div>
                <div className="xray-thumb-row">
                  {imageItems.map((item, index) => (
                    <button
                      aria-label={`Open image ${index + 1}`}
                      className={`xray-thumb ${item.id === activeImage?.id ? "active" : ""}`}
                      key={item.id}
                      onClick={() => setSelectedImageId(item.id)}
                      type="button"
                    >
                      <img className="xray-thumb-image" src={item.url} alt={item.title} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>Images, Labs & Documents</div>
              <div className="stack-list">
                {imageItems.map((item) => (
                  <button
                    className="mini-card"
                    key={item.id}
                    onClick={() => setSelectedImageId(item.id)}
                    style={{
                      alignItems: "flex-start",
                      border: item.id === activeImage?.id ? "1px solid var(--teal)" : "1px solid var(--border)",
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                    type="button"
                  >
                    <img
                      src={item.url}
                      alt={item.title}
                      style={{ width: "100%", maxHeight: 180, objectFit: "cover", borderRadius: 10, marginBottom: 8 }}
                    />
                    <strong>{item.title}</strong>
                    <span>{item.sub}</span>
                    <span style={{ fontSize: 11, color: "var(--text-3)" }}>{item.sourceLabel}</span>
                  </button>
                ))}
                {(patient.labFiles ?? []).filter((file) => !file.url).map((file, index) => (
                  <div className="mini-card" key={`document-${file.id ?? index}`}>
                    <strong>{file.title}</strong>
                    <span>{file.sub ?? "Saved in lab files"}</span>
                    <span style={{ fontSize: 11, color: "var(--text-3)" }}>Document only | No image preview available</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="empty-state">No images uploaded yet. Add an X-ray or lab image to preview it here.</div>
        )}
        {!imageItems.length && (patient.labFiles ?? []).length ? (
          <div className="stack-list" style={{ marginTop: 12 }}>
            {patient.labFiles.map((file, index) => (
              <div className="mini-card" key={`lab-only-${file.id ?? index}`}>
                <strong>{file.title}</strong>
                <span>{file.sub ?? "Saved in lab files"}</span>
              </div>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}

export function BillingPage({ patients }) {
  const patientsWithOutstanding = patients.filter((patient) => parseMoney(patient.billingSummary?.[0]?.value) > 0);
  const totals = patients.reduce(
    (acc, patient) => {
      acc.outstanding += parseMoney(patient.billingSummary?.[0]?.value);
      acc.paid += parseMoney(patient.billingSummary?.[1]?.value);
      acc.insurance += parseMoney(patient.billingSummary?.[2]?.value);
      return acc;
    },
    { outstanding: 0, paid: 0, insurance: 0 },
  );

  return (
    <div className="product-page">
      <div className="page-hero">
        <div>
          <div className="page-kicker">Billing</div>
          <h2 className="page-heading">Revenue and outstanding balances</h2>
          <p className="page-copy">
            Track what has been paid, what is outstanding, and what insurance is expected to cover.
          </p>
        </div>
      </div>
      <div className="product-grid three-up">
        <section className="panel-card stat">
          <h3>N{totals.outstanding.toLocaleString()}</h3>
          <p>Outstanding across active patients</p>
        </section>
        <section className="panel-card stat">
          <h3>N{totals.paid.toLocaleString()}</h3>
          <p>Paid year to date</p>
        </section>
        <section className="panel-card stat">
          <h3>N{totals.insurance.toLocaleString()}</h3>
          <p>Insurance expected</p>
        </section>
      </div>
      <section className="panel-card">
        <div className="panel-head">
          <div>
            <h3>Patient Billing Snapshot</h3>
            <p>Only patients with active outstanding balances</p>
          </div>
        </div>
        <div className="entity-list">
          {patientsWithOutstanding.map((patient) => (
            <div className="entity-row static" key={patient.id}>
              <div className="entity-main">
                <div className="entity-title">{patient.name}</div>
                <div className="entity-meta">Outstanding: {patient.billingSummary?.[0]?.value ?? "N0"}</div>
              </div>
            </div>
          ))}
          {!patientsWithOutstanding.length ? <div className="empty-state">No patients currently have outstanding balances.</div> : null}
        </div>
      </section>
    </div>
  );
}

export function MessagesPage({ draft, isBusy, messages, onChangeDraft, onSend }) {
  return (
    <div className="product-page">
      <div className="page-hero">
        <div>
          <div className="page-kicker">Messages</div>
          <h2 className="page-heading">Team communication hub</h2>
          <p className="page-copy">Keep the front desk, nurses, and clinicians aligned during the day.</p>
        </div>
      </div>
      <section className="panel-card">
        <div className="panel-head">
          <div>
            <h3>Conversation Feed</h3>
            <p>{messages.length} team updates</p>
          </div>
        </div>
        <div className="stack-list">
          {messages.map((message, index) => (
            <div
              className={`mini-card ${message.highlight ? "accent" : ""}`}
              key={message.id ?? `${message.from}-${message.time}-${message.text}-${index}`}
            >
              <strong>{`${message.from} | ${message.time}`}</strong>
              <span>{message.text}</span>
            </div>
          ))}
        </div>
        <div className="inline-form">
          <label className="sr-only" htmlFor="workspace-message-input">
            Share an update with the team
          </label>
          <input
            className="msg-input"
            id="workspace-message-input"
            onChange={(event) => onChangeDraft(event.target.value)}
            placeholder="Share an update with the team..."
            value={draft}
          />
          <button className="btn btn-primary" disabled={isBusy} onClick={onSend} type="button">
            {isBusy ? "Sending..." : "Send Update"}
          </button>
        </div>
      </section>
    </div>
  );
}

export function PatientFormModal({ errors = {}, form, isBusy, mode, onChange, onClose, onDelete, onSubmit }) {
  return (
    <ModalShell onClose={onClose}>
      <div aria-busy={isBusy} aria-labelledby="patient-modal-title" aria-modal="true" className="modal-card" role="dialog">
        <div className="panel-head">
          <div>
            <h3 id="patient-modal-title">{mode === "edit" ? "Edit Patient" : "Create Patient"}</h3>
            <p>Capture the details the team needs to deliver care.</p>
          </div>
          <button aria-label="Close patient form" className="td-close" onClick={onClose} type="button">
            x
          </button>
        </div>
        <div className="form-grid">
          <label className={errors.name ? "field-with-error" : ""}>
            Full Name
            <input required value={form.name} onChange={(event) => onChange("name", event.target.value)} />
            {errors.name ? <span className="field-error">{errors.name}</span> : null}
          </label>
          <label>
            Gender
            <input value={form.gender} onChange={(event) => onChange("gender", event.target.value)} />
          </label>
          <label>
            Age
            <input value={form.age} onChange={(event) => onChange("age", event.target.value)} />
          </label>
          <label className={errors.patientId ? "field-with-error" : ""}>
            Patient ID
            <input required value={form.patientId} onChange={(event) => onChange("patientId", event.target.value)} />
            {errors.patientId ? <span className="field-error">{errors.patientId}</span> : null}
          </label>
          <label>
            Chair
            <input value={form.chair} onChange={(event) => onChange("chair", event.target.value)} />
          </label>
          <label>
            Time
            <input value={form.time} onChange={(event) => onChange("time", event.target.value)} />
          </label>
          <label className={errors.phone ? "field-with-error" : ""}>
            Phone
            <input required value={form.phone} onChange={(event) => onChange("phone", event.target.value)} />
            {errors.phone ? <span className="field-error">{errors.phone}</span> : null}
          </label>
          <label className={errors.email ? "field-with-error" : ""}>
            Email
            <input
              required
              type="email"
              value={form.email}
              onChange={(event) => onChange("email", event.target.value)}
            />
            {errors.email ? <span className="field-error">{errors.email}</span> : null}
          </label>
          <label className="full">
            Location
            <input value={form.location} onChange={(event) => onChange("location", event.target.value)} />
          </label>
          <label className="full">
            Flags
            <input
              value={form.flags}
              onChange={(event) => onChange("flags", event.target.value)}
              placeholder="Comma-separated"
            />
          </label>
          <label className="full">
            Reminders
            <input
              value={form.reminders}
              onChange={(event) => onChange("reminders", event.target.value)}
              placeholder="Comma-separated"
            />
          </label>
        </div>
        <div className="modal-actions">
          {mode === "edit" && onDelete ? (
            <button className="btn" disabled={isBusy} onClick={onDelete} style={{ color: "var(--red)", marginRight: "auto" }} type="button">
              Delete Patient
            </button>
          ) : null}
          <button className="btn" onClick={onClose} type="button">
            Cancel
          </button>
          <button className="btn btn-primary" disabled={isBusy} onClick={onSubmit} type="button">
            {mode === "edit" ? "Save Changes" : "Create Patient"}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export function AppointmentFormModal({
  errors = {},
  form,
  isBusy,
  mode = "create",
  onChange,
  onClose,
  onSubmit,
  patients,
}) {
  const hasPatients = patients.length > 0;
  const isNewPatient = mode === "create" && form.patientMode === "new";

  return (
    <ModalShell onClose={onClose}>
      <div aria-busy={isBusy} aria-labelledby="appointment-modal-title" aria-modal="true" className="modal-card" role="dialog">
        <div className="panel-head">
          <div>
            <h3 id="appointment-modal-title">{mode === "edit" ? "Edit Appointment" : "Schedule Appointment"}</h3>
            <p>{mode === "edit" ? "Update the visit details and chair assignment." : "Book the patient, chair, and visit details."}</p>
          </div>
          <button aria-label="Close appointment form" className="td-close" onClick={onClose} type="button">
            x
          </button>
        </div>
        <div className="form-grid">
          {mode === "create" ? (
            <label className="full">
              Patient Type
              <select value={form.patientMode} onChange={(event) => onChange("patientMode", event.target.value)}>
                <option value="existing">Existing patient</option>
                <option value="new">New patient</option>
              </select>
            </label>
          ) : null}
          {isNewPatient ? (
            <>
              <label className={`full ${errors.newPatientName ? "field-with-error" : ""}`}>
                New Patient Name
                <input value={form.newPatientName} onChange={(event) => onChange("newPatientName", event.target.value)} />
                {errors.newPatientName ? <span className="field-error">{errors.newPatientName}</span> : null}
              </label>
              <label className={errors.newPatientId ? "field-with-error" : ""}>
                New Patient ID
                <input value={form.newPatientId} onChange={(event) => onChange("newPatientId", event.target.value)} />
                {errors.newPatientId ? <span className="field-error">{errors.newPatientId}</span> : null}
              </label>
              <label className={errors.newPatientPhone ? "field-with-error" : ""}>
                Phone
                <input value={form.newPatientPhone} onChange={(event) => onChange("newPatientPhone", event.target.value)} />
                {errors.newPatientPhone ? <span className="field-error">{errors.newPatientPhone}</span> : null}
              </label>
              <label className="full">
                Email
                <input value={form.newPatientEmail} onChange={(event) => onChange("newPatientEmail", event.target.value)} placeholder="Optional" />
              </label>
            </>
          ) : (
            <label className={`full ${errors.patientId ? "field-with-error" : ""}`}>
              Patient
              <select disabled={!hasPatients} value={form.patientId} onChange={(event) => onChange("patientId", event.target.value)}>
                {hasPatients ? (
                  patients.map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {patient.name}
                    </option>
                  ))
                ) : (
                  <option value="">No patients available</option>
                )}
              </select>
              {errors.patientId ? <span className="field-error">{errors.patientId}</span> : null}
            </label>
          )}
          <label className={errors.dateLabel ? "field-with-error" : ""}>
            Date Label
            <input
              value={form.dateLabel}
              onChange={(event) => onChange("dateLabel", event.target.value)}
              placeholder="Apr 2"
            />
            {errors.dateLabel ? <span className="field-error">{errors.dateLabel}</span> : null}
          </label>
          <label className={errors.time ? "field-with-error" : ""}>
            Time
            <input value={form.time} onChange={(event) => onChange("time", event.target.value)} placeholder="2:00 - 2:45" />
            {errors.time ? <span className="field-error">{errors.time}</span> : null}
          </label>
          <label>
            Chair
            <select value={form.chair} onChange={(event) => onChange("chair", event.target.value)}>
              {["Chair 1", "Chair 2", "Chair 3"].map((chair) => (
                <option key={chair} value={chair}>
                  {chair}
                </option>
              ))}
            </select>
          </label>
          <label>
            Type
            <select value={form.type} onChange={(event) => onChange("type", event.target.value)}>
              {["check", "crown", "xray", "surgery"].map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>
          <label className={`full ${errors.procedure ? "field-with-error" : ""}`}>
            Procedure
            <input value={form.procedure} onChange={(event) => onChange("procedure", event.target.value)} />
            {errors.procedure ? <span className="field-error">{errors.procedure}</span> : null}
          </label>
          <label className="full">
            Status
            <select value={form.status} onChange={(event) => onChange("status", event.target.value)}>
              {["Confirmed", "Needs Consent", "Pending", "Checked In"].map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="modal-actions">
          <button className="btn" onClick={onClose} type="button">
            Cancel
          </button>
          <button className="btn btn-primary" disabled={isBusy || (!hasPatients && !isNewPatient)} onClick={onSubmit} type="button">
            {mode === "edit" ? "Save Changes" : "Create Appointment"}
          </button>
        </div>
        {!hasPatients && !isNewPatient ? <div className="empty-state" style={{ marginTop: 12 }}>Switch to new patient to schedule the first visit.</div> : null}
      </div>
    </ModalShell>
  );
}

export function ModalShell({ children, onClose }) {
  const backdropRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const activeElement = document.activeElement;
    const root = backdropRef.current;
    const focusable = getFocusable(root);
    focusable[0]?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current?.();
        return;
      }

      if (event.key !== "Tab") return;

      const nodes = getFocusable(root);
      if (!nodes.length) return;

      const first = nodes[0];
      const last = nodes[nodes.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (activeElement instanceof HTMLElement) {
        activeElement.focus();
      }
    };
  }, []);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === backdropRef.current) onCloseRef.current?.();
      }}
      ref={backdropRef}
    >
      {children}
    </div>
  );
}

function getFocusable(root) {
  if (!root) return [];
  return [...root.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(
    (element) => !element.hasAttribute("disabled") && !element.getAttribute("aria-hidden"),
  );
}

function parseMoney(value) {
  return Number((value ?? "0").replace(/[^0-9.-]+/g, "")) || 0;
}
