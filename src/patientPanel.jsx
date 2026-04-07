import { useEffect, useRef, useState } from "react";
import { chartJawLabelStyle, chartPathologyOptions, dentalChartRows, subsectionLabelStyle, tabs } from "./dashboardData";
import { InfoCard, StatusBadge, ToothButton, buildPathologyRows, capitalize, flagClass, formatFindingLabel, summarizeChartFindings, tabLabel } from "./dashboardHelpers";

export function PatientPanel({
  activeTab,
  detailTooth,
  noteDraft,
  onAddPlanItem,
  onChangeTab,
  onCloseDetail,
  onDeleteNote,
  onEditNote,
  onNextPatient,
  onNoteDraftChange,
  onPrintStatement,
  onPrevPatient,
  onQuickAction,
  onRecordPayment,
  onRequestAddChartNote,
  onSaveNote,
  onSelectTooth,
  onSendInvoice,
  onUpdateBillingStatus,
  onUpdateChartFinding,
  onUpdateLabStatus,
  onUpdatePlanItem,
  onUploadLabFile,
  onVoiceDictation,
  patient,
  permissions,
}) {
  const visibleTabs = tabs.filter((tab) => {
    if (tab === "chart") return permissions?.canViewChart;
    if (tab === "images") return permissions?.canViewImages;
    if (tab === "plan") return permissions?.canViewPlan;
    if (tab === "billing") return permissions?.canViewBilling;
    if (tab === "notes") return permissions?.canViewNotes;
    return true;
  });

  return (
    <div>
      <div className="section-hd">
        <div className="section-title">{`Patient: ${patient.name} | #${patient.patientId}`}</div>
        <div className="action-row">
          <button className="btn btn-sm" onClick={onPrevPatient} type="button">Prev Patient</button>
          <button className="btn btn-sm" onClick={onNextPatient} type="button">Next Patient</button>
        </div>
      </div>
      <div className="surface-frame">
        <div className="tabs">
          {visibleTabs.map((tab) => (
            <button key={tab} className={`tab ${activeTab === tab ? "active" : ""}`} onClick={() => onChangeTab(tab)} type="button">
              {tabLabel(tab)}
            </button>
          ))}
        </div>
        <div className={`tab-content ${activeTab === "overview" ? "active" : ""}`}><OverviewTab onQuickAction={onQuickAction} patient={patient} /></div>
        <div className={`tab-content ${activeTab === "chart" ? "active" : ""}`}><ChartTab canManageNotes={permissions?.canManageNotes} detailTooth={detailTooth} onCloseDetail={onCloseDetail} onRequestAddChartNote={onRequestAddChartNote} onSelectTooth={onSelectTooth} onUpdateChartFinding={onUpdateChartFinding} patient={patient} /></div>
        <div className={`tab-content ${activeTab === "images" ? "active" : ""}`}><ImagesTab canManageNotes={permissions?.canManageNotes} onUpdateLabStatus={onUpdateLabStatus} onUploadLabFile={onUploadLabFile} patient={patient} /></div>
        <div className={`tab-content ${activeTab === "plan" ? "active" : ""}`}><PlanTab canManageNotes={permissions?.canManageNotes} onAddPlanItem={onAddPlanItem} onUpdatePlanItem={onUpdatePlanItem} patient={patient} /></div>
        <div className={`tab-content ${activeTab === "billing" ? "active" : ""}`}><BillingTab canManageBilling={permissions?.canManageBilling} onPrintStatement={onPrintStatement} onRecordPayment={onRecordPayment} onSendInvoice={onSendInvoice} onUpdateBillingStatus={onUpdateBillingStatus} patient={patient} /></div>
        <div className={`tab-content ${activeTab === "notes" ? "active" : ""}`}><NotesTab canManageNotes={permissions?.canManageNotes} noteDraft={noteDraft} onDeleteNote={onDeleteNote} onEditNote={onEditNote} onNoteDraftChange={onNoteDraftChange} onSaveNote={onSaveNote} onVoiceDictation={onVoiceDictation} patient={patient} /></div>
      </div>
    </div>
  );
}

