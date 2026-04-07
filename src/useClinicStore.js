import { create } from "zustand";
import {
  createAppointment,
  createClinicalNote,
  deleteAppointment,
  deleteClinicalNote,
  deletePatient,
  fetchCurrentUser,
  createMessage,
  createPatient,
  fetchClinicStore,
  saveActiveSession,
  signIn,
  signOut,
  uploadImagingStudy,
  updateAppointment,
  updatePatient,
} from "./clinicApi";
import { createAppointmentRecord, createPatientRecord, loadClinicStore } from "./clinicStore";
import { chartPathologyOptions } from "./dashboardData";

const INITIAL_STORE = loadClinicStore();
const STORAGE_KEY = "hdb-react-dashboard-state";

export const useClinicStore = create((set, get) => ({
  // --- UI STATE ---
  theme: "light",
  micSensitivity: 75,
  activeNav: "dashboard",
  activeTab: "overview",
  selectedPatientKey: INITIAL_STORE.patients?.[0]?.key ?? "",
  searchValue: "",
  patientSearch: "",
  noteDrafts: {},
  messageDraft: "",
  chairFilter: "All Chairs",
  scheduleDayOffset: 0,
  detailTooth: null,
  rightPanelTooth: null,
  isPatientModalOpen: false,
  patientModalMode: "create",
  patientForm: emptyPatientForm(),
  patientFormErrors: {},
  isAppointmentModalOpen: false,
  appointmentForm: emptyAppointmentForm(INITIAL_STORE.patients?.[0]?.id ?? ""),
  appointmentFormErrors: {},
  appointmentModalMode: "create",
  activeAppointmentId: null,

  // --- API STATE ---
  clinicStore: loadClinicStore(),
  storeStatus: "idle",
  lastSyncedAt: null,
  currentUser: null,
  authStatus: "checking",
  authError: "",

  // --- ACTIONS ---
  bootstrapApp: async () => {
    try {
      set({
        authStatus: "checking",
        authError: "",
        storeStatus: "idle",
        clinicStore: loadClinicStore(),
      });
      const auth = await fetchCurrentUser();

      if (!auth.user) {
        set({ currentUser: null, authStatus: "unauthenticated", storeStatus: "idle" });
        return;
      }

      set({ currentUser: auth.user, authStatus: "authenticated", storeStatus: "syncing" });
      const store = await fetchClinicStore();
      set({
        clinicStore: store,
        selectedPatientKey: resolveSelectedPatientKey(store, get().selectedPatientKey),
        appointmentForm: {
          ...get().appointmentForm,
          patientId: resolveSelectedPatientId(store, get().appointmentForm.patientId),
        },
        lastSyncedAt: new Date(),
        storeStatus: "ready",
      });
    } catch {
      set({ authStatus: "unauthenticated", currentUser: null, storeStatus: "idle" });
    }
  },

  hydrateStore: async () => {
    const state = get();
    if (!state.currentUser) return;

    try {
      set({ storeStatus: "syncing" });
      const store = await fetchClinicStore();
      set({
        clinicStore: store,
        selectedPatientKey: resolveSelectedPatientKey(store, get().selectedPatientKey),
        appointmentForm: {
          ...get().appointmentForm,
          patientId: resolveSelectedPatientId(store, get().appointmentForm.patientId),
        },
        lastSyncedAt: new Date(),
        storeStatus: "ready",
      });
    } catch {
      set({ storeStatus: "error" });
    }
  },

  signInUser: async ({ email, password }) => {
    try {
      set({ authStatus: "checking", authError: "" });
      const auth = await signIn({ email, password });
      set({ currentUser: auth.user, authStatus: "authenticated", storeStatus: "syncing" });

      const store = await fetchClinicStore();
      set({
        clinicStore: store,
        selectedPatientKey: resolveSelectedPatientKey(store, get().selectedPatientKey),
        appointmentForm: {
          ...get().appointmentForm,
          patientId: resolveSelectedPatientId(store, get().appointmentForm.patientId),
        },
        lastSyncedAt: new Date(),
        storeStatus: "ready",
        authError: "",
      });
      return true;
    } catch (error) {
      set({
        currentUser: null,
        authStatus: "unauthenticated",
        authError: error?.message ?? "Unable to sign in.",
        storeStatus: "idle",
      });
      return false;
    }
  },

  signOutUser: async () => {
    try {
      await signOut();
    } catch {
      // Clear the local session state even if the server session is already gone.
    }

    set({
      clinicStore: loadClinicStore(),
      currentUser: null,
      authStatus: "unauthenticated",
      authError: "",
      storeStatus: "idle",
      lastSyncedAt: null,
      activeTab: "overview",
      selectedPatientKey: loadClinicStore().patients?.[0]?.key ?? "",
      searchValue: "",
      patientSearch: "",
      noteDrafts: {},
      messageDraft: "",
      detailTooth: null,
      rightPanelTooth: null,
      isPatientModalOpen: false,
      isAppointmentModalOpen: false,
      appointmentForm: emptyAppointmentForm(loadClinicStore().patients?.[0]?.id ?? ""),
    });
  },

  syncAppointmentPatient: (patientId) => {
    const state = get();
    if (!patientId || state.isAppointmentModalOpen) return;
    set({ appointmentForm: { ...state.appointmentForm, patientId } });
  },

  openPatient: (patientIdentifier) => {
    const state = get();
    const patients = state.clinicStore.patients || [];
    const patientKeysById = Object.fromEntries(patients.map((p) => [p.id, p.key]));
    const patientKey = patientKeysById[patientIdentifier] ?? patientIdentifier;
    if (!patientKey) return;

    set({
      selectedPatientKey: patientKey,
      activeTab: "overview",
      searchValue: "",
      detailTooth: null,
      rightPanelTooth: null,
    });
  },

  selectRelativePatient: (direction) => {
    const state = get();
    const patients = state.clinicStore.patients || [];
    if (!patients.length) return;
    const patientIndex = patients.findIndex((p) => p.key === state.selectedPatientKey);
    const nextIndex = (patientIndex + direction + patients.length) % patients.length;
    get().openPatient(patients[nextIndex].key);
  },

  saveClinicalNote: async () => {
    const state = get();
    const noteDraft = state.noteDrafts[state.selectedPatientKey] ?? "";
    const trimmed = noteDraft.trim();
    if (!trimmed) return false;

    const selectedPatient = (state.clinicStore.patients || []).find((p) => p.key === state.selectedPatientKey);
    if (!selectedPatient) return false;

    const newNote = {
      title: `Clinical Note - ${state.currentUser?.name ?? "Staff"}`,
      date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      tone: "var(--blue)",
      textColor: "var(--blue-d)",
      body: trimmed,
    };

    set({ noteDrafts: { ...state.noteDrafts, [state.selectedPatientKey]: "" } });

    try {
      set({ storeStatus: "saving" });
      let store = await createClinicalNote(selectedPatient.id, newNote);
      const activeSession = store.activeSession;
      const refreshedPatient = (store.patients || []).find((patient) => patient.id === selectedPatient.id);
      const savedNote = refreshedPatient?.notes?.[0];

      if (activeSession?.patientId === selectedPatient.id && refreshedPatient && savedNote) {
        const nextPatient = mergeSessionIntoPatientRecord(refreshedPatient, activeSession, {
          appendedNote: savedNote,
        });

        if (!sameClinicalRecords(refreshedPatient.clinicalRecords, nextPatient.clinicalRecords)) {
          store = await updatePatient(selectedPatient.id, nextPatient);
        }
      }

      set({ clinicStore: store, lastSyncedAt: new Date(), storeStatus: "ready", activeTab: "notes" });
      return true;
    } catch {
      set({
        noteDrafts: { ...state.noteDrafts, [state.selectedPatientKey]: trimmed },
        storeStatus: "error",
      });
      return false;
    }
  },

  updateClinicalNote: async (noteRef, body) => {
    const trimmed = String(body ?? "").trim();
    if (!noteRef || !trimmed) return false;

    return get().updateSelectedPatientRecord((patient) => ({
      ...patient,
      notes: (patient.notes ?? []).map((note) =>
        matchesNote(note, noteRef)
          ? {
              ...note,
              body: trimmed,
              date: `${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} (edited)`,
            }
          : note,
      ),
    }));
  },

  removeClinicalNote: async (noteRef) => {
    const state = get();
    const selectedPatient = (state.clinicStore.patients || []).find((p) => p.key === state.selectedPatientKey);
    if (!selectedPatient || !noteRef) return false;

    if (typeof noteRef === "object" && !noteRef.id) {
      return get().updateSelectedPatientRecord((patient) => ({
        ...patient,
        notes: (patient.notes ?? []).filter((note) => !matchesNote(note, noteRef)),
      }));
    }

    try {
      set({ storeStatus: "saving" });
      const store = await deleteClinicalNote(selectedPatient.id, typeof noteRef === "object" ? noteRef.id : noteRef);
      set({ clinicStore: store, lastSyncedAt: new Date(), storeStatus: "ready" });
      return true;
    } catch {
      set({ storeStatus: "error" });
      return false;
    }
  },

  sendMessage: async () => {
    const state = get();
    const trimmed = state.messageDraft.trim();
    if (!trimmed) return;

    const message = {
      id: `msg-${Date.now()}`,
      time: new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
      from: "You",
      text: trimmed,
      highlight: true,
    };

    set({ messageDraft: "" });

    try {
      set({ storeStatus: "saving" });
      const store = await createMessage(message);
      set({ clinicStore: store, lastSyncedAt: new Date(), storeStatus: "ready" });
    } catch {
      set({ messageDraft: trimmed, storeStatus: "error" });
    }
  },

  updatePatientForm: (field, value) => {
    set((state) => ({
      patientForm: { ...state.patientForm, [field]: value },
      patientFormErrors: { ...state.patientFormErrors, [field]: "" },
    }));
  },

  updateAppointmentForm: (field, value) => {
    set((state) => ({
      appointmentForm: { ...state.appointmentForm, [field]: value },
      appointmentFormErrors: { ...state.appointmentFormErrors, [field]: "" },
    }));
  },

  openCreatePatient: () => {
    const state = get();
    const selectedPatient = (state.clinicStore.patients || []).find((p) => p.key === state.selectedPatientKey);
    set({
      activeNav: "patients",
      isPatientModalOpen: true,
      patientModalMode: "create",
      patientForm: emptyPatientForm(selectedPatient),
      patientFormErrors: {},
    });
  },

  openEditPatient: () => {
    const state = get();
    const selectedPatient = (state.clinicStore.patients || []).find((p) => p.key === state.selectedPatientKey);
    if (!selectedPatient) return;
    set({
      activeNav: "patients",
      isPatientModalOpen: true,
      patientModalMode: "edit",
      patientForm: {
        name: selectedPatient.name,
        gender: selectedPatient.gender,
        age: selectedPatient.age,
        patientId: selectedPatient.patientId,
        chair: selectedPatient.chair,
        time: selectedPatient.time,
        phone: selectedPatient.phone,
        email: selectedPatient.email,
        location: selectedPatient.location,
        flags: selectedPatient.flags.join(", "),
        reminders: selectedPatient.reminders.join(", "),
      },
      patientFormErrors: {},
    });
  },

  deleteSelectedPatient: async () => {
    const state = get();
    const selectedPatient = (state.clinicStore.patients || []).find((p) => p.key === state.selectedPatientKey);
    if (!selectedPatient) return false;
    if (state.clinicStore.activeSession?.patientId === selectedPatient.id) return false;

    try {
      set({ storeStatus: "saving" });
      const store = await deletePatient(selectedPatient.id);
      set({
        clinicStore: store,
        selectedPatientKey: resolveSelectedPatientKey(store, ""),
        detailTooth: null,
        rightPanelTooth: null,
        activeTab: "overview",
        isPatientModalOpen: false,
        patientFormErrors: {},
        lastSyncedAt: new Date(),
        storeStatus: "ready",
      });
      return true;
    } catch {
      set({ storeStatus: "error" });
      return false;
    }
  },

  submitPatientForm: async () => {
    const state = get();
    const patients = state.clinicStore.patients || [];
    const selectedPatient = patients.find((p) => p.key === state.selectedPatientKey);

    const errors = validatePatientForm(state.patientForm, {
      patients,
      currentPatientId: state.patientModalMode === "edit" ? selectedPatient?.id : null,
    });

    if (Object.keys(errors).length) {
      set({ patientFormErrors: errors });
      return;
    }

    try {
      set({ storeStatus: "saving" });

      if (state.patientModalMode === "edit" && selectedPatient) {
        const nextPatient = {
          ...selectedPatient,
          ...createPatientRecord(state.patientForm),
          id: selectedPatient.id,
          key: selectedPatient.key,
          status: selectedPatient.status,
          color: selectedPatient.color,
          visits: selectedPatient.visits,
          plan: selectedPatient.plan,
          estimate: selectedPatient.estimate,
          insuranceCover: selectedPatient.insuranceCover,
          billingSummary: selectedPatient.billingSummary,
          billingRows: selectedPatient.billingRows,
          notes: selectedPatient.notes,
          chartDetails: selectedPatient.chartDetails,
          labFiles: selectedPatient.labFiles,
        };

        const store = await updatePatient(selectedPatient.id, nextPatient);
        set({ clinicStore: store, isPatientModalOpen: false, patientFormErrors: {} });
      } else {
        const record = createPatientRecord(state.patientForm);
        const store = await createPatient(record);
        set({ clinicStore: store, isPatientModalOpen: false, patientFormErrors: {}, selectedPatientKey: record.key });
      }

      set({ lastSyncedAt: new Date(), storeStatus: "ready" });
    } catch (error) {
      const message = String(error?.message ?? "");
      if (message.includes("patientId")) {
        set({ patientFormErrors: { patientId: "That patient ID already exists. Use a different one." } });
      } else if (message.includes("key")) {
        set({ patientFormErrors: { name: "That patient record key already exists. Try adjusting the name or patient ID." } });
      }
      set({ storeStatus: "error" });
    }
  },

  openCreateAppointment: () => {
    const state = get();
    const selectedPatient = (state.clinicStore.patients || []).find((p) => p.key === state.selectedPatientKey);
    set({
      activeNav: "calendar",
      isAppointmentModalOpen: true,
      appointmentModalMode: "create",
      activeAppointmentId: null,
      appointmentForm: emptyAppointmentForm(selectedPatient?.id ?? state.clinicStore.patients?.[0]?.id ?? ""),
      appointmentFormErrors: {},
    });
  },

  openEditAppointment: (appointment) => {
    if (!appointment) return;
    set({
      activeNav: "calendar",
      isAppointmentModalOpen: true,
      appointmentModalMode: "edit",
      activeAppointmentId: appointment.id,
      appointmentForm: {
        patientId: appointment.patientId,
        chair: appointment.chair,
        type: appointment.type,
        procedure: appointment.procedure,
        time: appointment.time,
        dateLabel: appointment.dateLabel,
        status: appointment.status,
      },
      appointmentFormErrors: {},
    });
  },

  submitAppointmentForm: async () => {
    const state = get();
    const errors = validateAppointmentForm(state.appointmentForm);
    if (Object.keys(errors).length) {
      set({ appointmentFormErrors: errors });
      return;
    }

    const patients = state.clinicStore.patients || [];
    const patientsById = Object.fromEntries(patients.map((p) => [p.id, p]));
    let patient = patientsById[state.appointmentForm.patientId];

    if (state.appointmentForm.patientMode !== "new" && !patient) {
      set({ appointmentFormErrors: { patientId: "Select a valid patient." } });
      return;
    }

    try {
      set({ storeStatus: "saving" });
      let store;
      let selectedPatientKey = state.selectedPatientKey;

      if (state.appointmentModalMode === "create" && state.appointmentForm.patientMode === "new") {
        const createdPatient = createPatientRecord({
          name: state.appointmentForm.newPatientName,
          gender: "",
          age: "",
          patientId: state.appointmentForm.newPatientId,
          chair: state.appointmentForm.chair,
          time: state.appointmentForm.time,
          phone: state.appointmentForm.newPatientPhone,
          email: state.appointmentForm.newPatientEmail.trim() || `${state.appointmentForm.newPatientId.trim().toLowerCase()}@pending.local`,
          location: "",
          flags: "New patient",
          reminders: "Appointment booked from schedule",
        });

        store = await createPatient(createdPatient);
        patient = createdPatient;
        selectedPatientKey = createdPatient.key;
      }

      if (state.appointmentModalMode === "edit" && state.activeAppointmentId) {
        const currentAppointment = (state.clinicStore.appointments || []).find(
          (appointment) => appointment.id === state.activeAppointmentId,
        );
        const nextAppointment = {
          ...currentAppointment,
          patientId: state.appointmentForm.patientId,
          patientName: patient.name,
          chair: state.appointmentForm.chair,
          type: state.appointmentForm.type,
          procedure: state.appointmentForm.procedure.trim(),
          time: state.appointmentForm.time.trim(),
          dateLabel: state.appointmentForm.dateLabel.trim(),
          status: state.appointmentForm.status,
          height: currentAppointment?.height ?? 56,
        };
        store = await updateAppointment(state.activeAppointmentId, nextAppointment);
      } else {
        const effectiveForm =
          state.appointmentForm.patientMode === "new"
            ? { ...state.appointmentForm, patientId: patient.id }
            : state.appointmentForm;
        const record = createAppointmentRecord(effectiveForm, patient.name);
        store = await createAppointment(record);
      }

      set({
        clinicStore: store,
        isAppointmentModalOpen: false,
        appointmentModalMode: "create",
        activeAppointmentId: null,
        appointmentFormErrors: {},
        selectedPatientKey,
        lastSyncedAt: new Date(),
        storeStatus: "ready",
      });
    } catch {
      set({ storeStatus: "error" });
    }
  },

  cancelAppointment: async (appointmentId) => {
    if (!appointmentId) return false;

    try {
      set({ storeStatus: "saving" });
      const store = await deleteAppointment(appointmentId);
      set({ clinicStore: store, lastSyncedAt: new Date(), storeStatus: "ready" });
      return true;
    } catch {
      set({ storeStatus: "error" });
      return false;
    }
  },

  persistActiveSession: async (nextSession) => {
    const state = get();
    const patients = state.clinicStore.patients || [];
    const patientKeysById = Object.fromEntries(patients.map((p) => [p.id, p.key]));
    const selectedPatient = patients.find((p) => p.key === state.selectedPatientKey);

    const normalizedSession = nextSession
      ? createSessionPayload(nextSession, { patients, patientKeysById, selectedPatient })
      : null;

    if (nextSession && !normalizedSession) {
      set({ storeStatus: "error" });
      return;
    }

    try {
      set({ storeStatus: "saving" });
      const currentActiveSession = state.clinicStore.activeSession;
      const isContinuingCurrentRecord =
        currentActiveSession &&
        normalizedSession &&
        currentActiveSession.recordId &&
        currentActiveSession.recordId === normalizedSession.recordId;

      if (currentActiveSession && !isContinuingCurrentRecord) {
        const currentPatient = patients.find((patient) => patient.id === currentActiveSession.patientId);
        if (currentPatient) {
          const closedPatient = mergeSessionIntoPatientRecord(
            currentPatient,
            {
              ...currentActiveSession,
              endedAt: new Date().toLocaleTimeString("en-US", {
                hour: "numeric",
                minute: "2-digit",
              }),
              isActive: false,
            },
            { closeRecord: true },
          );

          if (!sameClinicalRecords(currentPatient.clinicalRecords, closedPatient.clinicalRecords)) {
            await updatePatient(currentPatient.id, closedPatient);
          }
        }
      }

      if (normalizedSession) {
        const targetPatient = patients.find(
          (patient) => patient.id === normalizedSession.patientId || patient.key === normalizedSession.patientKey,
        );

        if (targetPatient) {
          const updatedPatient = mergeSessionIntoPatientRecord(targetPatient, normalizedSession, {
            resetWorkingChart: true,
            nextChartDetails: createEmptyVisitChart(),
          });

          if (!sameClinicalRecords(targetPatient.clinicalRecords, updatedPatient.clinicalRecords)) {
            await updatePatient(targetPatient.id, updatedPatient);
          } else if (JSON.stringify(targetPatient.chartDetails ?? {}) !== JSON.stringify(updatedPatient.chartDetails ?? {})) {
            await updatePatient(targetPatient.id, updatedPatient);
          }
        }
      }

      const store = await saveActiveSession(normalizedSession);
      set({ clinicStore: store, lastSyncedAt: new Date(), storeStatus: "ready" });
    } catch {
      set({ storeStatus: "error" });
    }
  },

  updateSelectedPatientRecord: async (updater) => {
    const state = get();
    const selectedPatient = (state.clinicStore.patients || []).find((p) => p.key === state.selectedPatientKey);
    if (!selectedPatient) return false;

    const nextPatient =
      typeof updater === "function"
        ? updater(selectedPatient)
        : { ...selectedPatient, ...updater };

    try {
      set({ storeStatus: "saving" });
      const store = await updatePatient(selectedPatient.id, nextPatient);
      set({ clinicStore: store, lastSyncedAt: new Date(), storeStatus: "ready" });
      return true;
    } catch {
      set({ storeStatus: "error" });
      return false;
    }
  },

  addPlanItem: async (planItem) => {
    const needsLab = Boolean(planItem.requiresLab);
    const nextStatus = needsLab ? "Pending Lab" : planItem.status;
    const nextTone = needsLab ? "pending" : planItem.tone;
    const amount = parseMoney(planItem.cost);
    return get().updateSelectedPatientRecord((patient) => ({
      ...patient,
      plan: [
        {
          ...planItem,
          status: nextStatus,
          tone: nextTone,
        },
        ...(patient.plan ?? []),
      ],
      estimate: formatMoney(parseMoney(patient.estimate) + amount),
      billingSummary: updateBillingSummary(patient.billingSummary, { outstandingDelta: amount }),
      billingRows: [
        {
          description: planItem.procedure,
          date: planItem.date,
          amount: planItem.cost,
          status: "Unpaid",
          tone: "unpaid",
        },
        ...(patient.billingRows ?? []),
      ],
      labFiles: needsLab
        ? [
            {
              label: "LAB",
              title: `${planItem.procedure} - ${planItem.tooth}`,
              sub: `Sent to lab | ${planItem.date}`,
              tone: "pending",
              color: { bg: "var(--purple-l)", text: "var(--purple-d)" },
            },
            ...(patient.labFiles ?? []),
          ]
        : patient.labFiles,
    }));
  },

  updatePlanItem: async (index, status) => {
    return get().updateSelectedPatientRecord((patient) => ({
      ...patient,
      plan: (patient.plan ?? []).map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              status,
              tone: getPlanTone(status),
            }
          : item,
      ),
    }));
  },

  recordPayment: async ({ amount, description }) => {
    const state = get();
    const numericAmount = parseMoney(amount);
    if (numericAmount <= 0) return false;

    return get().updateSelectedPatientRecord((patient) => {
      const paymentRecord = {
        id: `payment-${Date.now()}`,
        description: description.trim() || "Payment received",
        date: new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date()),
        amount: formatMoney(numericAmount),
        status: "Paid",
        tone: "paid",
      };

      let nextPatient = {
        ...patient,
        billingSummary: updateBillingSummary(patient.billingSummary, {
          outstandingDelta: -numericAmount,
          paidDelta: numericAmount,
        }),
        billingRows: [paymentRecord, ...(patient.billingRows ?? [])],
      };

      if (state.clinicStore.activeSession?.patientId === patient.id) {
        nextPatient = mergeSessionIntoPatientRecord(nextPatient, state.clinicStore.activeSession, {
          appendedPayment: paymentRecord,
        });
      }

      return nextPatient;
    });
  },

  updateBillingRowStatus: async (index, status) => {
    return get().updateSelectedPatientRecord((patient) => {
      const targetRow = patient.billingRows?.[index];
      if (!targetRow || targetRow.status === status) return patient;

      const amount = parseMoney(targetRow.amount);
      const nextSummary =
        targetRow.status !== "Paid" && status === "Paid"
          ? updateBillingSummary(patient.billingSummary, { outstandingDelta: -amount, paidDelta: amount })
          : targetRow.status === "Paid" && status !== "Paid"
            ? updateBillingSummary(patient.billingSummary, { outstandingDelta: amount, paidDelta: -amount })
            : patient.billingSummary;

      return {
        ...patient,
        billingSummary: nextSummary,
        billingRows: (patient.billingRows ?? []).map((row, rowIndex) =>
          rowIndex === index
            ? {
                ...row,
                status,
                tone: status === "Paid" ? "paid" : "unpaid",
              }
            : row,
        ),
      };
    });
  },

  addLabFile: async (fileRecord) => {
    return get().updateSelectedPatientRecord((patient) => ({
      ...patient,
      labFiles: [fileRecord, ...(patient.labFiles ?? [])],
    }));
  },

  updateLabFileStatus: async (index, status) => {
    return get().updateSelectedPatientRecord((patient) => ({
      ...patient,
      labFiles: (patient.labFiles ?? []).map((file, fileIndex) =>
        fileIndex === index
          ? {
              ...file,
              tone: status,
              sub: replaceLabStatusLabel(file.sub, status),
            }
          : file,
      ),
      plan: (patient.plan ?? []).map((item) =>
        fileMatchesPlan(item, patient.labFiles?.[index])
          ? {
              ...item,
              status: status === "delivered" ? "Delivered" : status === "ready" ? "Completed" : "Pending Lab",
              tone: status === "delivered" ? "delivered" : status === "ready" ? "completed" : "pending",
            }
          : item,
      ),
    }));
  },

  uploadVisitImaging: async (payload) => {
    try {
      set({ storeStatus: "saving" });
      const store = await uploadImagingStudy(payload);
      set({ clinicStore: store, lastSyncedAt: new Date(), storeStatus: "ready" });
      return true;
    } catch {
      set({ storeStatus: "error" });
      return false;
    }
  },

  updateChartFinding: async (toothNumber, finding) => {
    const state = get();
    return get().updateSelectedPatientRecord((patient) => {
      const nextTeeth = {
        ...(patient.chartDetails?.teeth ?? {}),
      };

      if (!finding || finding === "healthy") {
        delete nextTeeth[toothNumber];
      } else {
        nextTeeth[toothNumber] = finding;
      }

      let nextPatient = {
        ...patient,
        chartDetails: {
          ...(patient.chartDetails ?? {}),
          defaultTooth: toothNumber,
          teeth: nextTeeth,
          summary: summarizeChartFindings(nextTeeth),
          entries: [
            ...(finding && finding !== "healthy"
              ? [{
                  tooth: toothNumber,
                  status: finding,
                  label: `${capitalizeFinding(finding)} recorded on tooth #${toothNumber}`,
                  date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
                }]
              : []),
            ...(patient.chartDetails?.entries ?? []),
          ],
        },
      };

      if (state.clinicStore.activeSession?.patientId === patient.id) {
        nextPatient = mergeSessionIntoPatientRecord(nextPatient, state.clinicStore.activeSession, {
          nextChartDetails: nextPatient.chartDetails,
        });
      }

      return nextPatient;
    });
  },

  checkInAppointment: async (appointmentId) => {
    const state = get();
    const appointment = (state.clinicStore.appointments ?? []).find((item) => item.id === appointmentId);
    if (!appointment || appointment.status === "Checked In") return true;

    try {
      set({ storeStatus: "saving" });
      const store = await updateAppointment(appointmentId, {
        ...appointment,
        status: "Checked In",
      });
      set({ clinicStore: store, lastSyncedAt: new Date(), storeStatus: "ready" });
      return true;
    } catch {
      set({ storeStatus: "error" });
      return false;
    }
  },

  // Basic Setters
  setTheme: (value) => set({ theme: value }),
  setMicSensitivity: (value) => set({ micSensitivity: value }),
  setActiveNav: (value) => set({ activeNav: value }),
  setActiveTab: (value) => set({ activeTab: value }),
  setChairFilter: (value) => set({ chairFilter: value }),
  changeScheduleDay: (delta) => set((state) => ({ scheduleDayOffset: state.scheduleDayOffset + delta })),
  setDetailTooth: (value) => set({ detailTooth: value }),
  setIsAppointmentModalOpen: (isOpen) => set(isOpen ? { isAppointmentModalOpen: true } : {
    isAppointmentModalOpen: false, appointmentModalMode: "create", activeAppointmentId: null, appointmentFormErrors: {}
  }),
  setIsPatientModalOpen: (isOpen) => set(isOpen ? { isPatientModalOpen: true } : {
    isPatientModalOpen: false, patientFormErrors: {}
  }),
  setMessageDraft: (value) => set({ messageDraft: value }),
  setNoteDrafts: (updater) => set((state) => ({
    noteDrafts: typeof updater === "function" ? updater(state.noteDrafts) : updater
  })),
  setPatientSearch: (value) => set({ patientSearch: value }),
  setRightPanelTooth: (value) => set({ rightPanelTooth: value }),
  setSearchValue: (value) => set({ searchValue: value }),
}));

