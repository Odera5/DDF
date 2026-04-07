import { useEffect, useState } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { BusinessPage, ReportsPage } from "./businessPages";
import { loadBusinessConsole, persistBusinessConsole } from "./businessConsole";
import { fetchCommunications, sendPatientCommunication, sendReminderCampaign } from "./clinicApi";
import { AlertsSection, MetricGrid, RightPanel, ScheduleSection, Sidebar, Topbar } from "./dashboardChrome";
import { formatFindingLabel } from "./dashboardHelpers";
import { PatientPanel } from "./patientPanel";
import {
  AppointmentFormModal,
  BillingPage,
  CalendarPage,
  ImagesPage,
  MessagesPage,
  PatientFormModal,
  PatientsPage,
} from "./productPages";
import { getRoleCapabilities, useClinicStore } from "./useClinicStore";

function App() {
  const [actionNotice, setActionNotice] = useState("");
  const [businessConfig, setBusinessConfig] = useState(() => loadBusinessConsole());
  const [communications, setCommunications] = useState([]);
  const [communicationsStatus, setCommunicationsStatus] = useState("idle");
  const navigate = useNavigate();
  const store = useClinicStore();

  useEffect(() => {
    store.bootstrapApp();
  }, []);

  useEffect(() => {
    persistBusinessConsole(businessConfig);
  }, [businessConfig]);

  useEffect(() => {
    document.title = businessConfig.branding?.clinicName ?? "HDB Dental Hub";
    document.documentElement.style.setProperty("--brand-accent", businessConfig.branding?.accentColor ?? "#1d9e75");
  }, [businessConfig.branding?.accentColor, businessConfig.branding?.clinicName]);

  useEffect(() => {
    if (store.authStatus !== "authenticated") return;
    let isMounted = true;

    const loadLogs = async () => {
      try {
        setCommunicationsStatus("loading");
        const entries = await fetchCommunications();
        if (!isMounted) return;
        setCommunications(entries);
        setCommunicationsStatus("ready");
      } catch {
        if (!isMounted) return;
        setCommunicationsStatus("error");
      }
    };

    void loadLogs();

    return () => {
      isMounted = false;
    };
  }, [store.authStatus]);

  const {
    theme,
    activeTab,
    addLabFile,
    addPlanItem,
    appointmentForm,
    appointmentFormErrors,
    appointmentModalMode,
    authError,
    authStatus,
    bootstrapApp,
    cancelAppointment,
    checkInAppointment,
    chairFilter,
    changeScheduleDay,
    currentUser,
    detailTooth,
    isAppointmentModalOpen,
    isPatientModalOpen,
    messageDraft,
    patientForm,
    patientFormErrors,
    patientModalMode,
    patientSearch,
    rightPanelTooth,
    searchValue,
    selectedPatientKey,
    signInUser,
    signOutUser,
    storeStatus,
    openCreateAppointment,
    openCreatePatient,
    openEditAppointment,
    openEditPatient,
    openPatient,
    recordPayment,
    removeClinicalNote,
    saveClinicalNote,
    updateBillingRowStatus,
    updateChartFinding,
    updateClinicalNote,
    updateLabFileStatus,
    updatePlanItem,
    uploadVisitImaging,
    persistActiveSession,
    selectRelativePatient,
    sendMessage,
    setActiveTab,
    setChairFilter,
    setDetailTooth,
    setIsAppointmentModalOpen,
    setIsPatientModalOpen,
    setMessageDraft,
    setNoteDrafts,
    setPatientSearch,
    setRightPanelTooth,
    setSearchValue,
    submitAppointmentForm,
    submitPatientForm,
    updateAppointmentForm,
    updatePatientForm,
    deleteSelectedPatient,
  } = store;

  const permissions = getRoleCapabilities(currentUser);
  const activeSession = store.clinicStore?.activeSession ?? null;
  const patients = store.clinicStore?.patients ?? [];
  const appointments = store.clinicStore?.appointments ?? [];
  const messages = store.clinicStore?.messages ?? [];
  const patientsById = Object.fromEntries(patients.map((p) => [p.id, p]));
  const selectedPatient = patients.find((p) => p.key === selectedPatientKey) ?? patients[0];
  const activeVisitRecord =
    activeSession?.patientId === selectedPatient?.id
      ? (selectedPatient?.clinicalRecords ?? []).find((record) => record.id === activeSession.recordId) ??
        (selectedPatient?.clinicalRecords ?? []).find((record) => record.isActive)
      : null;
  const selectedPatientNotes = activeVisitRecord?.notes ?? [];
  const noteDraft = store.noteDrafts[selectedPatientKey] ?? "";
  const hasPatients = patients.length > 0;

  const filteredPatients = patients.filter((patient) => {
    const query = searchValue.trim().toLowerCase();
    if (!query) return true;
    return [patient.name, patient.patientId, patient.phone, patient.email]
      .join(" ")
      .toLowerCase()
      .includes(query);
  });

  useEffect(() => {
    store.syncAppointmentPatient(selectedPatient?.id);
  }, [selectedPatient?.id]);

  useEffect(() => {
    const allowedTabs = [
      "overview",
      permissions.canViewChart ? "chart" : null,
      permissions.canViewImages ? "images" : null,
      permissions.canViewPlan ? "plan" : null,
      permissions.canViewBilling ? "billing" : null,
      permissions.canViewNotes ? "notes" : null,
    ].filter(Boolean);

    if (!allowedTabs.includes(activeTab)) {
      setActiveTab(allowedTabs[0] ?? "overview");
    }
  }, [
    activeTab,
    permissions.canViewBilling,
    permissions.canViewChart,
    permissions.canViewImages,
    permissions.canViewNotes,
    permissions.canViewPlan,
  ]);

  const isBusy = storeStatus === "saving";
  const isInitialLoading = storeStatus === "syncing" && !patients.length;
  const sessionEvents = activeSession?.events ?? [];
  const lastSyncedLabel = store.lastSyncedAt
    ? store.lastSyncedAt.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
      })
    : null;
  const scheduleDateLabel = formatScheduleDateLabel(store.scheduleDayOffset ?? 0);

  const showNotice = (message) => {
    setActionNotice(message);
    window.clearTimeout(showNotice.timeoutId);
    showNotice.timeoutId = window.setTimeout(() => {
      setActionNotice("");
    }, 3200);
  };

  const writeAuditLog = (action, detail) => {
    setBusinessConfig((current) => ({
      ...current,
      auditLogs: [
        {
          id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          time: new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }),
          actor: currentUser?.name ?? "System",
          role: currentUser?.role ?? "SYSTEM",
          action,
          detail,
        },
        ...(current.auditLogs ?? []),
      ].slice(0, 120),
    }));
  };

  const appendSessionEvent = (label, patientKey = selectedPatient?.key) => {
    if (!activeSession || activeSession.patientKey !== patientKey) return;
    const uniqueStamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    persistActiveSession({
      ...activeSession,
      events: [
        {
          id: `session-${uniqueStamp}`,
          label,
          time: new Date().toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
          }),
        },
        ...activeSession.events,
      ].slice(0, 6),
    });
  };

  useEffect(() => {
    if (theme === "dark") {
      document.body.classList.add("dark-theme");
    } else {
      document.body.classList.remove("dark-theme");
    }
  }, [theme]);

  const openPatientWorkspace = () => {
    appendSessionEvent("Opened full patient workspace");
    navigate("/patients");
    showNotice("Opened the patient directory for the active record.");
  };

  const startSession = () => {
    if (!permissions.canManageSessions) {
      showNotice("Your role does not have access to start or end treatment sessions.");
      return;
    }

    if (!selectedPatient) return;

    if (activeSession?.patientKey === selectedPatient.key) {
      navigate("/");
      setActiveTab("notes");
      showNotice(`Clinical record is already open for ${selectedPatient.name}.`);
      return;
    }

    if (activeSession && activeSession.patientKey !== selectedPatient.key) {
      showNotice(`Previous session closed. Started a new session for ${selectedPatient.name}.`);
    }

    const timeLabel = new Date().toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
    const visitDateLabel = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date());

    const nextSession = {
      patientId: selectedPatient.id,
      patientKey: selectedPatient.key,
      patientName: selectedPatient.name,
      chair: selectedPatient.chair,
      startedAt: timeLabel,
      sessionDate: visitDateLabel,
      clinicianName: currentUser?.name ?? "Unassigned Doctor",
      recordId: `record-${selectedPatient.id}-${Date.now()}`,
      events: [
        {
          id: `session-start-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          label: "Session opened from the right panel",
          time: timeLabel,
        },
      ],
    };

    persistActiveSession(nextSession);
    navigate("/");
    setDetailTooth(null);
    setRightPanelTooth(null);
    setNoteDrafts((current) => ({
      ...current,
      [selectedPatient.key]: "",
    }));
    setActiveTab("notes");
    showNotice(`Session started for ${selectedPatient.name}. A new dated clinical record is ready.`);
  };

  const endSession = () => {
    if (!permissions.canManageSessions) {
      showNotice("Your role does not have access to end treatment sessions.");
      return;
    }

    if (!activeSession) return;
    showNotice(`Session ended for ${activeSession.patientName}.`);
    persistActiveSession(null);
  };

  const openNotesFromChart = () => {
    setActiveTab("notes");
    appendSessionEvent("Jumped from chart to notes");
    showNotice("Switched to clinical notes for this patient.");
  };

  const handleSaveClinicalNote = async () => {
    if (!permissions.canManageNotes) {
      showNotice("Only dentists and admins can save clinical notes.");
      return;
    }

    if (!activeSession || activeSession.patientId !== selectedPatient?.id) {
      showNotice("Start a new visit record for this patient before taking notes.");
      return;
    }

    const trimmed = noteDraft.trim();
    const wasSaved = await saveClinicalNote();
    if (trimmed && wasSaved) {
      appendSessionEvent(`Saved a clinical note (${trimmed.length} chars)`);
      showNotice("Clinical note saved to the patient record.");
    }
  };

  const handleDeleteClinicalNote = async (note) => {
    if (!permissions.canManageNotes) {
      showNotice("Only dentists and admins can delete clinical notes.");
      return;
    }

    const wasDeleted = await removeClinicalNote(note);
    if (wasDeleted) {
      appendSessionEvent(`Deleted note: ${note.title}`);
      showNotice("Clinical note removed from the patient record.");
    }
  };

  const handleEditClinicalNote = async (note, body) => {
    if (!permissions.canManageNotes) {
      showNotice("Only dentists and admins can edit clinical notes.");
      return false;
    }

    const wasSaved = await updateClinicalNote(note, body);
    if (wasSaved) {
      appendSessionEvent(`Edited note: ${note.title}`);
      showNotice("Clinical note updated.");
    }
    return wasSaved;
  };

  const handleCancelAppointment = async (appointment) => {
    if (!permissions.canManageAppointments) {
      showNotice("Your role does not have access to update appointments.");
      return;
    }

    const wasCancelled = await cancelAppointment(appointment.id);
    if (wasCancelled) {
      showNotice(`Cancelled appointment: ${appointment.procedure}.`);
    }
  };

  const handleOpenPatientFromSchedule = async (patientIdentifier, appointmentId = null) => {
    if (appointmentId) {
      await checkInAppointment(appointmentId);
    }

    openPatient(patientIdentifier);
  };

  const handleUploadLabFile = async (file) => {
    if (!permissions.canManageNotes) {
      showNotice("Only dentists and admins can add chart files.");
      return;
    }

    if (!file) return;

    if (file.type.startsWith("image/")) {
      if (!activeSession || activeSession.patientId !== selectedPatient?.id || !activeSession.recordId) {
        showNotice("Start a new visit record for this patient before uploading an X-ray.");
        return;
      }

      const previewImageUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
        reader.onerror = () => reject(new Error("Unable to read image file."));
        reader.readAsDataURL(file);
      }).catch(() => null);

      if (!previewImageUrl) {
        showNotice("This X-ray could not be read. Please try another image.");
        return;
      }

      const wasUploaded = await uploadVisitImaging({
        patientId: selectedPatient.id,
        clinicalRecordId: activeSession.recordId,
        title: file.name,
        description: `Uploaded during ${activeSession.sessionDate ?? "active visit"}`,
        modality: "XRAY",
        mimeType: file.type,
        studyDate:
          activeSession.sessionDate ??
          new Intl.DateTimeFormat("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }).format(new Date()),
        previewImageUrl,
      });

      if (wasUploaded) {
        appendSessionEvent(`Added visit imaging: ${file.name}`);
        showNotice(`${file.name} saved to this visit record.`);
      } else {
        showNotice("The X-ray could not be saved to this visit record.");
      }
      return;
    }

    const wasSaved = await addLabFile({
      label: file.name.split(".").pop()?.slice(0, 4).toUpperCase() || "FILE",
      title: file.name,
      url: null,
      sub: `${Math.max(1, Math.round(file.size / 1024))} KB | Added ${new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(new Date())}`,
      tone: "ready",
      color: { bg: "var(--blue-l)", text: "var(--blue-d)" },
    });

    if (wasSaved) {
      appendSessionEvent(`Added lab file: ${file.name}`);
      showNotice(`${file.name} added to lab files.`);
      writeAuditLog("Lab file uploaded", `${file.name} was added to ${selectedPatient?.name ?? "the selected patient"}.`);
    }
  };

  const handleAddPlanItem = async (planItem) => {
    if (!permissions.canManageNotes) {
      showNotice("Only dentists and admins can update treatment plans.");
      return;
    }

    const wasSaved = await addPlanItem(planItem);
    if (wasSaved) {
      appendSessionEvent(`Added treatment plan item: ${planItem.procedure}`);
      showNotice("Treatment plan updated.");
      writeAuditLog("Treatment plan updated", `${planItem.procedure} was added for ${selectedPatient?.name ?? "the selected patient"}.`);
    }
  };

  const handleUpdatePlanItem = async (index, status) => {
    if (!permissions.canManageNotes) {
      showNotice("Only dentists and admins can update treatment plans.");
      return;
    }

    const wasSaved = await updatePlanItem(index, status);
    if (wasSaved) {
      appendSessionEvent(`Updated treatment plan status to ${status}`);
      showNotice(`Treatment status updated to ${status}.`);
      writeAuditLog("Treatment plan status updated", `A treatment item for ${selectedPatient?.name ?? "the selected patient"} moved to ${status}.`);
    }
    return wasSaved;
  };

  const handleRecordPayment = async (payment) => {
    if (!permissions.canManageBilling) {
      showNotice("Your role does not have access to record payments.");
      return;
    }

    const wasSaved = await recordPayment(payment);
    if (wasSaved) {
      appendSessionEvent(`Recorded payment: ${payment.amount}`);
      showNotice("Payment recorded and billing totals updated.");
      writeAuditLog("Payment recorded", `${payment.amount || "N0"} was recorded for ${selectedPatient?.name ?? "the selected patient"}.`);
    }
  };

  const handleUpdateBillingStatus = async (index, status) => {
    if (!permissions.canManageBilling) {
      showNotice("Your role does not have access to update billing statuses.");
      return;
    }

    const wasSaved = await updateBillingRowStatus(index, status);
    if (wasSaved) {
      appendSessionEvent(`Updated billing row to ${status}`);
      showNotice(`Billing status updated to ${status}.`);
      writeAuditLog("Billing status updated", `${selectedPatient?.name ?? "The selected patient"} billing row moved to ${status}.`);
    }
    return wasSaved;
  };

  const handleUpdateLabStatus = async (index, status) => {
    if (!permissions.canManageNotes) {
      showNotice("Only dentists and admins can update lab status.");
      return;
    }

    const wasSaved = await updateLabFileStatus(index, status);
    if (wasSaved) {
      appendSessionEvent(`Updated lab case to ${status}`);
      showNotice(`Lab status updated to ${status}.`);
      writeAuditLog("Lab status updated", `${selectedPatient?.name ?? "The selected patient"} lab status moved to ${status}.`);
    }
    return wasSaved;
  };

  const handleUpdateChartFinding = async (toothNumber, finding) => {
    if (!permissions.canManageNotes) {
      showNotice("Only dentists and admins can update the dental chart.");
      return;
    }

    const wasSaved = await updateChartFinding(toothNumber, finding);
    if (wasSaved) {
      const findingLabel = formatFindingLabel(finding);
      appendSessionEvent(`Charted ${findingLabel} on tooth #${toothNumber}`);
      showNotice(`Tooth #${toothNumber} marked as ${findingLabel}.`);
      setDetailTooth({ number: toothNumber, status: finding });
      setRightPanelTooth({ number: toothNumber, status: finding });
      writeAuditLog("Dental chart updated", `${findingLabel} charted on tooth #${toothNumber} for ${selectedPatient?.name ?? "patient"}.`);
    }
    return wasSaved;
  };

  const handleSendInvoice = () => {
    if (!permissions.canManageBilling) {
      showNotice("Your role does not have access to send invoices.");
      return;
    }

    if (!selectedPatient) return;

    const invoiceWindow = window.open("", "_blank");
    invoiceWindow.document.write(`
      <html>
        <head>
          <title>Invoice - ${selectedPatient.name}</title>
          <style>
            body { font-family: sans-serif; padding: 40px; color: #111; max-width: 600px; margin: 0 auto; }
            h1 { font-size: 24px; margin-bottom: 4px; }
            h2 { font-size: 14px; color: #666; font-weight: normal; margin-top: 0; margin-bottom: 32px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { text-align: left; padding: 12px; border-bottom: 1px solid #ddd; }
            th { text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; color: #666; }
            .status { font-weight: 500; }
          </style>
        </head>
        <body>
          <h1>Clinic Invoice</h1>
          <h2>Patient: ${selectedPatient.name} | ID: ${selectedPatient.patientId}</h2>
          <table>
            <tr><th>Date</th><th>Description</th><th>Amount</th><th>Status</th></tr>
            ${selectedPatient.billingRows
              .map(
                (row) =>
                  `<tr><td>${row.date}</td><td>${row.description}</td><td>${row.amount}</td><td class="status">${row.status}</td></tr>`,
              )
              .join("")}
          </table>
          <script>
            window.onload = () => window.print();
          </script>
        </body>
      </html>
    `);
    invoiceWindow.document.close();
    appendSessionEvent("Generated invoice export");
    showNotice(`Invoice generated for ${selectedPatient.name}.`);
    writeAuditLog("Invoice generated", `Invoice export opened for ${selectedPatient.name}.`);
  };

  const handlePrintStatement = () => {
    if (!permissions.canManageBilling) {
      showNotice("Your role does not have access to print billing statements.");
      return;
    }

    if (!selectedPatient) return;

    const printWindow = window.open("", "_blank");
    printWindow.document.write(`
      <html>
        <head>
          <title>Statement - ${selectedPatient.name}</title>
          <style>
            body { font-family: sans-serif; padding: 40px; color: #111; max-width: 600px; margin: 0 auto; }
            h1 { font-size: 24px; margin-bottom: 4px; }
            h2 { font-size: 14px; color: #666; font-weight: normal; margin-top: 0; margin-bottom: 32px; }
            .grid { display: flex; gap: 20px; }
            .stat { background: #f4f4f5; padding: 20px; border-radius: 8px; flex: 1; }
            .stat-label { font-size: 11px; text-transform: uppercase; color: #666; margin-bottom: 8px; }
            .stat-val { font-size: 24px; font-weight: bold; }
          </style>
        </head>
        <body>
          <h1>Account Statement</h1>
          <h2>Patient: ${selectedPatient.name}</h2>
          <div class="grid">
            <div class="stat"><div class="stat-label">Outstanding</div><div class="stat-val">${selectedPatient.billingSummary[0]?.value ?? "N0"}</div></div>
            <div class="stat"><div class="stat-label">Paid (YTD)</div><div class="stat-val">${selectedPatient.billingSummary[1]?.value ?? "N0"}</div></div>
            <div class="stat"><div class="stat-label">Insurance</div><div class="stat-val">${selectedPatient.billingSummary[2]?.value ?? "N0"}</div></div>
          </div>
          <script>
            window.onload = () => window.print();
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
    appendSessionEvent("Printed billing statement");
    showNotice(`Billing statement printed for ${selectedPatient.name}.`);
    writeAuditLog("Statement exported", `Billing statement export opened for ${selectedPatient.name}.`);
  };

  const handleVoiceDictation = () => {
    if (!permissions.canManageNotes) {
      showNotice("Only dentists and admins can dictate notes.");
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      const dictatedText = `[Voice note ${new Date().toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
      })}]: Dictation preview captured.`;
      setNoteDrafts((current) => ({
        ...current,
        [selectedPatientKey]: current[selectedPatientKey]
          ? `${current[selectedPatientKey].trim()}\n${dictatedText}`
          : dictatedText,
      }));
      showNotice("Your browser does not support live dictation, so a note stub was inserted instead.");
      writeAuditLog("Voice dictation fallback used", `A dictation stub was inserted for ${selectedPatient?.name ?? "the selected patient"}.`);
      return;
    }

    showNotice("Microphone active: Listening for dictation...");

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      const dictatedText = `[Voice note ${new Date().toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
      })}]: ${transcript}`;

      setNoteDrafts((current) => ({
        ...current,
        [selectedPatientKey]: current[selectedPatientKey]
          ? `${current[selectedPatientKey].trim()}\n${dictatedText}`
          : dictatedText,
      }));
      appendSessionEvent("Added dictated note draft");
      showNotice("Voice dictation appended to the note draft.");
      writeAuditLog("Voice dictation used", `Voice dictation appended a note draft for ${selectedPatient?.name ?? "the selected patient"}.`);
    };

    recognition.onerror = (event) => {
      showNotice(`Dictation error: ${event.error}`);
    };

    recognition.start();
  };

  const handleCreatePatient = () => {
    if (!permissions.canManagePatients) {
      showNotice("Your role does not have access to create patient records.");
      return;
    }

    openCreatePatient();
  };

  const handleEditPatient = () => {
    if (!permissions.canManagePatients) {
      showNotice("Your role does not have access to edit patient records.");
      return;
    }

    openEditPatient();
  };

  const handleDeletePatient = async () => {
    if (!permissions.canDeletePatients) {
      showNotice("Only admins and dentists can delete patient records.");
      return;
    }
    if (!selectedPatient) return;
    if (activeSession?.patientId === selectedPatient.id) {
      showNotice("End the active session before deleting this patient record.");
      return;
    }
    if (!window.confirm(`Delete ${selectedPatient.name}'s patient folder? This will remove the patient record and related appointments.`)) {
      return;
    }

    const wasDeleted = await deleteSelectedPatient();
    if (wasDeleted) {
      showNotice(`${selectedPatient.name} was deleted.`);
      writeAuditLog("Patient deleted", `${selectedPatient.name}'s digital folder was deleted.`);
      navigate("/patients");
      return;
    }
    showNotice("Unable to delete this patient record right now.");
  };

  const handleUpdateSubscription = (patch) => {
    const nextPlan = patch.activePlan ?? businessConfig.subscription.activePlan;
    const nextCycle = patch.billingCycle ?? businessConfig.subscription.billingCycle;
    setBusinessConfig((current) => ({
      ...current,
      subscription: {
        ...current.subscription,
        ...patch,
      },
    }));
    writeAuditLog("Subscription updated", `Commercial package changed to ${nextPlan} on ${nextCycle} billing.`);
    showNotice("Subscription plan updated.");
  };

  const handleToggleAddon = (addonId) => {
    let enabled = false;
    setBusinessConfig((current) => {
      const activeAddons = current.subscription.activeAddons.includes(addonId)
        ? current.subscription.activeAddons.filter((item) => item !== addonId)
        : [...current.subscription.activeAddons, addonId];
      enabled = activeAddons.includes(addonId);
      return {
        ...current,
        subscription: {
          ...current.subscription,
          activeAddons,
        },
      };
    });
    writeAuditLog("Add-on toggled", `${addonId} was ${enabled ? "activated" : "removed"} from the subscription.`);
    showNotice(`Add-on ${enabled ? "activated" : "removed"}.`);
  };

  const handleAddBranch = (branch) => {
    const nextBranch = {
      id: `branch-${Date.now()}`,
      name: branch.name.trim(),
      location: branch.location.trim() || branch.name.trim(),
      chairCount: Number(branch.chairCount) || 1,
      phone: branch.phone.trim(),
    };
    setBusinessConfig((current) => ({
      ...current,
      branches: [nextBranch, ...(current.branches ?? [])],
    }));
    writeAuditLog("Branch added", `${nextBranch.name} was added as a managed branch.`);
    showNotice(`${nextBranch.name} added to multi-branch setup.`);
  };

  const handleRemoveBranch = (branchId) => {
    const branch = businessConfig.branches.find((item) => item.id === branchId);
    setBusinessConfig((current) => ({
      ...current,
      branches: (current.branches ?? []).filter((item) => item.id !== branchId),
    }));
    writeAuditLog("Branch removed", `${branch?.name ?? "Branch"} was removed from the business console.`);
    showNotice("Branch removed.");
  };

  const handleAddCustomRole = (role) => {
    const nextRole = {
      id: `role-${Date.now()}`,
      name: role.name.trim(),
      permissions: role.permissions ?? [],
    };
    setBusinessConfig((current) => ({
      ...current,
      customRoles: [nextRole, ...(current.customRoles ?? [])],
    }));
    writeAuditLog("Custom role created", `${nextRole.name} access profile was created.`);
    showNotice(`${nextRole.name} role saved.`);
  };

  const handleRemoveCustomRole = (roleId) => {
    const role = businessConfig.customRoles.find((item) => item.id === roleId);
    setBusinessConfig((current) => ({
      ...current,
      customRoles: (current.customRoles ?? []).filter((item) => item.id !== roleId),
    }));
    writeAuditLog("Custom role removed", `${role?.name ?? "Role"} was deleted.`);
    showNotice("Custom role removed.");
  };

  const handleUpdateIntegrations = (nextIntegrations) => {
    setBusinessConfig((current) => ({
      ...current,
      integrations: {
        ...current.integrations,
        ...nextIntegrations,
      },
    }));
    writeAuditLog("Integrations updated", "Integration settings were saved for reminders, PACS, and API workflows.");
    showNotice("Integration settings saved.");
  };

  const handleUpdateBranding = (nextBranding) => {
    const clinicName = nextBranding.clinicName || businessConfig.branding.clinicName;
    setBusinessConfig((current) => ({
      ...current,
      branding: {
        ...current.branding,
        ...nextBranding,
      },
    }));
    writeAuditLog("Branding updated", `${clinicName} branding settings were updated.`);
    showNotice("Branding settings saved.");
  };

  const refreshCommunications = async () => {
    try {
      setCommunicationsStatus("loading");
      const entries = await fetchCommunications();
      setCommunications(entries);
      setCommunicationsStatus("ready");
    } catch (error) {
      setCommunicationsStatus("error");
      showNotice(error?.message ?? "Unable to load communication log.");
    }
  };

  const handleSendCommunication = async (form) => {
    const patient = patients.find((item) => item.key === form.patientKey);
    if (!patient) {
      showNotice("Select a valid patient before sending.");
      return;
    }

    try {
      setCommunicationsStatus("sending");
      const entry = await sendPatientCommunication({
        patientId: patient.id,
        recipientName: patient.name,
        channel: form.channel,
        subject: form.channel === "email" ? form.subject : undefined,
        content: form.content,
        providerConfig: businessConfig.integrations,
      });
      setCommunications((current) => [entry, ...current]);
      setCommunicationsStatus("ready");
      writeAuditLog("Outbound communication sent", `${form.channel.toUpperCase()} was sent to ${patient.name}.`);
      showNotice(`${form.channel.toUpperCase()} sent to ${patient.name}.`);
    } catch (error) {
      setCommunicationsStatus("error");
      showNotice(error?.message ?? `Unable to send ${form.channel.toUpperCase()}.`);
    }
  };

  const handleQueueReminders = async (channel) => {
    const upcomingAppointments = appointments
      .filter((appointment) => appointment.status !== "Checked In")
      .slice(0, 8)
      .map((appointment) => ({
        patientId: appointment.patientId,
        patientName: appointment.patientName,
        dateLabel: appointment.dateLabel,
        time: appointment.time,
      }));

    if (!upcomingAppointments.length) {
      showNotice("There are no upcoming appointments to remind.");
      return;
    }

    try {
      setCommunicationsStatus("sending");
      const result = await sendReminderCampaign({
        channel,
        appointments: upcomingAppointments,
        providerConfig: businessConfig.integrations,
      });
      await refreshCommunications();
      setBusinessConfig((current) => ({
        ...current,
        reminderCampaigns: [
          {
            id: `reminder-${Date.now()}`,
            channel,
            createdAt: new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }),
            recipients: upcomingAppointments.map((item) => item.patientName).filter(Boolean),
            sent: result.sent,
            failed: result.failed,
          },
          ...(current.reminderCampaigns ?? []),
        ],
      }));
      writeAuditLog("Reminder campaign sent", `${channel.toUpperCase()} reminders sent: ${result.sent} succeeded, ${result.failed} failed.`);
      showNotice(`${channel.toUpperCase()} reminders processed. Sent: ${result.sent}, Failed: ${result.failed}.`);
    } catch (error) {
      setCommunicationsStatus("error");
      showNotice(error?.message ?? `Unable to send ${channel.toUpperCase()} reminders.`);
    }
  };

  const handleAddClaim = (claimForm) => {
    const patient = patients.find((item) => item.key === claimForm.patientKey);
    if (!patient) return;
    const nextClaim = {
      id: `claim-${Date.now()}`,
      patientKey: patient.key,
      patientName: patient.name,
      payer: claimForm.payer.trim(),
      amount: claimForm.amount.trim() || "N0",
      status: "Submitted",
      submittedAt: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    };
    setBusinessConfig((current) => ({
      ...current,
      claims: [nextClaim, ...(current.claims ?? [])],
    }));
    writeAuditLog("Insurance claim created", `${nextClaim.payer} claim for ${nextClaim.patientName} was submitted.`);
    showNotice("Insurance claim created.");
  };

  const handleUpdateClaimStatus = (claimId, status) => {
    setBusinessConfig((current) => ({
      ...current,
      claims: (current.claims ?? []).map((claim) => (claim.id === claimId ? { ...claim, status } : claim)),
    }));
    writeAuditLog("Insurance claim updated", `Claim ${claimId} moved to ${status}.`);
    showNotice(`Claim status updated to ${status}.`);
  };

  const handleToggleOnboardingItem = (itemId) => {
    let label = "Onboarding task";
    let completed = false;
    setBusinessConfig((current) => ({
      ...current,
      onboardingChecklist: (current.onboardingChecklist ?? []).map((item) => {
        if (item.id !== itemId) return item;
        label = item.label;
        completed = !item.completed;
        return { ...item, completed: !item.completed };
      }),
    }));
    writeAuditLog("Onboarding checklist updated", `${label} marked as ${completed ? "completed" : "pending"}.`);
  };

  const handleAddSupportTicket = (title) => {
    setBusinessConfig((current) => ({
      ...current,
      supportTickets: [
        {
          id: `support-${Date.now()}`,
          title,
          priority: current.subscription.activePlan === "pro" ? "Priority" : "Standard",
          status: "Open",
          createdAt: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        },
        ...(current.supportTickets ?? []),
      ],
    }));
    writeAuditLog("Support ticket opened", `${title} was added to the support queue.`);
    showNotice("Support ticket logged.");
  };

  const exportFile = (filename, payload) => {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  const handleExportClinicData = () => {
    exportFile("clinic-snapshot.json", store.clinicStore);
    writeAuditLog("Clinic snapshot exported", "A JSON backup of the clinic snapshot was exported.");
    showNotice("Clinic snapshot exported.");
  };

  const handleExportBusinessData = () => {
    exportFile("business-console.json", businessConfig);
    writeAuditLog("Business console exported", "Business configuration was exported.");
    showNotice("Business configuration exported.");
  };

  const handleCreateAppointment = () => {
    if (!permissions.canManageAppointments) {
      showNotice("Your role does not have access to schedule appointments.");
      return;
    }

    openCreateAppointment();
  };

  const handleEditAppointment = (appointment) => {
    if (!permissions.canManageAppointments) {
      showNotice("Your role does not have access to edit appointments.");
      return;
    }

    openEditAppointment(appointment);
  };

  if (authStatus === "checking") {
    return (
      <div className="auth-shell">
        <section className="auth-card">
          <div className="auth-kicker">HDB Clinic Workspace</div>
          <h1 className="auth-title">Checking your session</h1>
          <p className="auth-copy">Connecting to the clinic API and restoring your workspace.</p>
        </section>
      </div>
    );
  }

  if (authStatus !== "authenticated" || !currentUser) {
    return <AuthScreen authError={authError} onRefresh={bootstrapApp} onSignIn={signInUser} />;
  }

  return (
    <>
      <div className="app">
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <Sidebar currentUser={currentUser} onSignOut={signOutUser} />
        <div className="main">
          <main className="content" id="main-content">
            <Topbar
              currentUser={currentUser}
              permissions={permissions}
              patients={patients}
              searchResults={filteredPatients}
              searchValue={searchValue}
              onPatientSelect={openPatient}
              onSearchChange={setSearchValue}
              onStartNewPatient={handleCreatePatient}
            />
            <div aria-live="polite" className={`sync-strip ${storeStatus}`} role="status">
              <span className="sync-dot" />
              <span>
                {storeStatus === "saving" ? "Saving to clinic API..." : null}
                {storeStatus === "syncing" ? "Syncing clinic data..." : null}
                {storeStatus === "error" ? "Clinic API unavailable. Check the backend connection or switch to local seeded data." : null}
                {storeStatus === "ready" ? `Clinic API connected${lastSyncedLabel ? ` | Last sync ${lastSyncedLabel}` : ""}` : null}
                {storeStatus === "idle" ? "Preparing clinic workspace..." : null}
              </span>
            </div>
            {actionNotice ? (
              <div aria-live="polite" className="notice-strip" role="status">
                {actionNotice}
              </div>
            ) : null}
            {activeSession ? (
              <section className="session-strip" aria-live="polite">
                <div>
                  <div className="session-kicker">Active Session</div>
                  <div className="session-title">{activeSession.patientName}</div>
                  <div className="session-meta">
                    {activeSession.sessionDate ? `${activeSession.sessionDate} | ` : ""}Started {activeSession.startedAt} | {activeSession.chair}{activeSession.clinicianName ? ` | ${activeSession.clinicianName}` : ""}
                  </div>
                  {sessionEvents.length ? (
                    <div className="session-log">
                      {sessionEvents.map((event, index) => (
                        <div className="session-log-item" key={event.id ?? `${event.label}-${event.time}-${index}`}>
                          <span>{event.label}</span>
                          <span>{event.time}</span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div className="action-row">
                  <button className="btn btn-sm" onClick={() => openPatient(activeSession.patientKey)} type="button">
                    Reopen Patient
                  </button>
                  {permissions.canManageSessions ? (
                    <button className="btn btn-sm btn-primary" onClick={endSession} type="button">
                      End Session
                    </button>
                  ) : null}
                </div>
              </section>
            ) : null}
            {isInitialLoading ? (
              <section className="panel-card loading-panel" aria-busy="true">
                <div className="loading-heading">Loading clinic workspace</div>
                <p className="loading-copy">Pulling patients, appointments, and team updates from the clinic API.</p>
              </section>
            ) : null}
            {!isInitialLoading ? (
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route
                  path="/dashboard"
                  element={
                    permissions.role === "RECEPTIONIST" ? (
                      <FrontDeskWorkspace
                        activeDateLabel={scheduleDateLabel}
                        activeFilter={chairFilter}
                        appointments={appointments}
                        onChangeFilter={setChairFilter}
                        onChangeDateRange={(direction) => changeScheduleDay(direction === "prev" ? -1 : 1)}
                        onOpenBilling={() => navigate("/billing")}
                        onOpenCalendar={() => navigate("/calendar")}
                        onOpenPatient={openPatient}
                        onOpenPatients={() => navigate("/patients")}
                        patients={patients}
                      />
                    ) : (
                      <>
                        <MetricGrid activeDateLabel={scheduleDateLabel} appointments={appointments} messages={messages} patients={patients} />
                        <div className="overview-shell">
                          <ScheduleSection
                            activeDateLabel={scheduleDateLabel}
                            activeFilter={chairFilter}
                            appointments={appointments}
                            onChangeFilter={setChairFilter}
                            onChangeDateRange={(direction) => changeScheduleDay(direction === "prev" ? -1 : 1)}
                            onOpenPatient={handleOpenPatientFromSchedule}
                          />
                          <AlertsSection activeDateLabel={scheduleDateLabel} appointments={appointments} patients={patients} />
                        </div>
                        {selectedPatient ? (
                          <PatientPanel
                            activeTab={activeTab}
                            detailTooth={detailTooth}
                            noteDraft={noteDraft}
                            onAddPlanItem={handleAddPlanItem}
                            onChangeTab={setActiveTab}
                            onCloseDetail={() => setDetailTooth(null)}
                            onDeleteNote={handleDeleteClinicalNote}
                            onEditNote={handleEditClinicalNote}
                            onNextPatient={() => selectRelativePatient(1)}
                            onNoteDraftChange={(value) =>
                              setNoteDrafts((current) => ({
                                ...current,
                                [selectedPatientKey]: value,
                              }))
                            }
                            onPrevPatient={() => selectRelativePatient(-1)}
                            onPrintStatement={handlePrintStatement}
                            onQuickAction={(target) => {
                              if (["dashboard", "patients", "calendar", "images", "billing", "messages", "reports", "business"].includes(target)) {
                                navigate(target === "dashboard" ? "/" : `/${target}`);
                                return;
                              }
                              setActiveTab(target);
                            }}
                            onRecordPayment={handleRecordPayment}
                            onRequestAddChartNote={openNotesFromChart}
                            onSaveNote={handleSaveClinicalNote}
                            onSelectTooth={setDetailTooth}
                            onSendInvoice={handleSendInvoice}
                            onUpdateBillingStatus={handleUpdateBillingStatus}
                            onUpdateChartFinding={handleUpdateChartFinding}
                            onUpdateLabStatus={handleUpdateLabStatus}
                            onUpdatePlanItem={handleUpdatePlanItem}
                            onUploadLabFile={handleUploadLabFile}
                            onVoiceDictation={handleVoiceDictation}
                            patient={{ ...selectedPatient, notes: selectedPatientNotes }}
                            permissions={permissions}
                          />
                        ) : (
                          <EmptyClinicState
                            onCreateAppointment={permissions.canManageAppointments ? handleCreateAppointment : null}
                            onCreatePatient={permissions.canManagePatients ? handleCreatePatient : null}
                          />
                        )}
                      </>
                    )
                  }
                />
                <Route
                  path="/patients"
                  element={
                    <PatientsPage
                      canEditPatients={permissions.canManagePatients}
                      canDeletePatients={permissions.canDeletePatients}
                      canManageSessions={permissions.canManageSessions}
                      isBusy={isBusy}
                      onDeletePatient={handleDeletePatient}
                      onEditPatient={handleEditPatient}
                      onOpenPatientImages={(patientKey) => {
                        if (patientKey) openPatient(patientKey);
                        setActiveTab("images");
                        navigate("/");
                      }}
                      onSearchChange={setPatientSearch}
                      onSelectPatient={openPatient}
                      onStartSession={startSession}
                      patientSearch={patientSearch}
                      patients={patients}
                      selectedPatient={selectedPatient}
                      selectedPatientKey={selectedPatientKey}
                    />
                  }
                />
                <Route
                  path="/calendar"
                  element={
                    <CalendarPage
                      appointments={appointments}
                      canManageAppointments={permissions.canManageAppointments}
                      onCancelAppointment={handleCancelAppointment}
                      onCreateAppointment={handleCreateAppointment}
                      onEditAppointment={handleEditAppointment}
                      onSelectPatient={handleOpenPatientFromSchedule}
                      patientsById={patientsById}
                    />
                  }
                />
                <Route
                  path="/images"
                  element={permissions.canViewImages ? <ImagesPage patient={selectedPatient} /> : <Navigate to="/dashboard" replace />}
                />
                <Route
                  path="/billing"
                  element={permissions.canViewBilling ? <BillingPage patients={patients} /> : <Navigate to="/dashboard" replace />}
                />
                <Route
                  path="/reports"
                  element={
                    ["ADMIN", "DENTIST"].includes(permissions.role) ? (
                      <ReportsPage appointments={appointments} businessConfig={businessConfig} messages={messages} patients={patients} />
                    ) : <Navigate to="/dashboard" replace />
                  }
                />
                <Route
                  path="/business"
                  element={
                    ["ADMIN", "DENTIST"].includes(permissions.role) ? (
                      <BusinessPage
                        businessConfig={businessConfig}
                        communications={communications}
                        communicationsStatus={communicationsStatus}
                        currentUser={currentUser}
                        onAddBranch={handleAddBranch}
                        onAddClaim={handleAddClaim}
                        onAddCustomRole={handleAddCustomRole}
                        onAddSupportTicket={handleAddSupportTicket}
                        onExportBusinessData={handleExportBusinessData}
                        onExportClinicData={handleExportClinicData}
                        onQueueReminders={handleQueueReminders}
                        onRefreshCommunications={refreshCommunications}
                        onRemoveBranch={handleRemoveBranch}
                        onRemoveCustomRole={handleRemoveCustomRole}
                        onSendCommunication={handleSendCommunication}
                        onToggleAddon={handleToggleAddon}
                        onToggleOnboardingItem={handleToggleOnboardingItem}
                        onUpdateBranding={handleUpdateBranding}
                        onUpdateClaimStatus={handleUpdateClaimStatus}
                        onUpdateIntegrations={handleUpdateIntegrations}
                        onUpdateSubscription={handleUpdateSubscription}
                        patients={patients}
                      />
                    ) : <Navigate to="/dashboard" replace />
                  }
                />
                <Route
                  path="/messages"
                  element={
                    <MessagesPage
                      draft={messageDraft}
                      messages={messages}
                      onChangeDraft={setMessageDraft}
                      onSend={sendMessage}
                      isBusy={isBusy}
                    />
                  }
                />
              </Routes>
            ) : null}
          </main>
          {selectedPatient ? (
            <RightPanel
              activeSession={activeSession}
              currentUser={currentUser}
              isBusy={isBusy}
              messageDraft={messageDraft}
              messages={messages}
              onChangeMessageDraft={setMessageDraft}
              onCloseDetail={() => setRightPanelTooth(null)}
              onEndSession={endSession}
              onOpenFullChart={() => {
                navigate("/");
                setActiveTab("chart");
              }}
              onOpenPatientWorkspace={openPatientWorkspace}
              onSelectTooth={setRightPanelTooth}
              onSendMessage={sendMessage}
              onStartSession={startSession}
              patient={selectedPatient}
              permissions={permissions}
              selectedTooth={rightPanelTooth}
              sessionEvents={sessionEvents}
            />
          ) : null}
        </div>
      </div>
      {isPatientModalOpen ? (
        <PatientFormModal
          isBusy={isBusy}
          errors={patientFormErrors}
          form={patientForm}
          mode={patientModalMode}
          onChange={updatePatientForm}
          onClose={() => setIsPatientModalOpen(false)}
          onDelete={patientModalMode === "edit" && permissions.canDeletePatients ? handleDeletePatient : null}
          onSubmit={submitPatientForm}
        />
      ) : null}
      {isAppointmentModalOpen ? (
        <AppointmentFormModal
          isBusy={isBusy}
          errors={appointmentFormErrors}
          form={appointmentForm}
          mode={appointmentModalMode}
          onChange={updateAppointmentForm}
          onClose={() => setIsAppointmentModalOpen(false)}
          onSubmit={submitAppointmentForm}
          patients={patients}
        />
      ) : null}
    </>
  );
}

function AuthScreen({ authError, onRefresh, onSignIn }) {
  const showDemoUsers = import.meta.env.MODE === "test" || import.meta.env.VITE_USE_LOCAL_STORE === "true";
  const [form, setForm] = useState({
    email: showDemoUsers ? "admin@hdb.local" : "",
    password: showDemoUsers ? "admin123" : "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const demoUsers = [
    { label: "Admin", email: "admin@hdb.local", password: "admin123", role: "Full access" },
    { label: "Dentist", email: "dentist@hdb.local", password: "dentist123", role: "Clinical access" },
    { label: "Front Desk", email: "frontdesk@hdb.local", password: "frontdesk123", role: "Reception access" },
  ];

  const submit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    await onSignIn(form);
    setIsSubmitting(false);
  };

  return (
    <div className="auth-shell">
      <section className="auth-card">
        <div className="auth-kicker">HDB Clinic Workspace</div>
        <h1 className="auth-title">Sign in to your dashboard</h1>
        <p className="auth-copy">We added role-based access so each team member lands in the right workspace with the right actions.</p>
        <form className="auth-form" onSubmit={submit}>
          <label>
            Work Email
            <input
              autoComplete="username"
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              type="email"
              value={form.email}
            />
          </label>
          <label>
            Password
            <input
              autoComplete="current-password"
              onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
              type="password"
              value={form.password}
            />
          </label>
          {authError ? <div className="auth-error">{authError}</div> : null}
          <div className="auth-actions">
            <button className="btn" onClick={onRefresh} type="button">
              Refresh Session
            </button>
            <button className="btn btn-primary" disabled={isSubmitting} type="submit">
              {isSubmitting ? "Signing in..." : "Sign In"}
            </button>
          </div>
        </form>
        {showDemoUsers ? (
          <div className="auth-demo-grid">
            {demoUsers.map((user) => (
              <button
                className="auth-demo-card"
                key={user.email}
                onClick={() => setForm({ email: user.email, password: user.password })}
                type="button"
              >
                <strong>{user.label}</strong>
                <span>{user.email}</span>
                <span>{user.role}</span>
              </button>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}

function EmptyClinicState({ onCreateAppointment, onCreatePatient }) {
  return (
    <section className="panel-card">
      <div className="panel-head">
        <div>
          <h3>Clinic Setup Ready</h3>
          <p>No patient records are loaded yet. Add your first patient to start using the dashboard safely.</p>
        </div>
      </div>
      <div className="stack-list">
        <div className="mini-card">Patient charts, imaging, and billing panels will activate once a patient record exists.</div>
        <div className="mini-card">Appointments should only be scheduled after the patient directory has been created.</div>
      </div>
      <div className="action-row" style={{ marginTop: 12 }}>
        {onCreatePatient ? <button className="btn btn-primary" onClick={onCreatePatient} type="button">Create First Patient</button> : null}
        {onCreateAppointment ? <button className="btn" onClick={onCreateAppointment} type="button">Open Appointment Form</button> : null}
      </div>
    </section>
  );
}

function FrontDeskWorkspace({
  activeDateLabel,
  activeFilter,
  appointments,
  onChangeDateRange,
  onChangeFilter,
  onOpenBilling,
  onOpenCalendar,
  onOpenPatient,
  onOpenPatients,
  patients,
}) {
  const visibleAppointments = appointments.filter((appointment) => {
    if (appointment.dateLabel !== activeDateLabel) return false;
    if (activeFilter === "All Chairs") return true;
    return appointment.chair === activeFilter;
  });
  const pendingConsentCount = visibleAppointments.filter((appointment) => appointment.status === "Needs Consent").length;
  const checkedInCount = visibleAppointments.filter((appointment) => appointment.status === "Checked In").length;
  const outstandingTotal = patients.reduce((sum, patient) => {
    return sum + parseMoney(patient.billingSummary?.[0]?.value);
  }, 0);
  const outstandingPatients = patients.filter((patient) => parseMoney(patient.billingSummary?.[0]?.value) > 0).length;
  const chairCoverage = new Set(visibleAppointments.map((appointment) => appointment.chair).filter(Boolean)).size;
  const todayAppointments = visibleAppointments.length;
  const attentionPatients = patients.filter((patient) => patient.status === "Attention").slice(0, 4);

  return (
    <>
      <div className="page-hero">
        <div>
          <div className="page-kicker">Front Desk</div>
          <h2 className="page-heading">Schedule, arrivals, and billing follow-up</h2>
          <p className="page-copy">This home view is tuned for reception so the team can manage chair flow and payment conversations quickly.</p>
        </div>
        <div className="action-row">
          <button className="btn" onClick={onOpenPatients} type="button">Patient Registry</button>
          <button className="btn btn-primary" onClick={onOpenCalendar} type="button">Open Full Schedule</button>
        </div>
      </div>
      <div className="metrics">
        <div className="metric-card">
          <div className="metric-label">Chair Flow Today</div>
          <div className="metric-val">{todayAppointments}</div>
          <div className="metric-sub" style={{ color: "var(--teal)" }}>{`${checkedInCount} checked in | ${chairCoverage} chairs active`}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Consent Queue</div>
          <div className="metric-val">{pendingConsentCount}</div>
          <div className="metric-sub" style={{ color: pendingConsentCount ? "var(--amber-d)" : "var(--teal)" }}>
            {pendingConsentCount ? "Treatment cases to clear before chair time" : "Consent complete for active schedule"}
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Payment Follow-up</div>
          <div className="metric-val">{`N${outstandingTotal.toLocaleString("en-US")}`}</div>
          <div className="metric-sub" style={{ color: "var(--red-d)" }}>{`${outstandingPatients} patients with open balances`}</div>
        </div>
      </div>
      <div className="overview-shell">
        <ScheduleSection
          activeDateLabel={activeDateLabel}
          activeFilter={activeFilter}
          appointments={appointments}
                        onChangeFilter={onChangeFilter}
                        onChangeDateRange={onChangeDateRange}
                        onOpenPatient={onOpenPatient}
                      />
        <section className="panel-card">
          <div className="panel-head">
            <div>
              <h3>Reception Priorities</h3>
              <p>Patients and balances to watch this shift</p>
            </div>
          </div>
          <div className="stack-list">
            {attentionPatients.map((patient) => (
              <button className="mini-card" key={patient.id} onClick={() => onOpenPatient(patient.key)} type="button">
                <strong>{patient.name}</strong>
                <span>{`ID #${patient.patientId} | ${patient.chair}`}</span>
                <span>{`Outstanding: ${patient.billingSummary?.[0]?.value ?? "N0"}`}</span>
              </button>
            ))}
            {!attentionPatients.length ? <div className="empty-state">No urgent reception follow-ups right now.</div> : null}
          </div>
          <div className="action-row" style={{ marginTop: 12 }}>
            <button className="btn" onClick={onOpenPatients} type="button">Open Patients</button>
            <button className="btn btn-primary" onClick={onOpenBilling} type="button">Open Billing</button>
          </div>
        </section>
      </div>
    </>
  );
}

function formatScheduleDateLabel(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
}

function parseMoney(value) {
  return Number(String(value ?? "0").replace(/[^0-9.-]+/g, "")) || 0;
}

export default App;