function OverviewTab({ onQuickAction, patient }) {
  const actionTabs = {
    Schedule: "calendar",
    "X-Rays": "images",
    Invoice: "billing",
    Message: "messages",
  };
  const recentClinicalRecords = patient.clinicalRecords ?? [];
  const pathologyRows = buildPathologyRows(patient.chartDetails?.teeth ?? {});
  const activeFindingCount = pathologyRows.reduce((total, row) => total + row.count, 0);

  return (
    <div className="overview-grid">
      <InfoCard title="Patient Info">
        <div className="patient-summary-row">
          <div className="patient-summary-avatar" style={{ background: patient.color.bg, color: patient.color.text }}>{patient.initials}</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{patient.name}</div>
            <div style={{ fontSize: 11, color: "var(--text-3)" }}>
              {patient.gender} | {patient.age} yrs | ID #{patient.patientId}
            </div>
          </div>
        </div>
        <div style={{ fontSize: 11, color: "var(--text-2)", lineHeight: 1.8 }}>
          <div>Phone: {patient.phone}</div>
          <div>Email: {patient.email}</div>
          <div>Location: {patient.location}</div>
        </div>
        <div className="flag-row flag-row-spaced">{patient.flags.map((flag) => <span className={flagClass(flag)} key={flag}>{flag}</span>)}</div>
      </InfoCard>
      <InfoCard title="Recent Visits">
        <div className="timeline">
          {recentClinicalRecords.length
            ? recentClinicalRecords.map((record) => (
              <div className="tl-item" key={record.id}>
                <div className="tl-dot" style={{ background: record.isActive ? "var(--teal)" : "var(--blue)" }} />
                <div className="tl-content">
                  <div className="tl-title">{record.clinicianName || "Unassigned Doctor"}</div>
                  <div className="tl-date">{record.date || record.dateLabel}</div>
                  <div className="tl-note">
                    {record.notes?.length ?? 0} note{(record.notes?.length ?? 0) === 1 ? "" : "s"} |{" "}
                    {record.events?.length ?? 0} event{(record.events?.length ?? 0) === 1 ? "" : "s"}
                  </div>
                  {record.notes?.[0]?.body ? <div className="tl-note">{record.notes[0].body}</div> : null}
                </div>
              </div>
            ))
            : patient.visits.map((visit) => (
              <div className="tl-item" key={`${visit.title}-${visit.date}`}>
                <div className="tl-dot" style={{ background: visit.color }} />
                <div className="tl-content">
                  <div className="tl-title">{visit.title}</div>
                  <div className="tl-date">{visit.date}</div>
                  {visit.note ? <div className="tl-note">{visit.note}</div> : null}
                </div>
              </div>
            ))}
        </div>
      </InfoCard>
      <InfoCard title="Quick Actions">
        <div className="quick-actions">
          {["Schedule", "X-Rays", "Invoice", "Message"].map((action) => (
            <button className="qa-btn" key={action} onClick={() => onQuickAction(actionTabs[action])} type="button"><QuickActionIcon label={action} />{action}</button>
          ))}
        </div>
      </InfoCard>
      <InfoCard title="Chart Summary">
        <div className="chart-summary-card">
          <div className="chart-summary-head">
            <div>
              <div className="chart-summary-kicker">Clinical Snapshot</div>
              <div className="chart-summary-text">
                {summarizeChartFindings(patient.chartDetails?.teeth ?? {}, "No teeth have been charted for this patient yet.")}
              </div>
            </div>
            <div className="chart-summary-badge">{activeFindingCount} tooth{activeFindingCount === 1 ? "" : "teeth"}</div>
          </div>
          <div className="finding-list">
            {pathologyRows.length
              ? pathologyRows.map((row) => <div className="finding-empty" key={row.status}>{`${row.label}: ${row.teeth.join(", ")}`}</div>)
              : <div className="finding-empty">Nothing recorded yet.</div>}
          </div>
        </div>
      </InfoCard>
    </div>
  );
}