// --- HELPERS ---

function emptyPatientForm(patient) {
  return {
    name: patient?.name ?? "",
    gender: patient?.gender ?? "",
    age: patient?.age ?? "",
    patientId: patient?.patientId ?? "",
    chair: patient?.chair ?? "Chair 1",
    time: patient?.time ?? "8:00 AM",
    phone: patient?.phone ?? "",
    email: patient?.email ?? "",
    location: patient?.location ?? "",
    flags: patient?.flags?.join(", ") ?? "",
    reminders: patient?.reminders?.join(", ") ?? "",
  };
}

function emptyAppointmentForm(patientId) {
  return {
    patientMode: "existing",
    patientId,
    newPatientName: "",
    newPatientId: "",
    newPatientPhone: "",
    newPatientEmail: "",
    chair: "Chair 1",
    type: "check",
    procedure: "",
    time: "2:00 - 2:45",
    dateLabel: formatScheduleDateLabel(0),
    status: "Confirmed",
  };
}

function formatScheduleDateLabel(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
}

function validatePatientForm(form, { patients = [], currentPatientId = null } = {}) {
  const errors = {};
  if (!form.name.trim()) errors.name = "Full name is required.";
  if (!form.patientId.trim()) errors.patientId = "Patient ID is required.";
  if (!form.phone.trim()) errors.phone = "Phone number is required.";
  if (!form.email.trim()) {
    errors.email = "Email is required.";
  } else if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
    errors.email = "Enter a valid email address.";
  }

  const normalizedPatientId = form.patientId.trim().toLowerCase();
  const hasDuplicatePatientId = patients.some(
    (patient) => patient.id !== currentPatientId && patient.patientId.trim().toLowerCase() === normalizedPatientId
  );
  if (normalizedPatientId && hasDuplicatePatientId) {
    errors.patientId = "That patient ID already exists. Use a different one.";
  }
  return errors;
}

