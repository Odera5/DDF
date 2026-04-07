import { useDeferredValue, useEffect, useReducer, useState } from "react";
import {
  createAppointment,
  createClinicalNote,
  deleteAppointment,
  deleteClinicalNote,
  createMessage,
  createPatient,
  fetchClinicStore,
  saveActiveSession,
  updateAppointment,
  updatePatient,
} from "./clinicApi";
import { createAppointmentRecord, createPatientRecord, loadClinicStore } from "./clinicStore";

const STORAGE_KEY = "hdb-react-dashboard-state";
const DEFAULT_NAV = "dashboard";
const NAV_ROUTES = new Set(["dashboard", "patients", "calendar", "images", "billing", "messages"]);

export function useClinicDashboard() {
  const [uiState, dispatch] = useReducer(uiReducer, undefined, createInitialUiState);
  const [clinicStore, setClinicStore] = useState(() => loadClinicStore());
  const [storeStatus, setStoreStatus] = useState("idle");
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const deferredSearchValue = useDeferredValue(uiState.searchValue);

  const patients = clinicStore.patients;
  const appointments = clinicStore.appointments;
  const messages = clinicStore.messages;
  const activeSession = clinicStore.activeSession ?? null;
  const patientsById = Object.fromEntries(patients.map((patient) => [patient.id, patient]));
  const patientKeysById = Object.fromEntries(patients.map((patient) => [patient.id, patient.key]));
  const selectedPatient = patients.find((patient) => patient.key === uiState.selectedPatientKey) ?? patients[0];
  const selectedPatientNotes = selectedPatient?.notes ?? [];
  const noteDraft = uiState.noteDrafts[uiState.selectedPatientKey] ?? "";
  const patientIndex = patients.findIndex((patient) => patient.key === uiState.selectedPatientKey);
  const filteredPatients = patients.filter((patient) => {
    const query = deferredSearchValue.trim().toLowerCase();
    if (!query) return true;
    return [patient.name, patient.patientId, patient.phone, patient.email]
      .join(" ")
      .toLowerCase()
      .includes(query);
  });

  useEffect(() => {
    const state = {
      activeNav: uiState.activeNav,
      activeTab: uiState.activeTab,
      selectedPatientKey: uiState.selectedPatientKey,
      noteDrafts: uiState.noteDrafts,
      chairFilter: uiState.chairFilter,
      scheduleDayOffset: uiState.scheduleDayOffset,
    };

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [
    uiState.activeNav,
    uiState.activeTab,
    uiState.selectedPatientKey,
    uiState.noteDrafts,
    uiState.chairFilter,
    uiState.scheduleDayOffset,
  ]);

  useEffect(() => {
    const applyRoute = () => {
      dispatch({ type: "setActiveNav", value: readRouteNav() });
    };

    applyRoute();
    window.addEventListener("hashchange", applyRoute);

    return () => {
      window.removeEventListener("hashchange", applyRoute);
    };
  }, []);

  useEffect(() => {
    const nextHash = `#${uiState.activeNav}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  }, [uiState.activeNav]);

  useEffect(() => {
    let isActive = true;

    async function hydrateStore() {
      try {
        setStoreStatus("syncing");
        const store = await fetchClinicStore();
        if (!isActive) return;
        setClinicStore(store);
        setLastSyncedAt(new Date());
        setStoreStatus("ready");
      } catch {
        if (!isActive) return;
        setStoreStatus("error");
      }
    }

    hydrateStore();

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    dispatch({
      type: "syncAppointmentPatient",
      patientId: selectedPatient?.id,
    });
  }, [selectedPatient]);

  const openPatient = (patientIdentifier) => {
    const patientKey = patientKeysById[patientIdentifier] ?? patientIdentifier;
    if (!patientKey) return;
    dispatch({ type: "openPatient", patientKey });
  };

  const selectRelativePatient = (direction) => {
    if (!patients.length) return;
    const nextIndex = (patientIndex + direction + patients.length) % patients.length;
    openPatient(patients[nextIndex].key);
  };

  const saveClinicalNote = async () => {
    const trimmed = noteDraft.trim();
    if (!trimmed) return false;

    const newNote = {
      title: "New Note - You",
      date: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      tone: "var(--blue)",
      textColor: "var(--blue-d)",
      body: trimmed,
    };

    dispatch({
      type: "clearClinicalNoteDraft",
      patientKey: uiState.selectedPatientKey,
    });

    try {
      setStoreStatus("saving");
      const store = await createClinicalNote(selectedPatient.id, newNote);
      setClinicStore(store);
      setLastSyncedAt(new Date());
      setStoreStatus("ready");
      dispatch({
        type: "completeClinicalNoteSave",
      });
      return true;
    } catch {
      dispatch({
        type: "restoreClinicalNoteDraft",
        patientKey: uiState.selectedPatientKey,
        value: trimmed,
      });
      setStoreStatus("error");
      return false;
    }
  };

  const removeClinicalNote = async (noteId) => {
    if (!selectedPatient || !noteId) return false;

    try {
      setStoreStatus("saving");
      const store = await deleteClinicalNote(selectedPatient.id, noteId);
      setClinicStore(store);
      setLastSyncedAt(new Date());
      setStoreStatus("ready");
      return true;
    } catch {
      setStoreStatus("error");
      return false;
    }
  };

  const sendMessage = async () => {
    const trimmed = uiState.messageDraft.trim();
    if (!trimmed) return;

    const message = {
      id: `msg-${Date.now()}`,
      time: new Date().toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
      }),
      from: "You",
      text: trimmed,
      highlight: true,
    };

    dispatch({ type: "setMessageDraft", value: "" });

    try {
      setStoreStatus("saving");
      const store = await createMessage(message);
      setClinicStore(store);
      setLastSyncedAt(new Date());
      setStoreStatus("ready");
    } catch {
      dispatch({ type: "setMessageDraft", value: trimmed });
      setStoreStatus("error");
    }
  };

  const updatePatientForm = (field, value) => {
    dispatch({ type: "updatePatientFormField", field, value });
  };

  const updateAppointmentForm = (field, value) => {
    dispatch({ type: "updateAppointmentFormField", field, value });
  };

  const openCreatePatient = () => {
    dispatch({
      type: "openCreatePatient",
      form: emptyPatientForm(selectedPatient),
    });
  };

  const openEditPatient = () => {
    if (!selectedPatient) return;
    dispatch({
      type: "openEditPatient",
      form: {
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
    });
  };

  const submitPatientForm = async () => {
    const errors = validatePatientForm(uiState.patientForm, {
      patients,
      currentPatientId: uiState.patientModalMode === "edit" ? selectedPatient?.id : null,
    });
    if (Object.keys(errors).length) {
      dispatch({ type: "setPatientFormErrors", errors });
      return;
    }

    try {
      setStoreStatus("saving");

      if (uiState.patientModalMode === "edit" && selectedPatient) {
        const nextPatient = {
          ...selectedPatient,
          ...createPatientRecord(uiState.patientForm),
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
        setClinicStore(store);
        dispatch({ type: "closePatientModal" });
      } else {
        const record = createPatientRecord(uiState.patientForm);
        const store = await createPatient(record);
        setClinicStore(store);
        dispatch({ type: "completePatientCreate", patientKey: record.key });
      }

      setLastSyncedAt(new Date());
      setStoreStatus("ready");
    } catch (error) {
      const message = String(error?.message ?? "");

      if (message.includes("patientId")) {
        dispatch({
          type: "setPatientFormErrors",
          errors: {
            patientId: "That patient ID already exists. Use a different one.",
          },
        });
      } else if (message.includes("key")) {
        dispatch({
          type: "setPatientFormErrors",
          errors: {
            name: "That patient record key already exists. Try adjusting the name or patient ID.",
          },
        });
      }
      setStoreStatus("error");
    }
  };

  const openCreateAppointment = () => {
    dispatch({
      type: "openCreateAppointment",
      form: emptyAppointmentForm(selectedPatient?.id ?? "amaka"),
    });
  };

  const openEditAppointment = (appointment) => {
    if (!appointment) return;
    dispatch({
      type: "openEditAppointment",
      appointmentId: appointment.id,
      form: {
        patientId: appointment.patientId,
        chair: appointment.chair,
        type: appointment.type,
        procedure: appointment.procedure,
        time: appointment.time,
        dateLabel: appointment.dateLabel,
        status: appointment.status,
      },
    });
  };

  const submitAppointmentForm = async () => {
    const errors = validateAppointmentForm(uiState.appointmentForm);
    if (Object.keys(errors).length) {
      dispatch({ type: "setAppointmentFormErrors", errors });
      return;
    }

    const patient = patientsById[uiState.appointmentForm.patientId];
    if (!patient) {
      dispatch({
        type: "setAppointmentFormErrors",
        errors: { patientId: "Select a valid patient." },
      });
      return;
    }

    try {
      setStoreStatus("saving");
      let store;

      if (uiState.appointmentModalMode === "edit" && uiState.activeAppointmentId) {
        const currentAppointment = appointments.find(
          (appointment) => appointment.id === uiState.activeAppointmentId,
        );
        const nextAppointment = {
          ...currentAppointment,
          patientId: uiState.appointmentForm.patientId,
          patientName: patient.name,
          chair: uiState.appointmentForm.chair,
          type: uiState.appointmentForm.type,
          procedure: uiState.appointmentForm.procedure.trim(),
          time: uiState.appointmentForm.time.trim(),
          dateLabel: uiState.appointmentForm.dateLabel.trim(),
          status: uiState.appointmentForm.status,
          height: currentAppointment?.height ?? 56,
        };
        store = await updateAppointment(uiState.activeAppointmentId, nextAppointment);
      } else {
        const record = createAppointmentRecord(uiState.appointmentForm, patient.name);
        store = await createAppointment(record);
      }

      setClinicStore(store);
      dispatch({ type: "closeAppointmentModal" });
      setLastSyncedAt(new Date());
      setStoreStatus("ready");
    } catch {
      setStoreStatus("error");
    }
  };

  const cancelAppointment = async (appointmentId) => {
    if (!appointmentId) return false;

    try {
      setStoreStatus("saving");
      const store = await deleteAppointment(appointmentId);
      setClinicStore(store);
      setLastSyncedAt(new Date());
      setStoreStatus("ready");
      return true;
    } catch {
      setStoreStatus("error");
      return false;
    }
  };

  const persistActiveSession = async (nextSession) => {
    const normalizedSession = nextSession
      ? createSessionPayload(nextSession, {
          patients,
          patientKeysById,
          selectedPatient,
        })
      : null;

    if (nextSession && !normalizedSession) {
      setStoreStatus("error");
      return;
    }

    try {
      setStoreStatus("saving");
      const store = await saveActiveSession(normalizedSession);
      setClinicStore(store);
      setLastSyncedAt(new Date());
      setStoreStatus("ready");
    } catch {
      setStoreStatus("error");
    }
  };

  const updateSelectedPatientRecord = async (updater) => {
    if (!selectedPatient) return false;

    const nextPatient =
      typeof updater === "function"
        ? updater(selectedPatient)
        : {
            ...selectedPatient,
            ...updater,
          };

    try {
      setStoreStatus("saving");
      const store = await updatePatient(selectedPatient.id, nextPatient);
      setClinicStore(store);
      setLastSyncedAt(new Date());
      setStoreStatus("ready");
      return true;
    } catch {
      setStoreStatus("error");
      return false;
    }
  };

  const addPlanItem = async (planItem) => {
    const amount = parseMoney(planItem.cost);

    return updateSelectedPatientRecord((patient) => ({
      ...patient,
      plan: [planItem, ...(patient.plan ?? [])],
      estimate: formatMoney(parseMoney(patient.estimate) + amount),
      billingSummary: updateBillingSummary(patient.billingSummary, {
        outstandingDelta: amount,
      }),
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
    }));
  };

  const recordPayment = async ({ amount, description }) => {
    const numericAmount = parseMoney(amount);

    if (numericAmount <= 0) return false;

    return updateSelectedPatientRecord((patient) => ({
      ...patient,
      billingSummary: updateBillingSummary(patient.billingSummary, {
        outstandingDelta: -numericAmount,
        paidDelta: numericAmount,
      }),
      billingRows: [
        {
          description: description.trim() || "Payment received",
          date: new Intl.DateTimeFormat("en-US", {
            month: "short",
            day: "numeric",
          }).format(new Date()),
          amount: formatMoney(numericAmount),
          status: "Paid",
          tone: "paid",
        },
        ...(patient.billingRows ?? []),
      ],
    }));
  };

  const addLabFile = async (fileRecord) => {
    return updateSelectedPatientRecord((patient) => ({
      ...patient,
      labFiles: [fileRecord, ...(patient.labFiles ?? [])],
    }));
  };

  const lastSyncedLabel = lastSyncedAt
    ? lastSyncedAt.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
      })
    : null;
  const scheduleDateLabel = formatScheduleDateLabel(uiState.scheduleDayOffset);

  return {
    activeNav: uiState.activeNav,
    activeSession,
    activeTab: uiState.activeTab,
    addLabFile,
    addPlanItem,
    appointmentForm: uiState.appointmentForm,
    appointmentFormErrors: uiState.appointmentFormErrors,
    appointmentModalMode: uiState.appointmentModalMode,
    appointments,
    cancelAppointment,
    chairFilter: uiState.chairFilter,
    detailTooth: uiState.detailTooth,
    filteredPatients,
    isAppointmentModalOpen: uiState.isAppointmentModalOpen,
    isPatientModalOpen: uiState.isPatientModalOpen,
    lastSyncedLabel,
    messageDraft: uiState.messageDraft,
    messages,
    noteDraft,
    patientForm: uiState.patientForm,
    patientFormErrors: uiState.patientFormErrors,
    patientModalMode: uiState.patientModalMode,
    patientSearch: uiState.patientSearch,
    patients,
    patientsById,
    patientKeysById,
    rightPanelTooth: uiState.rightPanelTooth,
    scheduleDateLabel,
    searchValue: uiState.searchValue,
    selectedPatient,
    selectedPatientKey: uiState.selectedPatientKey,
    selectedPatientNotes,
    storeStatus,
    openCreateAppointment,
    openCreatePatient,
    openEditAppointment,
    openEditPatient,
    openPatient,
    recordPayment,
    removeClinicalNote,
    saveClinicalNote,
    persistActiveSession,
    selectRelativePatient,
    sendMessage,
    setActiveNav: (value) => dispatch({ type: "setActiveNav", value }),
    setActiveTab: (value) => dispatch({ type: "setActiveTab", value }),
    setChairFilter: (value) => dispatch({ type: "setChairFilter", value }),
    changeScheduleDay: (delta) => dispatch({ type: "changeScheduleDay", delta }),
    setDetailTooth: (value) => dispatch({ type: "setDetailTooth", value }),
    setIsAppointmentModalOpen: (value) =>
      dispatch({ type: value ? "reopenAppointmentModal" : "closeAppointmentModal" }),
    setIsPatientModalOpen: (value) =>
      dispatch({ type: value ? "reopenPatientModal" : "closePatientModal" }),
    setMessageDraft: (value) => dispatch({ type: "setMessageDraft", value }),
    setNoteDrafts: (updater) =>
      dispatch({
        type: "setNoteDrafts",
        updater,
      }),
    setPatientSearch: (value) => dispatch({ type: "setPatientSearch", value }),
    setRightPanelTooth: (value) => dispatch({ type: "setRightPanelTooth", value }),
    setSearchValue: (value) => dispatch({ type: "setSearchValue", value }),
    submitAppointmentForm,
    submitPatientForm,
    updateAppointmentForm,
    updatePatientForm,
  };
}

function createInitialUiState() {
  const stored = readStoredState();
  const routeNav = readRouteNav();

  return {
    activeNav: routeNav ?? stored.activeNav ?? DEFAULT_NAV,
    activeTab: stored.activeTab ?? "overview",
    selectedPatientKey: stored.selectedPatientKey ?? "amaka",
    searchValue: "",
    patientSearch: "",
    noteDrafts: stored.noteDrafts ?? {},
    messageDraft: "",
    chairFilter: stored.chairFilter ?? "All Chairs",
    scheduleDayOffset: stored.scheduleDayOffset ?? 0,
    detailTooth: null,
    rightPanelTooth: null,
    isPatientModalOpen: false,
    patientModalMode: "create",
    patientForm: emptyPatientForm(),
    patientFormErrors: {},
    isAppointmentModalOpen: false,
    appointmentForm: emptyAppointmentForm("amaka"),
    appointmentFormErrors: {},
    appointmentModalMode: "create",
    activeAppointmentId: null,
  };
}

function uiReducer(state, action) {
  switch (action.type) {
    case "setActiveNav":
      return { ...state, activeNav: action.value };
    case "setActiveTab":
      return { ...state, activeTab: action.value };
    case "setChairFilter":
      return { ...state, chairFilter: action.value };
    case "changeScheduleDay":
      return {
        ...state,
        scheduleDayOffset: state.scheduleDayOffset + action.delta,
      };
    case "setDetailTooth":
      return { ...state, detailTooth: action.value };
    case "setRightPanelTooth":
      return { ...state, rightPanelTooth: action.value };
    case "setSearchValue":
      return { ...state, searchValue: action.value };
    case "setPatientSearch":
      return { ...state, patientSearch: action.value };
    case "setMessageDraft":
      return { ...state, messageDraft: action.value };
    case "setNoteDrafts":
      return {
        ...state,
        noteDrafts:
          typeof action.updater === "function" ? action.updater(state.noteDrafts) : action.updater,
      };
    case "clearClinicalNoteDraft":
      return {
        ...state,
        noteDrafts: {
          ...state.noteDrafts,
          [action.patientKey]: "",
        },
      };
    case "restoreClinicalNoteDraft":
      return {
        ...state,
        noteDrafts: {
          ...state.noteDrafts,
          [action.patientKey]: action.value,
        },
      };
    case "updatePatientFormField":
      return {
        ...state,
        patientForm: {
          ...state.patientForm,
          [action.field]: action.value,
        },
        patientFormErrors: {
          ...state.patientFormErrors,
          [action.field]: "",
        },
      };
    case "updateAppointmentFormField":
      return {
        ...state,
        appointmentForm: {
          ...state.appointmentForm,
          [action.field]: action.value,
        },
        appointmentFormErrors: {
          ...state.appointmentFormErrors,
          [action.field]: "",
        },
      };
    case "setPatientFormErrors":
      return {
        ...state,
        patientFormErrors: action.errors,
      };
    case "setAppointmentFormErrors":
      return {
        ...state,
        appointmentFormErrors: action.errors,
      };
    case "openPatient":
      return {
        ...state,
        selectedPatientKey: action.patientKey,
        activeTab: "overview",
        searchValue: "",
        detailTooth: null,
        rightPanelTooth: null,
      };
    case "completeClinicalNoteSave":
      return {
        ...state,
        activeTab: "notes",
      };
    case "openCreatePatient":
      return {
        ...state,
        activeNav: "patients",
        isPatientModalOpen: true,
        patientModalMode: "create",
        patientForm: action.form,
        patientFormErrors: {},
      };
    case "openEditPatient":
      return {
        ...state,
        activeNav: "patients",
        isPatientModalOpen: true,
        patientModalMode: "edit",
        patientForm: action.form,
        patientFormErrors: {},
      };
    case "closePatientModal":
      return {
        ...state,
        isPatientModalOpen: false,
        patientFormErrors: {},
      };
    case "reopenPatientModal":
      return {
        ...state,
        isPatientModalOpen: true,
      };
    case "completePatientCreate":
      return {
        ...state,
        isPatientModalOpen: false,
        patientFormErrors: {},
        selectedPatientKey: action.patientKey,
      };
    case "openCreateAppointment":
      return {
        ...state,
        activeNav: "calendar",
        isAppointmentModalOpen: true,
        appointmentModalMode: "create",
        activeAppointmentId: null,
        appointmentForm: action.form,
        appointmentFormErrors: {},
      };
    case "openEditAppointment":
      return {
        ...state,
        activeNav: "calendar",
        isAppointmentModalOpen: true,
        appointmentModalMode: "edit",
        activeAppointmentId: action.appointmentId,
        appointmentForm: action.form,
        appointmentFormErrors: {},
      };
    case "closeAppointmentModal":
      return {
        ...state,
        isAppointmentModalOpen: false,
        appointmentModalMode: "create",
        activeAppointmentId: null,
        appointmentFormErrors: {},
      };
    case "reopenAppointmentModal":
      return {
        ...state,
        isAppointmentModalOpen: true,
      };
    case "syncAppointmentPatient":
      if (!action.patientId || state.isAppointmentModalOpen) return state;
      return {
        ...state,
        appointmentForm: {
          ...state.appointmentForm,
          patientId: action.patientId,
        },
      };
    default:
      return state;
  }
}

function readStoredState() {
  try {
    if (typeof window === "undefined") return {};
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value ? JSON.parse(value) : {};
  } catch {
    return {};
  }
}

function readRouteNav() {
  if (typeof window === "undefined") return null;
  const hash = window.location.hash.replace(/^#/, "").trim().toLowerCase();
  return NAV_ROUTES.has(hash) ? hash : DEFAULT_NAV;
}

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
    patientId,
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

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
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
    (patient) =>
      patient.id !== currentPatientId && patient.patientId.trim().toLowerCase() === normalizedPatientId,
  );

  if (normalizedPatientId && hasDuplicatePatientId) {
    errors.patientId = "That patient ID already exists. Use a different one.";
  }

  return errors;
}

function validateAppointmentForm(form) {
  const errors = {};

  if (!form.patientId) errors.patientId = "Choose a patient.";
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

  if (!resolvedPatientId || !resolvedPatientKey || !patientName || !chair || !startedAt) {
    return null;
  }

  return {
    patientId: resolvedPatientId,
    patientKey: resolvedPatientKey,
    patientName,
    chair,
    startedAt,
    endedAt: session.endedAt ?? null,
    isActive: session.isActive ?? true,
    events: (session.events ?? [])
      .map((event) => ({
        label: String(event?.label ?? "").trim(),
        time: String(event?.time ?? "").trim(),
      }))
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