function ChartTab({ canManageNotes, detailTooth, onCloseDetail, onRequestAddChartNote, onSelectTooth, onUpdateChartFinding, patient }) {
  const chartMap = buildChartMap(patient);
  const defaultTooth = patient.chartDetails?.defaultTooth ?? null;
  const activeTooth = detailTooth
    ? { number: detailTooth.number, status: chartMap[detailTooth.number] ?? detailTooth.status ?? "healthy" }
    : (defaultTooth ? { number: defaultTooth, status: chartMap[defaultTooth] ?? "healthy" } : null);
  const [selectedPathology, setSelectedPathology] = useState("caries");
  const visibleEntries = activeTooth
    ? (patient.chartDetails?.entries ?? []).filter((entry) => !entry.tooth || entry.tooth === activeTooth.number)
    : [];
  const pathologyRows = buildPathologyRows(chartMap);

  useEffect(() => {
    if (activeTooth?.status) setSelectedPathology(activeTooth.status);
  }, [activeTooth?.number, activeTooth?.status]);

  const handleToothSelect = (tooth) => {
    onSelectTooth?.(tooth);
    if (canManageNotes && selectedPathology) {
      void onUpdateChartFinding?.(tooth.number, selectedPathology);
    }
  };

  return (
    <div className="chart-container" style={{ padding: 0 }}>
      <div className="dental-chart-area">
        {canManageNotes ? (
          <div className="inline-editor" style={{ paddingTop: 0 }}>
            <select value={selectedPathology} onChange={(event) => setSelectedPathology(event.target.value)}>
              {chartPathologyOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <div style={{ fontSize: 11, color: "var(--text-3)" }}>
              Choose a pathology, then click a tooth to record it. Use `Healthy` to clear the finding.
            </div>
          </div>
        ) : null}
        <div style={chartJawLabelStyle}>UPPER JAW</div>
        <div className="teeth-row">{dentalChartRows.upper.map((tooth) => <ToothButton key={tooth.n} onSelect={handleToothSelect} tooth={{ ...tooth, s: chartMap[tooth.n] ?? tooth.s }} />)}</div>
        <div className="chart-divider" />
        <div className="teeth-row">{dentalChartRows.lower.map((tooth) => <ToothButton key={tooth.n} onSelect={handleToothSelect} tooth={{ ...tooth, s: chartMap[tooth.n] ?? tooth.s }} />)}</div>
        <div style={{ ...chartJawLabelStyle, marginTop: 6 }}>LOWER JAW</div>
      </div>
      <div className={`tooth-detail ${activeTooth ? "visible" : ""}`}>
        <div className="td-header">
          <span>{activeTooth ? `Tooth #${activeTooth.number} - ${formatFindingLabel(activeTooth.status)}` : "Select a tooth"}</span>
          <button aria-label="Close tooth detail" className="td-close" onClick={onCloseDetail} type="button">x</button>
        </div>
        <div className="chart-summary-card chart-summary-card-compact">
          <div className="chart-summary-text">
            {summarizeChartFindings(chartMap, "No pathology has been recorded yet.")}
          </div>
        </div>
        {pathologyRows.map((row) => (
          <div className="td-entry" key={row.status}>
            <span>{row.label}</span>
            <span className="td-date">{row.teeth.join(", ")}</span>
          </div>
        ))}
        {visibleEntries.map((entry, index) => (
          <div className="td-entry" key={`${entry.label}-${entry.date}-${index}`}>
            <span>{entry.label}</span>
            <span className="td-date">{entry.date}</span>
          </div>
        ))}
        {canManageNotes ? (
          <div className="inline-editor" style={{ paddingBottom: 0 }}>
            <button className="btn btn-sm" onClick={() => activeTooth && void onUpdateChartFinding?.(activeTooth.number, selectedPathology)} type="button">Apply Finding</button>
            {activeTooth ? <button className="btn btn-sm" onClick={() => void onUpdateChartFinding?.(activeTooth.number, "healthy")} type="button">Clear Tooth</button> : null}
            <button className="btn btn-sm" onClick={onRequestAddChartNote} type="button">Add Note</button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function ImagesTab({ canManageNotes, onUpdateLabStatus, onUploadLabFile, patient }) {
  const [zoom, setZoom] = useState(1);
  const [contrast, setContrast] = useState(1);
  const [isAnnotated, setIsAnnotated] = useState(true);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const fileInputRef = useRef(null);
  const activeClinicalRecord = (patient.clinicalRecords ?? []).find((record) => record.isActive);
  const visitImages = (activeClinicalRecord?.images ?? []).map((image, index) => ({
    id: image.id ?? `visit-image-${index}`,
    title: image.title ?? `Visit X-Ray ${index + 1}`,
    description: image.description ?? "",
    modality: image.modality ?? "XRAY",
    mimeType: image.mimeType ?? "image/*",
    studyDate: image.studyDate ?? activeClinicalRecord?.date ?? "",
    url: image.previewImageUrl ?? image.url ?? "",
    sub:
      image.studyDate ??
      image.createdAt ??
      activeClinicalRecord?.date ??
      "Saved to the current visit record.",
    sourceLabel: "Current Visit",
  }));
  const archivedImages = (patient.imagingStudies ?? [])
    .filter((study) => Boolean(study.previewImageUrl))
    .map((study) => ({
      id: study.id,
      title: study.title,
      description: study.description,
      modality: study.modality,
      mimeType: study.mimeType,
      studyDate: study.studyDate,
      url: study.previewImageUrl,
      sub: study.studyDate || "Saved in patient imaging archive",
      sourceLabel:
        study.clinicalRecordId && activeClinicalRecord?.id === study.clinicalRecordId ? "Current Visit" : "Archive",
    }));
  const fallbackImages = (patient.labFiles ?? [])
    .filter((file) => Boolean(file.url))
    .map((file, index) => ({
      id: file.id ?? `lab-image-${index}`,
      title: file.title,
      description: file.sub ?? "",
      modality: "XRAY",
      mimeType: "image/*",
      studyDate: file.sub ?? "",
      url: file.url,
      sub: file.sub ?? "Saved in lab files",
      sourceLabel: "Lab Files",
    }));
  const xrayFiles = visitImages.length ? visitImages : archivedImages.length ? archivedImages : fallbackImages;
  const listedFiles = [
    ...visitImages.map((image) => ({
      id: `visit-${image.id}`,
      title: image.title,
      sub: `${image.sourceLabel} | ${image.sub}`,
      tone: "ready",
      color: { bg: "var(--blue-l)", text: "var(--blue-d)" },
      url: image.url,
      sourceIndex: null,
    })),
    ...(patient.labFiles ?? []).map((file, index) => ({
      ...file,
      id: file.id ?? `lab-${index}`,
      sourceIndex: index,
    })),
  ];
  const activeXray = xrayFiles[selectedIndex] ?? null;

  useEffect(() => {
    if (!xrayFiles.length) {
      setSelectedIndex(0);
      return;
    }

    if (selectedIndex > xrayFiles.length - 1) {
      setSelectedIndex(0);
    }
  }, [selectedIndex, xrayFiles.length]);

  const exportXrayView = () => {
    const blob = new Blob(
      [
        [
          `X-Ray export for ${patient.name}`,
          `Zoom: ${zoom.toFixed(1)}x`,
          `Contrast: ${contrast.toFixed(1)}x`,
          `Annotation: ${isAnnotated ? "visible" : "hidden"}`,
        ].join("\n"),
      ],
      { type: "text/plain;charset=utf-8" },
    );
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${patient.key}-xray-export.txt`;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="split-grid">
      <div>
        <div style={subsectionLabelStyle}>X-Ray Viewer</div>
        <div className="xray-viewer">
          <div className="xray-canvas" style={{ filter: `contrast(${contrast})` }}>
            <div className="xray-label">
              {activeXray ? `${activeXray.title} | View ${selectedIndex + 1}` : `Panoramic | Demo View ${selectedIndex + 1}`}
            </div>
            <div className="xray-date">
              {activeXray
                ? `${activeXray.sourceLabel} | ${activeXray.sub}`
                : "Start a visit and upload an image to save a real patient X-ray for that day."}
            </div>
            <div style={{ transform: `scale(${zoom})`, transition: "transform 0.15s ease" }}>
              {activeXray ? (
                <div className="xray-image-wrap">
                  <img className="xray-image" src={activeXray.url} alt={activeXray.title} />
                  {isAnnotated ? <div className="xray-overlay-note">{activeXray.sourceLabel} image loaded</div> : null}
                </div>
              ) : (
                <XrayGraphic showAnnotation={isAnnotated} />
              )}
            </div>
          </div>
          <div className="xray-controls">
            <button className="xray-btn" onClick={() => setZoom((value) => Math.max(value - 0.1, 0.6))} type="button">Zoom -</button>
            <button className="xray-btn" onClick={() => setZoom((value) => Math.min(value + 0.1, 1.8))} type="button">Zoom +</button>
            <button className="xray-btn" onClick={() => {
              setZoom(1);
              setContrast(1);
            }} type="button">Reset</button>
            <button className="xray-btn" onClick={() => setIsAnnotated((value) => !value)} type="button">{isAnnotated ? "Hide Notes" : "Annotate"}</button>
            <button className="xray-btn" onClick={() => setContrast((value) => (value >= 1.6 ? 1 : Number((value + 0.2).toFixed(1))))} type="button">Contrast</button>
            <button className="xray-btn" onClick={exportXrayView} type="button">Export</button>
          </div>
          <div className="xray-thumb-row">
            {xrayFiles.length ? (
              xrayFiles.map((file, index) => (
                <button
                  aria-label={`Open x-ray view ${index + 1}`}
                  className={`xray-thumb ${index === selectedIndex ? "active" : ""}`}
                  key={`${file.title}-${index}`}
                  onClick={() => setSelectedIndex(index)}
                  type="button"
                >
                  <img className="xray-thumb-image" src={file.url} alt={file.title} />
                </button>
              ))
            ) : (
              [0, 1, 2, 3].map((index) => (
                <button aria-label={`Open x-ray view ${index + 1}`} className={`xray-thumb ${index === selectedIndex ? "active" : ""}`} key={index} onClick={() => setSelectedIndex(index)} type="button" />
              ))
            )}
          </div>
        </div>
      </div>
      <div>
        <div style={subsectionLabelStyle}>Lab Files & Reports</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {(activeClinicalRecord?.images ?? []).length ? (
            <div className="mini-card">
              <strong>{activeClinicalRecord.date || activeClinicalRecord.dateLabel}</strong>
              <span>{`${activeClinicalRecord.images.length} image${activeClinicalRecord.images.length === 1 ? "" : "s"} saved to this visit record.`}</span>
            </div>
          ) : null}
          {listedFiles.map((file, index) => (
            <div key={`${file.id}-${index}`} style={{ background: "var(--gray-50)", borderRadius: "var(--r)", padding: "8px 10px", display: "flex", alignItems: "center", gap: 8, border: "1px solid var(--border)" }}>
              {file.url ? (
                <img src={file.url} alt={file.title} style={{ width: 28, height: 28, borderRadius: 6, objectFit: "cover" }} />
              ) : (
                <div style={{ width: 28, height: 28, background: file.color?.bg ?? "var(--blue-l)", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: file.color?.text ?? "var(--blue-d)", fontWeight: 600 }}>{file.label}</div>
              )}
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, fontWeight: 500 }}>{file.title}</div>
                <div style={{ fontSize: 10, color: "var(--text-3)" }}>{file.sub}</div>
              </div>
              {file.url ? (
                <button className="btn btn-sm" onClick={() => {
                  const targetIndex = xrayFiles.findIndex((item) => item.url === file.url);
                  if (targetIndex >= 0) setSelectedIndex(targetIndex);
                }} type="button">
                  View
                </button>
              ) : null}
              <StatusBadge label={capitalize(file.tone ?? "ready")} tone={file.tone ?? "ready"} />
              {canManageNotes && !String(file.id).startsWith("visit-") ? (
                <select value={file.tone} onChange={(event) => onUpdateLabStatus?.(file.sourceIndex, event.target.value)}>
                  {["pending", "ready", "delivered"].map((status) => (
                    <option key={status} value={status}>{capitalize(status)}</option>
                  ))}
                </select>
              ) : null}
            </div>
          ))}
          <input
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onUploadLabFile?.(file);
              event.target.value = "";
            }}
            ref={fileInputRef}
            type="file"
          />
          <button className="btn btn-sm" onClick={() => fileInputRef.current?.click()} style={{ marginTop: 4, display: "flex", alignItems: "center", gap: 6, width: "fit-content" }} type="button">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="12" height="12"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            Upload X-Ray or File
          </button>
        </div>
      </div>
    </div>
  );
}

function PlanTab({ canManageNotes, onAddPlanItem, onUpdatePlanItem, patient }) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [form, setForm] = useState({
    tooth: "#11",
    procedure: "",
    date: new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date()),
    cost: "N0",
    status: "Scheduled",
    tone: "scheduled",
    requiresLab: false,
  });

  return (
    <>
      <div className="toolbar-row">
        <div style={{ fontSize: 12, color: "var(--text-3)" }}>Drag to reorder | Click to edit</div>
        <button className="btn btn-primary btn-sm" onClick={() => setIsFormOpen((value) => !value)} type="button">+ Add Procedure</button>
      </div>
      {isFormOpen ? (
        <div className="inline-editor">
          <input value={form.tooth} onChange={(event) => setForm((current) => ({ ...current, tooth: event.target.value }))} />
          <input value={form.procedure} onChange={(event) => setForm((current) => ({ ...current, procedure: event.target.value }))} placeholder="Procedure" />
          <input value={form.date} onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))} />
          <input value={form.cost} onChange={(event) => setForm((current) => ({ ...current, cost: event.target.value }))} placeholder="N35,000" />
          <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <input checked={form.requiresLab} onChange={(event) => setForm((current) => ({ ...current, requiresLab: event.target.checked }))} type="checkbox" />
            Send to lab
          </label>
          <button
            className="btn btn-sm btn-primary"
            onClick={async () => {
              if (!form.procedure.trim()) return;
              await onAddPlanItem?.(form);
              setForm((current) => ({ ...current, procedure: "", cost: "N0", requiresLab: false }));
              setIsFormOpen(false);
            }}
            type="button"
          >
            Save Procedure
          </button>
        </div>
      ) : null}
      <div className="plan-grid">
        {patient.plan.map((item, index) => (
          <div className="plan-item" key={`${item.tooth}-${item.procedure}-${index}`} style={item.faded ? { opacity: 0.6 } : undefined}>
            <div className="plan-drag">::</div>
            <div className="plan-tooth">{item.tooth}</div>
            <div className="plan-proc">{item.procedure}</div>
            <div className="plan-date">{item.date}</div>
            <div className="plan-cost">{item.cost}</div>
            <StatusBadge label={item.status} tone={item.tone} />
            {canManageNotes ? (
              <select value={item.status} onChange={(event) => onUpdatePlanItem?.(index, event.target.value)}>
                {["Scheduled", "Planned", "Pending Lab", "In Progress", "Completed", "Delivered", "Recall"].map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            ) : null}
          </div>
        ))}
      </div>
      <div className="summary-row">
        <div style={{ fontSize: 12, color: "var(--text-3)" }}>Total estimate:</div>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--teal-d)" }}>{patient.estimate}</div>
        <div className="summary-row-tail" style={{ fontSize: 12, color: "var(--text-3)" }}>Insurance covers: {patient.insuranceCover}</div>
      </div>
    </>
  );
}

function BillingTab({ canManageBilling, onPrintStatement, onRecordPayment, onSendInvoice, onUpdateBillingStatus, patient }) {
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentDescription, setPaymentDescription] = useState("");

  return (
    <>
      <div className="stats-grid">
        {patient.billingSummary.map((item) => (
          <div key={item.label} style={{ background: "var(--gray-50)", borderRadius: "var(--r)", padding: 12 }}>
            <div style={{ fontSize: 10, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: 0.5 }}>{item.label}</div>
            <div style={{ fontSize: 22, fontWeight: 600, color: item.color, marginTop: 4 }}>{item.value}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto auto", gap: 12, fontSize: 11, color: "var(--text-3)", padding: "6px 8px" }}>
          <div>Description</div><div>Date</div><div>Amount</div><div>Status</div>
        </div>
        {patient.billingRows.map((row, index) => (
          <div key={`${row.description}-${row.date}-${index}`} style={{ display: "grid", gridTemplateColumns: "1fr auto auto auto", gap: 12, fontSize: 12, background: "var(--gray-50)", borderRadius: "var(--r)", padding: 8, alignItems: "center" }}>
            <div>{row.description}</div>
            <div style={{ color: "var(--text-3)" }}>{row.date}</div>
            <div style={{ fontWeight: 500 }}>{row.amount}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <StatusBadge label={row.status} tone={row.tone} />
              {canManageBilling ? (
                <button className="btn btn-sm" onClick={() => onUpdateBillingStatus?.(index, row.status === "Paid" ? "Unpaid" : "Paid")} type="button">
                  {row.status === "Paid" ? "Mark Unpaid" : "Mark Paid"}
                </button>
              ) : null}
            </div>
          </div>
        ))}
      </div>
      <div className="action-row action-row-top">
        <button className="btn btn-sm btn-primary" onClick={onSendInvoice} type="button">Send Invoice</button>
        <button className="btn btn-sm" onClick={() => onRecordPayment?.({ amount: paymentAmount, description: paymentDescription })} type="button">Record Payment</button>
        <button className="btn btn-sm" onClick={onPrintStatement} type="button">Print Statement</button>
      </div>
      <div className="inline-editor">
        <input onChange={(event) => setPaymentAmount(event.target.value)} placeholder="Amount e.g. N20,000" value={paymentAmount} />
        <input onChange={(event) => setPaymentDescription(event.target.value)} placeholder="Payment note" value={paymentDescription} />
      </div>
    </>
  );
}

function NotesTab({ canManageNotes, noteDraft, onDeleteNote, onEditNote, onNoteDraftChange, onSaveNote, onVoiceDictation, patient }) {
  const [editingNoteKey, setEditingNoteKey] = useState(null);
  const [editingBody, setEditingBody] = useState("");
  const activeClinicalRecord = (patient.clinicalRecords ?? []).find((record) => record.isActive);
  const canWriteVisitNotes = canManageNotes && Boolean(activeClinicalRecord);

  return (
    <>
      {activeClinicalRecord ? (
        <div className="mini-card" style={{ marginBottom: 10 }}>
          <strong>{activeClinicalRecord.date || activeClinicalRecord.dateLabel}</strong>
          <span>{activeClinicalRecord.clinicianName || "Unassigned Doctor"}</span>
          <span>New notes saved here will attach to this visit record.</span>
        </div>
      ) : (
        <div className="empty-state" style={{ marginBottom: 10 }}>
          Start a new visit record to open a fresh note sheet for this patient. Previous notes stay in the patient folder by date.
        </div>
      )}
      <div className="action-row action-row-bottom">
        {canWriteVisitNotes ? (
          <>
            <button className="btn btn-sm btn-primary" onClick={onVoiceDictation} style={{ display: "flex", alignItems: "center", gap: 4 }} type="button">
              <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" width="11" height="11"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" /></svg>
              Dictate Note
            </button>
            <button className="btn btn-sm" onClick={onSaveNote} type="button">Save Note</button>
          </>
        ) : (
          <div className="empty-state" style={{ width: "100%" }}>
            {canManageNotes
              ? "No active visit note sheet is open for this patient."
              : "Your role can view clinical notes but cannot edit them."}
          </div>
        )}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {patient.notes.length ? patient.notes.map((note, index) => {
          const noteKey = note.id ?? `${note.title}-${note.date}-${index}`;
          return (
          <div className="note-card" key={noteKey} style={{ borderLeft: `3px solid ${note.tone}` }}>
            <div className="note-card-header">
              <div>
                <span className="note-card-title" style={{ color: note.textColor }}>{note.title}</span>
                <span className="note-card-date">{note.date}</span>
              </div>
              {canManageNotes ? (
                <div className="action-row">
                  <button className="btn btn-sm note-delete-btn" onClick={() => {
                    setEditingNoteKey(noteKey);
                    setEditingBody(note.body);
                  }} type="button">
                    Edit
                  </button>
                  <button aria-label={`Delete note ${note.title}`} className="btn btn-sm note-delete-btn" onClick={() => onDeleteNote?.(note)} type="button">
                    Delete
                  </button>
                </div>
              ) : null}
            </div>
            {editingNoteKey === noteKey ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <textarea style={{ width: "100%", minHeight: 90, padding: "10px 12px", borderRadius: "var(--r)", border: "1px solid var(--border)", resize: "vertical" }} value={editingBody} onChange={(event) => setEditingBody(event.target.value)} />
                <div className="action-row">
                  <button className="btn btn-sm btn-primary" onClick={async () => {
                    const wasSaved = await onEditNote?.(note, editingBody);
                    if (wasSaved) {
                      setEditingNoteKey(null);
                      setEditingBody("");
                    }
                  }} type="button">Save Edit</button>
                  <button className="btn btn-sm" onClick={() => {
                    setEditingNoteKey(null);
                    setEditingBody("");
                  }} type="button">Cancel</button>
                </div>
              </div>
            ) : (
              <div className="note-card-body">{note.body}</div>
            )}
          </div>
        );
        }) : <div className="empty-state">No clinical notes yet.</div>}
        <label className="sr-only" htmlFor="clinical-note-draft">
          New clinical note
        </label>
        <textarea disabled={!canWriteVisitNotes} id="clinical-note-draft" style={{ width: "100%", padding: "10px 12px", border: "1px dashed var(--border)", borderRadius: "var(--r)", fontFamily: "var(--font)", fontSize: 12, color: "var(--text)", background: "var(--surface)", minHeight: 60, resize: "none", outline: "none" }} placeholder={canWriteVisitNotes ? "Type or dictate a new clinical note for this visit..." : canManageNotes ? "Start a new visit record to begin a fresh note sheet." : "This role has read-only access to clinical notes."} value={noteDraft} onChange={(event) => onNoteDraftChange(event.target.value)} />
      </div>
    </>
  );
}

function QuickActionIcon({ label }) {
  if (label === "Schedule") return <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>;
  if (label === "X-Rays") return <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></svg>;
  if (label === "Invoice") return <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8"><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>;
  return <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>;
}

function XrayGraphic({ showAnnotation = true }) {
  const ys = [38, 36, 34, 33, 32, 31, 31, 32, 32, 31, 31, 32, 33, 34, 36, 38];
  const widths = [8, 8, 9, 10, 12, 12, 12, 14, 14, 12, 12, 12, 10, 9, 8, 8];
  const heights = [20, 22, 24, 26, 27, 28, 28, 27, 27, 28, 28, 27, 26, 24, 22, 20];
  const rxs = [2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 2];
  const fills = ["rgba(220,220,200,0.5)", "rgba(220,220,200,0.55)", "rgba(220,220,200,0.55)", "rgba(220,220,200,0.5)", "rgba(220,220,200,0.6)", "rgba(220,220,200,0.55)", "rgba(210,190,160,0.7)", "rgba(200,180,140,0.75)", "rgba(220,220,200,0.6)", "rgba(220,220,200,0.55)", "rgba(220,220,200,0.55)", "rgba(220,220,200,0.6)", "rgba(220,220,200,0.5)", "rgba(220,220,200,0.55)", "rgba(220,220,200,0.55)", "rgba(220,220,200,0.5)"];
  return (
    <svg width="240" height="70" viewBox="0 0 240 70">
      <defs><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="4" stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /><feBlend in="SourceGraphic" mode="multiply" /></filter></defs>
      <rect width="240" height="70" fill="#0d1a10" filter="url(#grain)" opacity="0.6" />
      <ellipse cx="120" cy="50" rx="105" ry="16" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
      <ellipse cx="120" cy="22" rx="60" ry="18" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
      <g opacity="0.7">{[20, 30, 40, 51, 63, 77, 91, 105, 121, 137, 151, 165, 179, 191, 202, 212].map((x, index) => <rect key={x} x={x} y={ys[index]} width={widths[index]} height={heights[index]} rx={rxs[index]} fill={fills[index]} />)}</g>
      {showAnnotation ? (
        <>
          <circle cx="98" cy="30" r="4" fill="rgba(255,180,50,0.6)" stroke="rgba(255,180,50,0.9)" strokeWidth="1" />
          <line x1="98" y1="26" x2="112" y2="12" stroke="rgba(255,180,50,0.8)" strokeWidth="0.8" strokeDasharray="2,2" />
          <text x="114" y="11" fill="rgba(255,180,50,0.9)" fontSize="7" fontFamily="monospace">Caries #14</text>
        </>
      ) : null}
    </svg>
  );
}

function buildChartMap(patient) {
  return {
    ...(patient.chartDetails?.teeth ?? {}),
  };
}