function validateAppointmentForm(form) {
  const errors = {};
  if (form.patientMode === "new") {
    if (!form.newPatientName.trim()) errors.newPatientName = "New patient name is required.";
    if (!form.newPatientId.trim()) errors.newPatientId = "New patient ID is required.";
    if (!form.newPatientPhone.trim()) errors.newPatientPhone = "Phone number is required.";
  } else if (!form.patientId) {
    errors.patientId = "Choose a patient.";
  }
  if (!form.procedure.trim()) errors.procedure = "Procedure is required.";
  if (!form.time.trim()) errors.time = "Time is required.";
  if (!form.dateLabel.trim()) errors.dateLabel = "Date label is required.";
  return errors;
}

function createSessionPayload(session, context) {
  const patientByKey = context.patients.find((patient) => patient.key === session.patientKey);
  const resolvedPatientId = session.patientId ?? patientByKey?.id ?? context.selectedPatient?.id ?? "";
  const resolvedPatientKey =
    session.patientKey ??
    context.patientKeysById[resolvedPatientId] ??
    patientByKey?.key ??
    context.selectedPatient?.key ??
    "";
  const patientName = session.patientName ?? patientByKey?.name ?? context.selectedPatient?.name ?? "";
  const chair = session.chair ?? patientByKey?.chair ?? context.selectedPatient?.chair ?? "";
  const startedAt = session.startedAt ?? "";

  if (!resolvedPatientId || !resolvedPatientKey || !patientName || !chair || !startedAt) return null;

  return {
    patientId: resolvedPatientId,
    patientKey: resolvedPatientKey,
    patientName,
    chair,
    startedAt,
    sessionDate: session.sessionDate ?? new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date()),
    clinicianName: session.clinicianName ?? "",
    recordId: session.recordId ?? "",
    endedAt: session.endedAt ?? null,
    isActive: session.isActive ?? true,
    events: (session.events ?? [])
      .map((event) => ({ label: String(event?.label ?? "").trim(), time: String(event?.time ?? "").trim() }))
      .filter((event) => event.label && event.time),
  };
}

