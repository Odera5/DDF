import { loadClinicStore, persistClinicStore } from "./clinicStore";

const API_DELAY_MS = import.meta.env.MODE === "test" ? 0 : 180;
const LOCAL_STORE_ONLY = import.meta.env.VITE_USE_LOCAL_STORE === "true";
const API_BASE_URL = resolveApiBaseUrl();
const COMMUNICATION_STORE_KEY = "hdb-react-communications";

export async function fetchCurrentUser() {
  if (API_BASE_URL === null) {
    return {
      user: {
        id: "local-admin",
        email: "local@hdb.local",
        name: "Local Demo User",
        role: "ADMIN",
      },
    };
  }

  const response = await request("/auth/me");
  return response.data ?? { user: null };
}

export async function signIn({ email, password }) {
  if (API_BASE_URL === null) {
    const localUsers = {
      "admin@hdb.local": { id: "local-admin", email: "admin@hdb.local", name: "Ada Admin", role: "ADMIN" },
      "dentist@hdb.local": { id: "local-dentist", email: "dentist@hdb.local", name: "Dr. Bayo", role: "DENTIST" },
      "frontdesk@hdb.local": {
        id: "local-frontdesk",
        email: "frontdesk@hdb.local",
        name: "Tomi Front Desk",
        role: "RECEPTIONIST",
      },
    };

    const normalizedEmail = String(email ?? "").trim().toLowerCase();
    const user = localUsers[normalizedEmail];
    const isPasswordValid =
      (normalizedEmail === "admin@hdb.local" && password === "admin123") ||
      (normalizedEmail === "dentist@hdb.local" && password === "dentist123") ||
      (normalizedEmail === "frontdesk@hdb.local" && password === "frontdesk123");

    if (!user || !isPasswordValid) {
      const error = new Error("Invalid email or password.");
      error.status = 401;
      throw error;
    }

    return { user };
  }

  const response = await request("/auth/sign-in", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  return response.data;
}

export async function signOut() {
  if (API_BASE_URL === null) return;

  await request("/auth/sign-out", {
    method: "POST",
  });
}

export async function fetchStaffUsers() {
  if (API_BASE_URL === null) {
    return [
      { id: "local-admin", email: "admin@hdb.local", name: "Ada Admin", role: "ADMIN", isActive: true },
      { id: "local-dentist", email: "dentist@hdb.local", name: "Dr. Bayo", role: "DENTIST", isActive: true },
      { id: "local-frontdesk", email: "frontdesk@hdb.local", name: "Tomi Front Desk", role: "RECEPTIONIST", isActive: true },
    ];
  }

  const response = await request("/auth/users");
  return response.data ?? [];
}

export async function createStaffUser(payload) {
  if (API_BASE_URL === null) {
    return {
      id: `local-user-${Date.now()}`,
      name: payload.name,
      email: payload.email.trim().toLowerCase(),
      role: payload.role,
      isActive: true,
    };
  }

  const response = await request("/auth/users", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return response.data;
}

export async function updateStaffUser(userId, payload) {
  if (API_BASE_URL === null) {
    return {
      id: userId,
      name: payload.name,
      email: payload.email.trim().toLowerCase(),
      role: payload.role,
      isActive: payload.isActive,
    };
  }

  const response = await request(`/auth/users/${userId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });

  return response.data;
}

export async function resetStaffUserPassword(userId, password) {
  if (API_BASE_URL === null) {
    return;
  }

  await request(`/auth/users/${userId}/password`, {
    method: "PUT",
    body: JSON.stringify({ password }),
  });
}

export async function deleteStaffUser(userId) {
  if (API_BASE_URL === null) {
    return;
  }

  await request(`/auth/users/${userId}`, {
    method: "DELETE",
  });
}

export async function fetchClinicStore() {
  if (API_BASE_URL === null) {
    return withLatency(() => loadClinicStore());
  }

  const snapshot = await request("/clinic/snapshot");

  return normalizeClinicStore(snapshot.data ?? {});
}

export async function createPatient(patient) {
  if (API_BASE_URL === null) {
    return withLatency(() => {
      const store = loadClinicStore();
      const nextStore = {
        ...store,
        patients: [patient, ...store.patients],
      };
      persistClinicStore(nextStore);
      return nextStore;
    });
  }

  await request("/patients", {
    method: "POST",
    body: JSON.stringify(patient),
  });

  return fetchClinicStore();
}

export async function updatePatient(patientId, nextPatient) {
  if (API_BASE_URL === null) {
    return withLatency(() => {
      const store = loadClinicStore();
      const nextStore = {
        ...store,
        patients: store.patients.map((patient) => (patient.id === patientId ? nextPatient : patient)),
      };
      persistClinicStore(nextStore);
      return nextStore;
    });
  }

  await request(`/patients/${patientId}`, {
    method: "PUT",
    body: JSON.stringify(nextPatient),
  });

  return fetchClinicStore();
}

export async function deletePatient(patientId) {
  if (API_BASE_URL === null) {
    return withLatency(() => {
      const store = loadClinicStore();
      const nextStore = {
        ...store,
        patients: store.patients.filter((patient) => patient.id !== patientId),
        appointments: (store.appointments ?? []).filter((appointment) => appointment.patientId !== patientId),
        activeSession: store.activeSession?.patientId === patientId ? null : store.activeSession,
      };
      persistClinicStore(nextStore);
      return nextStore;
    });
  }

  await request(`/patients/${patientId}`, {
    method: "DELETE",
  });

  return fetchClinicStore();
}

export async function createClinicalNote(patientId, note) {
  if (API_BASE_URL === null) {
    return withLatency(() => {
      const store = loadClinicStore();
      const nextNote = {
        ...note,
        id: note.id ?? `note-${Date.now()}`,
      };
      const nextStore = {
        ...store,
        patients: store.patients.map((patient) =>
          patient.id === patientId
            ? {
                ...patient,
                notes: [nextNote, ...(patient.notes ?? [])],
              }
            : patient,
        ),
      };
      persistClinicStore(nextStore);
      return nextStore;
    });
  }

  await request(`/patients/${patientId}/notes`, {
    method: "POST",
    body: JSON.stringify({
      title: note.title,
      body: note.body,
      dateLabel: note.date,
      tone: note.tone,
      textColor: note.textColor,
    }),
  });

  return fetchClinicStore();
}

export async function deleteClinicalNote(patientId, noteId) {
  if (API_BASE_URL === null) {
    return withLatency(() => {
      const store = loadClinicStore();
      const nextStore = {
        ...store,
        patients: store.patients.map((patient) =>
          patient.id === patientId
            ? {
                ...patient,
                notes: (patient.notes ?? []).filter((note) => note.id !== noteId),
              }
            : patient,
        ),
      };
      persistClinicStore(nextStore);
      return nextStore;
    });
  }

  await request(`/patients/${patientId}/notes/${noteId}`, {
    method: "DELETE",
  });

  return fetchClinicStore();
}

export async function createAppointment(appointment) {
  if (API_BASE_URL === null) {
    return withLatency(() => {
      const store = loadClinicStore();
      const nextStore = {
        ...store,
        appointments: [appointment, ...store.appointments],
      };
      persistClinicStore(nextStore);
      return nextStore;
    });
  }

  await request("/appointments", {
    method: "POST",
    body: JSON.stringify(appointment),
  });

  return fetchClinicStore();
}

export async function updateAppointment(appointmentId, nextAppointment) {
  if (API_BASE_URL === null) {
    return withLatency(() => {
      const store = loadClinicStore();
      const nextStore = {
        ...store,
        appointments: store.appointments.map((appointment) =>
          appointment.id === appointmentId ? nextAppointment : appointment,
        ),
      };
      persistClinicStore(nextStore);
      return nextStore;
    });
  }

  await request(`/appointments/${appointmentId}`, {
    method: "PUT",
    body: JSON.stringify(nextAppointment),
  });

  return fetchClinicStore();
}

export async function deleteAppointment(appointmentId) {
  if (API_BASE_URL === null) {
    return withLatency(() => {
      const store = loadClinicStore();
      const nextStore = {
        ...store,
        appointments: store.appointments.filter((appointment) => appointment.id !== appointmentId),
      };
      persistClinicStore(nextStore);
      return nextStore;
    });
  }

  await request(`/appointments/${appointmentId}`, {
    method: "DELETE",
  });

  return fetchClinicStore();
}

export async function createMessage(message) {
  if (API_BASE_URL === null) {
    return withLatency(() => {
      const store = loadClinicStore();
      const nextStore = {
        ...store,
        messages: [message, ...store.messages],
      };
      persistClinicStore(nextStore);
      return nextStore;
    });
  }

  await request("/messages", {
    method: "POST",
    body: JSON.stringify(message),
  });

  return fetchClinicStore();
}

export async function fetchCommunications() {
  if (API_BASE_URL === null) {
    return withLatency(() => loadLocalCommunications());
  }

  const response = await request("/communications");
  return response.data ?? [];
}

export async function sendPatientCommunication(payload) {
  if (API_BASE_URL === null) {
    return withLatency(() => {
      const entry = {
        id: `comm-${Date.now()}`,
        patientId: payload.patientId ?? null,
        patientName: payload.recipientName ?? "Patient",
        channel: payload.channel,
        provider: payload.channel === "email" ? "resend-demo" : payload.channel === "sms" ? "termii-demo" : "meta-demo",
        recipient: payload.recipient,
        subject: payload.subject ?? null,
        content: payload.content,
        status: "sent",
        error: null,
        externalId: `demo-${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      persistLocalCommunications([entry, ...loadLocalCommunications()]);
      return entry;
    });
  }

  const response = await request("/communications/send", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return response.data;
}

export async function sendReminderCampaign(payload) {
  if (API_BASE_URL === null) {
    return withLatency(() => {
      const now = new Date().toISOString();
      const logs = payload.appointments.map((appointment, index) => ({
        id: `comm-${Date.now()}-${index}`,
        patientId: appointment.patientId,
        patientName: appointment.patientName ?? "Patient",
        channel: payload.channel,
        provider: `${payload.channel}-demo`,
        recipient: payload.channel === "email" ? "demo@email.local" : "+2348000000000",
        subject: payload.channel === "email" ? "Appointment reminder" : null,
        content: `Reminder queued for ${appointment.patientName ?? "Patient"}.`,
        status: "sent",
        error: null,
        externalId: `demo-${Date.now()}-${index}`,
        createdAt: now,
        updatedAt: now,
      }));
      persistLocalCommunications([...logs, ...loadLocalCommunications()]);
      return {
        total: logs.length,
        sent: logs.length,
        failed: 0,
        results: logs.map((log) => ({ patientId: log.patientId, patientName: log.patientName, status: "sent" })),
      };
    });
  }

  const response = await request("/communications/reminders/send", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return response.data;
}

export async function uploadImagingStudy(payload) {
  if (API_BASE_URL === null) {
    return withLatency(() => {
      const store = loadClinicStore();
      const study = {
        id: `img-${Date.now()}`,
        patientId: payload.patientId,
        clinicalRecordId: payload.clinicalRecordId,
        title: payload.title,
        description: payload.description ?? "",
        modality: payload.modality ?? "XRAY",
        mimeType: payload.mimeType,
        studyDate: payload.studyDate,
        previewImageUrl: payload.previewImageUrl,
        sourceType: "UPLOAD",
        createdAt: new Date().toISOString(),
      };

      const nextStore = {
        ...store,
        patients: (store.patients ?? []).map((patient) => {
          if (patient.id !== payload.patientId) return patient;

          return {
            ...patient,
            imagingStudies: [study, ...(patient.imagingStudies ?? [])],
            clinicalRecords: (patient.clinicalRecords ?? []).map((record) =>
              record.id === payload.clinicalRecordId
                ? {
                    ...record,
                    images: [
                      {
                        id: study.id,
                        title: study.title,
                        description: study.description,
                        modality: study.modality,
                        mimeType: study.mimeType,
                        studyDate: study.studyDate,
                        previewImageUrl: study.previewImageUrl,
                        createdAt: study.createdAt,
                      },
                      ...(record.images ?? []),
                    ],
                  }
                : record,
            ),
          };
        }),
      };

      persistClinicStore(nextStore);
      return nextStore;
    });
  }

  await request("/imaging/upload", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return fetchClinicStore();
}

export async function saveActiveSession(activeSession) {
  if (API_BASE_URL === null) {
    return withLatency(() => {
      const store = loadClinicStore();
      const nextStore = {
        ...store,
        activeSession,
      };
      persistClinicStore(nextStore);
      return nextStore;
    });
  }

  const requestOptions = {
    method: "PUT",
  };

  if (activeSession !== null) {
    requestOptions.body = JSON.stringify(activeSession);
  }

  await request("/sessions/active", requestOptions);

  return fetchClinicStore();
}

async function request(path, options = {}) {
  const headers = { ...(options.headers ?? {}) };
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(buildApiUrl(path), {
    ...options,
    credentials: "include",
    headers,
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const payload = await response.json();
      message = payload.error ?? message;
    } catch {
      // Keep the fallback message when the response body is not JSON.
    }
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

function normalizeClinicStore(store) {
  const seedStore = loadClinicStore();
  const patientDefaults = new Map(seedStore.patients.map((patient) => [patient.key, patient]));
  const normalizedPatients = store.patients.map((patient) => normalizePatient(patient, patientDefaults));

  return {
    ...seedStore,
    patients: normalizedPatients,
    appointments: store.appointments.map((appointment) => ({
      ...appointment,
      id: appointment.id ?? `appt-${Date.now()}`,
      type: normalizeAppointmentType(appointment.type),
      height: appointment.height ?? 56,
      status: appointment.status ?? "Confirmed",
    })),
    messages: store.messages.map((message) => ({
      ...message,
      id: message.id ?? `msg-${Date.now()}`,
      highlight: Boolean(message.highlight),
    })),
    activeSession: normalizeSession(store.activeSession, normalizedPatients),
  };
}

function normalizePatient(patient, patientDefaults) {
  const fallback = patientDefaults.get(patient.key) ?? {};

  return {
    id: patient.id,
    key: patient.key,
    name: patient.name,
    initials: patient.initials || fallback.initials || deriveInitials(patient.name),
    gender: patient.gender ?? fallback.gender ?? "",
    age: patient.age ?? fallback.age ?? "",
    patientId: patient.patientId,
    chair: patient.chair ?? fallback.chair ?? "Chair 1",
    time: patient.time ?? fallback.time ?? "",
    phone: patient.phone ?? fallback.phone ?? "",
    email: patient.email ?? fallback.email ?? "",
    location: patient.location ?? fallback.location ?? "",
    flags: patient.flags ?? fallback.flags ?? [],
    reminders: patient.reminders ?? fallback.reminders ?? [],
    color: patient.color ?? fallback.color ?? { bg: "var(--teal-l)", text: "var(--teal-d)" },
    visits: patient.visits ?? fallback.visits ?? [],
    plan: patient.plan ?? fallback.plan ?? [],
    estimate: patient.estimate ?? fallback.estimate ?? "N0",
    insuranceCover: patient.insuranceCover ?? fallback.insuranceCover ?? "N0",
    billingSummary: patient.billingSummary ?? fallback.billingSummary ?? [
      { label: "Outstanding", value: patient.estimate ?? "N0", color: "var(--red)" },
      { label: "Paid (YTD)", value: "N0", color: "var(--teal)" },
      { label: "Insurance", value: patient.insuranceCover ?? "N0", color: "var(--blue)" },
    ],
    billingRows: patient.billingRows ?? fallback.billingRows ?? [],
    notes: (patient.notes ?? []).map((note) => ({
      id: note.id ?? `note-${patient.id}-${note.title}-${note.dateLabel ?? note.date ?? "seed"}`,
      title: note.title,
      body: note.body,
      date: note.dateLabel ?? note.date,
      tone: note.tone,
      textColor: note.textColor,
    })),
    clinicalRecords: normalizeClinicalRecords(patient.clinicalRecords, fallback.clinicalRecords),
    imagingStudies: (patient.imagingStudies ?? fallback.imagingStudies ?? []).map((study, index) => ({
      id: study.id ?? `study-${patient.id}-${index}`,
      patientId: patient.id,
      clinicalRecordId: study.clinicalRecordId ?? null,
      title: study.title ?? "Untitled X-ray",
      description: study.description ?? "",
      modality: study.modality ?? "XRAY",
      mimeType: study.mimeType ?? "image/*",
      studyDate: study.studyDate ?? "",
      previewImageUrl: study.previewImageUrl ?? study.url ?? "",
      sourceType: study.sourceType ?? "UPLOAD",
      createdAt: study.createdAt ?? new Date().toISOString(),
    })),
    chartDetails: patient.chartDetails ?? fallback.chartDetails ?? {
      defaultTooth: null,
      summary: "No teeth have been charted yet.",
      entries: [],
    },
    labFiles: patient.labFiles ?? fallback.labFiles ?? [],
    status: patient.status ?? fallback.status ?? "Active",
  };
}

function normalizeSession(session, patients) {
  if (!session) return null;

  const linkedPatient = patients.find(
    (patient) => patient.id === session.patientId || patient.key === session.patientKey,
  );
  const resolvedPatientId = linkedPatient?.id ?? session.patientId ?? "";
  const resolvedPatientKey = linkedPatient?.key ?? session.patientKey ?? session.patientId ?? "";

  return {
    id: session.id,
    patientId: resolvedPatientId,
    patientKey: resolvedPatientKey,
    patientName: session.patientName ?? linkedPatient?.name ?? "",
    chair: session.chair,
    startedAt: session.startedAt,
    endedAt: session.endedAt ?? null,
    sessionDate: session.sessionDate ?? null,
    clinicianName: session.clinicianName ?? null,
    recordId: session.recordId ?? null,
    isActive: session.isActive ?? true,
    events: (session.events ?? []).map((event) => ({
      id: event.id,
      label: event.label,
      time: event.time,
    })),
  };
}

function normalizeAppointmentType(type) {
  const normalized = String(type ?? "").trim().toLowerCase();

  if (["check", "cleaning", "checkup", "check-up"].includes(normalized)) return "check";
  if (["crown", "restorative", "restoration"].includes(normalized)) return "crown";
  if (["xray", "x-ray", "imaging"].includes(normalized)) return "xray";
  if (["surgery", "surgical"].includes(normalized)) return "surgery";

  return "check";
}

function deriveInitials(name) {
  return (name ?? "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function normalizeClinicalRecords(records, fallbackRecords) {
  const source = Array.isArray(records) ? records : Array.isArray(fallbackRecords) ? fallbackRecords : [];

  return source
    .map((record, index) => ({
      id: record.id ?? `record-${index}-${record.dateLabel ?? record.date ?? "visit"}`,
      date: record.date ?? record.dateLabel ?? new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(new Date()),
      dateLabel: record.dateLabel ?? record.date ?? "",
      clinicianName: record.clinicianName ?? "Unassigned Doctor",
      startedAt: record.startedAt ?? "",
      endedAt: record.endedAt ?? "",
      isActive: Boolean(record.isActive),
      createdAt: record.createdAt ?? new Date().toISOString(),
      notes: (record.notes ?? []).map((note, noteIndex) => ({
        id: note.id ?? `record-note-${index}-${noteIndex}`,
        title: note.title ?? "Clinical Note",
        body: note.body ?? "",
        date: note.date ?? record.dateLabel ?? record.date ?? "",
        tone: note.tone ?? "var(--blue)",
        textColor: note.textColor ?? "var(--blue-d)",
      })),
      payments: (record.payments ?? []).map((payment, paymentIndex) => ({
        id: payment.id ?? `record-payment-${index}-${paymentIndex}`,
        description: payment.description ?? "Payment received",
        date: payment.date ?? "",
        amount: payment.amount ?? "N0",
        status: payment.status ?? "Paid",
        tone: payment.tone ?? "paid",
      })),
      chartDetails: record.chartDetails ?? {
        defaultTooth: null,
        summary: "No teeth have been charted yet.",
        teeth: {},
        entries: [],
      },
      images: (record.images ?? []).map((image, imageIndex) => ({
        id: image.id ?? `record-image-${index}-${imageIndex}`,
        title: image.title ?? "Untitled X-ray",
        description: image.description ?? "",
        modality: image.modality ?? "XRAY",
        mimeType: image.mimeType ?? "image/*",
        studyDate: image.studyDate ?? "",
        previewImageUrl: image.previewImageUrl ?? image.url ?? "",
        createdAt: image.createdAt ?? new Date().toISOString(),
      })),
      events: (record.events ?? []).map((event, eventIndex) => ({
        id: event.id ?? `record-event-${index}-${eventIndex}`,
        label: event.label ?? "",
        time: event.time ?? "",
      })),
    }))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

function withLatency(work) {
  return new Promise((resolve) => {
    window.setTimeout(() => {
      resolve(work());
    }, API_DELAY_MS);
  });
}

function resolveApiBaseUrl() {
  if (import.meta.env.MODE === "test" || LOCAL_STORE_ONLY) return null;

  const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") ?? "";
  if (configuredBaseUrl) return configuredBaseUrl;

  return import.meta.env.DEV ? "" : null;
}

function buildApiUrl(path) {
  if (API_BASE_URL === "") {
    return `/api${path}`;
  }

  return `${API_BASE_URL}/api${path}`;
}

function loadLocalCommunications() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(COMMUNICATION_STORE_KEY);
    const parsed = JSON.parse(raw ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistLocalCommunications(entries) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(COMMUNICATION_STORE_KEY, JSON.stringify(entries.slice(0, 500)));
}
