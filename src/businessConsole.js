const BUSINESS_CONSOLE_KEY = "hdb-react-business-console";

export const planCatalog = [
  {
    id: "starter",
    name: "Starter",
    subtitle: "1 dentist | 1 location",
    monthlyPrice: 45000,
    annualPrice: 450000,
    audience: "Solo practice",
    features: [
      "Patient records",
      "Appointments",
      "Dental charting",
      "Clinical notes",
      "Billing",
      "Basic image viewer",
    ],
  },
  {
    id: "clinic",
    name: "Clinic",
    subtitle: "Growing practices",
    monthlyPrice: 120000,
    annualPrice: 1200000,
    audience: "Main revenue plan",
    features: [
      "Multiple users",
      "Treatment plans",
      "Lab tracking",
      "Imaging workspace",
      "Role permissions",
      "Reports and reminders",
    ],
  },
  {
    id: "pro",
    name: "Pro / Multi-Branch",
    subtitle: "Larger clinic groups",
    monthlyPrice: 280000,
    annualPrice: 2800000,
    audience: "Enterprise growth",
    features: [
      "Multi-location support",
      "Advanced analytics",
      "Audit logs",
      "Custom roles",
      "API integrations",
      "Backup and export tools",
      "Priority support",
    ],
  },
];

export const addonCatalog = [
  { id: "reminders", name: "WhatsApp / SMS Reminders", monthlyPrice: 20000, annualPrice: 200000, kind: "recurring" },
  { id: "ai_dictation", name: "AI Dictation / Voice Notes", monthlyPrice: 35000, annualPrice: 350000, kind: "recurring" },
  { id: "extra_storage", name: "Extra Storage for Images", monthlyPrice: 25000, annualPrice: 250000, kind: "recurring" },
  { id: "claims", name: "Insurance Claims Workflow", monthlyPrice: 30000, annualPrice: 300000, kind: "recurring" },
  { id: "white_label", name: "Custom Domain / White-Label", monthlyPrice: 75000, annualPrice: 750000, kind: "recurring" },
  { id: "onboarding", name: "Data Migration / Onboarding / Training", monthlyPrice: 150000, annualPrice: 150000, kind: "one_time" },
];

function buildDefaultBusinessConsole() {
  return {
    subscription: {
      activePlan: "clinic",
      billingCycle: "monthly",
      activeAddons: ["ai_dictation", "extra_storage"],
    },
    branches: [
      {
        id: "branch-lagos-main",
        name: "Lagos Main Clinic",
        location: "Lekki, Lagos",
        chairCount: 3,
        phone: "+234 800 000 0001",
      },
    ],
    customRoles: [
      {
        id: "role-treatment-coordinator",
        name: "Treatment Coordinator",
        permissions: ["patients", "appointments", "billing", "messages", "reports"],
      },
    ],
    integrations: {
      pacsUrl: "",
      webhookUrl: "",
      apiKeyLabel: "HDB-LIVE-KEY",
      emailProvider: "resend",
      senderEmail: "",
      smsProvider: "termii",
      smsSenderId: "",
      whatsappProvider: "meta",
      whatsappPhoneNumberId: "",
      supportEmail: "support@hdb.local",
    },
    branding: {
      clinicName: "HDB Dental Hub",
      customDomain: "clinic.hdb.local",
      accentColor: "#1d9e75",
      logoText: "HDB",
    },
    claims: [
      {
        id: "claim-seed-1",
        patientKey: "fatimah",
        patientName: "Fatimah Lawal",
        payer: "AXA Mansard",
        amount: "N45,000",
        status: "Submitted",
        submittedAt: "Apr 4, 2026",
      },
    ],
    reminderCampaigns: [],
    supportTickets: [
      {
        id: "support-seed-1",
        title: "Initial onboarding review",
        priority: "Priority",
        status: "Open",
        createdAt: "Apr 5, 2026",
      },
    ],
    onboardingChecklist: [
      { id: "migration", label: "Patient data migration", completed: false },
      { id: "training", label: "Team onboarding session", completed: false },
      { id: "branding", label: "Branding and domain setup", completed: false },
      { id: "go_live", label: "Go-live readiness review", completed: false },
    ],
    auditLogs: [
      {
        id: "audit-seed-1",
        time: new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }),
        actor: "System",
        role: "SYSTEM",
        action: "Business console initialized",
        detail: "Starter business operations toolkit is ready.",
      },
    ],
  };
}

export function loadBusinessConsole() {
  const defaults = buildDefaultBusinessConsole();
  if (typeof window === "undefined") return defaults;

  try {
    const raw = window.localStorage.getItem(BUSINESS_CONSOLE_KEY);
    if (!raw) {
      persistBusinessConsole(defaults);
      return defaults;
    }

    const parsed = JSON.parse(raw);
    return {
      ...defaults,
      ...parsed,
      subscription: {
        ...defaults.subscription,
        ...(parsed.subscription ?? {}),
      },
      integrations: {
        ...defaults.integrations,
        ...(parsed.integrations ?? {}),
      },
      branding: {
        ...defaults.branding,
        ...(parsed.branding ?? {}),
      },
      branches: Array.isArray(parsed.branches) && parsed.branches.length ? parsed.branches : defaults.branches,
      customRoles: Array.isArray(parsed.customRoles) ? parsed.customRoles : defaults.customRoles,
      claims: Array.isArray(parsed.claims) ? parsed.claims : defaults.claims,
      reminderCampaigns: Array.isArray(parsed.reminderCampaigns) ? parsed.reminderCampaigns : defaults.reminderCampaigns,
      supportTickets: Array.isArray(parsed.supportTickets) ? parsed.supportTickets : defaults.supportTickets,
      onboardingChecklist: Array.isArray(parsed.onboardingChecklist) ? parsed.onboardingChecklist : defaults.onboardingChecklist,
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : defaults.auditLogs,
    };
  } catch {
    return defaults;
  }
}

export function persistBusinessConsole(value) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(BUSINESS_CONSOLE_KEY, JSON.stringify(value));
}

export function formatNaira(value) {
  return `N${Number(value ?? 0).toLocaleString()}`;
}

export function calculateSubscriptionTotal(subscription) {
  const plan = planCatalog.find((item) => item.id === subscription.activePlan) ?? planCatalog[0];
  const useAnnual = subscription.billingCycle === "annual";
  const planPrice = useAnnual ? plan.annualPrice : plan.monthlyPrice;
  const addonsTotal = addonCatalog
    .filter((addon) => (subscription.activeAddons ?? []).includes(addon.id))
    .reduce((total, addon) => total + (useAnnual ? addon.annualPrice : addon.monthlyPrice), 0);

  return {
    planPrice,
    addonsTotal,
    grandTotal: planPrice + addonsTotal,
  };
}

export function calculateStorageUsage(patients = [], subscription = {}) {
  const imageCount = patients.reduce((total, patient) => {
    const visitImages = (patient.clinicalRecords ?? []).reduce((sum, record) => sum + (record.images?.length ?? 0), 0);
    const archiveImages = patient.imagingStudies?.length ?? 0;
    const labImages = (patient.labFiles ?? []).filter((file) => file.url).length;
    return total + visitImages + archiveImages + labImages;
  }, 0);

  const baseQuota =
    subscription.activePlan === "starter"
      ? 50
      : subscription.activePlan === "clinic"
        ? 200
        : 750;
  const bonusQuota = (subscription.activeAddons ?? []).includes("extra_storage") ? 250 : 0;
  const usedGb = Number((imageCount * 0.35).toFixed(1));

  return {
    imageCount,
    usedGb,
    totalGb: baseQuota + bonusQuota,
  };
}