function parseMoney(value) {
  return Number(String(value ?? "0").replace(/[^0-9.-]+/g, "")) || 0;
}

function formatMoney(value) {
  return `N${Math.max(0, value).toLocaleString("en-US")}`;
}

function updateBillingSummary(currentSummary = [], { outstandingDelta = 0, paidDelta = 0 }) {
  const [outstanding, paid, insurance] = currentSummary;
  return [
    {
      ...(outstanding ?? { label: "Outstanding", color: "var(--red)" }),
      value: formatMoney(parseMoney(outstanding?.value) + outstandingDelta),
    },
    {
      ...(paid ?? { label: "Paid (YTD)", color: "var(--teal)" }),
      value: formatMoney(parseMoney(paid?.value) + paidDelta),
    },
    {
      ...(insurance ?? { label: "Insurance", color: "var(--blue)" }),
      value: insurance?.value ?? "N0",
    },
  ];
}

function getPlanTone(status) {
  if (status === "Pending Lab") return "pending";
  if (status === "Scheduled") return "scheduled";
  if (status === "Planned") return "planned";
  if (status === "Completed") return "completed";
  if (status === "Delivered") return "delivered";
  if (status === "In Progress") return "inprogress";
  if (status === "Recall") return "recall";
  return "scheduled";
}

