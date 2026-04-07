import { teamMessages as seedMessages } from "./dashboardData";
import { appointments as seedAppointments, patientMap } from "./patientData";

const PRODUCT_STORE_KEY = "hdb-react-product-store";

function createPatient(patient) {
  const seededClinicalRecords = createSeedClinicalRecords(patient);

  return {
    id: patient.key,
    key: patient.key,
    name: patient.name,
    initials: patient.initials,
    gender: patient.subtitle.split("|")[0].trim(),
    age: patient.subtitle.split("|")[1]?.trim().replace("yrs", "").trim() ?? "",
    patientId: patient.headerId.replace("#", ""),
    chair: patient.rightPanelId.split("|")[1]?.trim() ?? "Chair 1",
    time: patient.rightPanelId.split("|")[2]?.trim() ?? "",
    phone: patient.contact.phone,
    email: patient.contact.email,
    location: patient.contact.location,
    flags: patient.flags,
    reminders: patient.reminders,
    color: patient.color,
    visits: patient.visits,
    plan: patient.plan,
    estimate: patient.estimate,
    insuranceCover: patient.insuranceCover,
    billingSummary: patient.billingSummary,
    billingRows: patient.billingRows,
    notes: patient.notes,
    chartDetails: patient.chartDetails,
    labFiles: patient.labFiles,
    clinicalRecords: seededClinicalRecords,
    imagingStudies: patient.imagingStudies ?? [],
    status: patient.reminders.includes("Consent") ? "Attention" : "Active",
  };
}

function createSeedStore() {
  const todayLabel = formatDateLabel(0);

  return {
    activeSession: null,
    patients: Object.values(patientMap).map(createPatient),
    appointments: seedAppointments.map((appointment, index) => ({
      id: `appt-${index + 1}`,
      patientId: appointment.patientKey,
      patientName: patientMap[appointment.patientKey]?.name ?? "",
      chair: appointment.chair,
      type: appointment.type,
      procedure: appointment.procedure,
      time: appointment.time,
      dateLabel: todayLabel,
      height: appointment.height,
      status: appointment.type === "surgery" ? "Needs Consent" : "Confirmed",
    })),
    messages: seedMessages.map((message, index) => ({
      id: `msg-${index + 1}`,
      ...message,
    })),
  };
}

export function loadClinicStore() {
  if (typeof window === "undefined") {
    return normalizeLocalStore(createSeedStore());
  }
  try {
    const raw = window.localStorage.getItem(PRODUCT_STORE_KEY);
    if (!raw) {
      const seed = normalizeLocalStore(createSeedStore());
      persistClinicStore(seed);
      return seed;
    }
    return normalizeLocalStore({
      ...createSeedStore(),
      ...JSON.parse(raw),
    });
  } catch {
    return normalizeLocalStore(createSeedStore());
  }
}

export function persistClinicStore(store) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PRODUCT_STORE_KEY, JSON.stringify(store));
}

export function createPatientRecord(form) {
  const key = slugify(`${form.name}-${form.patientId}`);
  const initials = form.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return {
    id: key,
    key,
    name: form.name.trim(),
    initials,
    gender: form.gender.trim(),
    age: form.age.trim(),
    patientId: form.patientId.trim(),
    chair: form.chair.trim(),
    time: form.time.trim(),
    phone: form.phone.trim(),
    email: form.email.trim(),
    location: form.location.trim(),
    flags: form.flags
      .split(",")
      .map((flag) => flag.trim())
      .filter(Boolean),
    reminders: form.reminders
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    color: { bg: "var(--teal-l)", text: "var(--teal-d)" },
    visits: [],
    plan: [],
    estimate: "N0",
    insuranceCover: "N0",
    billingSummary: [
      { label: "Outstanding", value: "N0", color: "var(--red)" },
      { label: "Paid (YTD)", value: "N0", color: "var(--teal)" },
      { label: "Insurance", value: "N0", color: "var(--blue)" },
    ],
    billingRows: [],
    notes: [],
    chartDetails: {
      defaultTooth: null,
      summary: "No teeth have been charted yet.",
      teeth: {},
      entries: [],
    },
    labFiles: [],
    clinicalRecords: [],
    imagingStudies: [],
    status: "New",
  };
}

export function createAppointmentRecord(form, patientName) {
  return {
    id: `appt-${Date.now()}`,
    patientId: form.patientId,
    chair: form.chair,
    type: form.type,
    procedure: form.procedure.trim(),
    time: form.time.trim(),
    dateLabel: form.dateLabel.trim(),
    height: 56,
    status: form.status,
    patientName,
  };
}

function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function formatDateLabel(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function normalizeLocalStore(store) {
  return {
    ...store,
    patients: (store.patients ?? []).map((patient) => ({
      ...patient,
      clinicalRecords: Array.isArray(patient.clinicalRecords) ? patient.clinicalRecords : [],
      imagingStudies: Array.isArray(patient.imagingStudies) ? patient.imagingStudies : [],
    })),
    activeSession: store.activeSession
      ? {
          ...store.activeSession,
          sessionDate: store.activeSession.sessionDate ?? null,
          clinicianName: store.activeSession.clinicianName ?? null,
          recordId: store.activeSession.recordId ?? null,
        }
      : null,
  };
}

function createSeedClinicalRecords(patient) {
  const notes = patient.notes ?? [];
  if (!notes.length) return [];

  const latestNote = notes[0];
  const visitDateLabel = latestNote.date ?? new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  return [
    {
      id: `record-${patient.key}-seed`,
      date: visitDateLabel,
      dateLabel: visitDateLabel,
      clinicianName: "Previous Clinician",
      startedAt: patient.time ?? "",
      endedAt: "",
      isActive: false,
      createdAt: new Date().toISOString(),
      notes: notes.map((note, index) => ({
        id: note.id ?? `seed-note-${patient.key}-${index}`,
        title: note.title,
        body: note.body,
        date: note.date,
        tone: note.tone,
        textColor: note.textColor,
      })),
      payments: [],
      chartDetails: patient.chartDetails ?? {
        defaultTooth: null,
        summary: "No teeth have been charted yet.",
        teeth: {},
        entries: [],
      },
      images: [],
      events: [],
    },
  ];
}