function replaceLabStatusLabel(value = "", status) {
  const label = status === "pending" ? "Pending" : status === "delivered" ? "Delivered" : "Ready";
  if (!value) return label;
  if (/(Pending|Delivered|Ready)$/i.test(value)) {
    return value.replace(/(Pending|Delivered|Ready)$/i, label);
  }
  if (/\|\s*[^|]+$/i.test(value)) {
    return value.replace(/\|\s*[^|]+$/i, `| ${label}`);
  }
  return `${value} | ${label}`;
}

function fileMatchesPlan(item, file) {
  if (!item || !file) return false;
  return String(file.title ?? "").toLowerCase() === `${item.procedure} - ${item.tooth}`.toLowerCase();
}

function summarizeChartFindings(teeth = {}) {
  const grouped = Object.entries(teeth).reduce((summary, [tooth, status]) => {
    if (!status || status === "healthy") return summary;
    if (!summary[status]) summary[status] = [];
    summary[status].push(`#${tooth}`);
    return summary;
  }, {});

  const labels = Object.fromEntries(chartPathologyOptions.map((option) => [option.value, option.label]));
  const order = new Map(chartPathologyOptions.map((option, index) => [option.value, index]));
  const rows = Object.entries(grouped).sort((left, right) => (order.get(left[0]) ?? Number.MAX_SAFE_INTEGER) - (order.get(right[0]) ?? Number.MAX_SAFE_INTEGER));
  if (!rows.length) return "No teeth have been charted yet.";
  return rows.map(([status, affectedTeeth]) => `${labels[status] ?? capitalizeFinding(status)} on ${affectedTeeth.join(", ")}`).join(" | ");
}

function capitalizeFinding(value = "") {
  return value
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function matchesNote(note, noteRef) {
  if (!noteRef) return false;
  if (typeof noteRef === "string") return note.id === noteRef;
  if (note.id && noteRef.id) return note.id === noteRef.id;
  return note.title === noteRef.title && note.date === noteRef.date && note.body === noteRef.body;
}

function mergeSessionIntoPatientRecord(patient, session, options = {}) {
  const clinicalRecords = Array.isArray(patient.clinicalRecords) ? [...patient.clinicalRecords] : [];
  const recordId = session.recordId || `record-${patient.id}-${Date.now()}`;
  const createdAt = new Date().toISOString();
  const existingIndex = clinicalRecords.findIndex((record) => record.id === recordId);
  const existingRecord = existingIndex >= 0 ? clinicalRecords[existingIndex] : null;
  const notes = mergeRecordNotes(existingRecord?.notes ?? [], options.appendedNote);
  const nextRecord = {
    id: recordId,
    date: session.sessionDate ?? existingRecord?.date ?? new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date()),
    dateLabel: session.sessionDate ?? existingRecord?.dateLabel ?? "",
    clinicianName: session.clinicianName ?? existingRecord?.clinicianName ?? "Unassigned Doctor",
    startedAt: session.startedAt ?? existingRecord?.startedAt ?? "",
    endedAt: options.closeRecord ? session.endedAt ?? existingRecord?.endedAt ?? "" : session.endedAt ?? existingRecord?.endedAt ?? "",
    isActive: options.closeRecord ? false : session.isActive ?? existingRecord?.isActive ?? true,
    createdAt: existingRecord?.createdAt ?? createdAt,
    notes,
    payments: mergeRecordPayments(existingRecord?.payments ?? [], options.appendedPayment),
    images: mergeRecordImages(existingRecord?.images ?? [], options.appendedImage),
    chartDetails: options.nextChartDetails ?? existingRecord?.chartDetails ?? createEmptyVisitChart(),
    events: (session.events ?? existingRecord?.events ?? []).map((event, index) => ({
      id: event.id ?? `event-${recordId}-${event.label}-${event.time}-${index}`,
      label: event.label,
      time: event.time,
    })),
  };

  if (existingIndex >= 0) {
    clinicalRecords[existingIndex] = nextRecord;
  } else {
    clinicalRecords.unshift(nextRecord);
  }

  return {
    ...patient,
    chartDetails: options.resetWorkingChart ? createEmptyVisitChart() : patient.chartDetails,
    clinicalRecords: clinicalRecords.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
  };
}

function mergeRecordNotes(notes, appendedNote) {
  if (!appendedNote) return notes;
  if (notes.some((note) => note.id && appendedNote.id && note.id === appendedNote.id)) return notes;
  return [appendedNote, ...notes];
}

function mergeRecordPayments(payments, appendedPayment) {
  if (!appendedPayment) return payments;
  if (payments.some((payment) => payment.id && appendedPayment.id && payment.id === appendedPayment.id)) return payments;
  return [appendedPayment, ...payments];
}

function mergeRecordImages(images, appendedImage) {
  if (!appendedImage) return images;
  if (images.some((image) => image.id && appendedImage.id && image.id === appendedImage.id)) return images;
  return [appendedImage, ...images];
}

function createEmptyVisitChart() {
  return {
    defaultTooth: null,
    summary: "No teeth have been charted yet.",
    teeth: {},
    entries: [],
  };
}

function sameClinicalRecords(left = [], right = []) {
  return JSON.stringify(left ?? []) === JSON.stringify(right ?? []);
}

function resolveSelectedPatientKey(store, currentKey = "") {
  const patients = store?.patients ?? [];
  if (!patients.length) return "";
  if (currentKey && patients.some((patient) => patient.key === currentKey)) return currentKey;
  return patients[0].key;
}

function resolveSelectedPatientId(store, currentPatientId = "") {
  const patients = store?.patients ?? [];
  if (!patients.length) return "";
  if (currentPatientId && patients.some((patient) => patient.id === currentPatientId)) return currentPatientId;
  return patients[0].id;
}

export function getRoleCapabilities(user) {
  const role = user?.role ?? null;
  const canAccessClinicalWorkspace = ["ADMIN", "DENTIST"].includes(role);

  return {
    role,
    canManagePatients: ["ADMIN", "DENTIST", "RECEPTIONIST"].includes(role),
    canDeletePatients: ["ADMIN", "DENTIST"].includes(role),
    canManageAppointments: ["ADMIN", "DENTIST", "RECEPTIONIST"].includes(role),
    canManageMessages: ["ADMIN", "DENTIST", "RECEPTIONIST"].includes(role),
    canManageBilling: ["ADMIN", "DENTIST", "RECEPTIONIST"].includes(role),
    canManageNotes: ["ADMIN", "DENTIST"].includes(role),
    canManageSessions: ["ADMIN", "DENTIST"].includes(role),
    canViewImages: canAccessClinicalWorkspace,
    canViewBilling: ["ADMIN", "DENTIST", "RECEPTIONIST"].includes(role),
    canViewChart: canAccessClinicalWorkspace,
    canViewPlan: canAccessClinicalWorkspace,
    canViewNotes: canAccessClinicalWorkspace,
  };
}
