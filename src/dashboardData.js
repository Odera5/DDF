export const tabs = ["overview", "chart", "images", "plan", "billing", "notes"];

export const navItems = [
  { id: "dashboard", label: "Dashboard", icon: "grid" },
  { id: "patients", label: "Patients", icon: "users", dot: true },
  { id: "calendar", label: "Calendar", icon: "calendar" },
  { id: "images", label: "Images", icon: "image" },
  { id: "billing", label: "Billing", icon: "billing" },
  { id: "reports", label: "Reports", icon: "reports" },
  { id: "business", label: "Business", icon: "briefcase" },
  { id: "messages", label: "Messages", icon: "messages", dot: true },
];

export const metrics = [
  { label: "Today's Patients", value: "14", badge: "Up 3 vs Mon", badgeClass: "badge-up" },
  { label: "Completed", value: "6", sub: "8 remaining", subColor: "var(--teal)" },
  { label: "New Patients (month)", value: "23", badge: "Up 18%", badgeClass: "badge-up" },
  { label: "Revenue (April)", value: "N245M", badge: "Up 12%", badgeClass: "badge-up" },
];

export const alerts = [
  { type: "danger", title: "Overdue Recalls", sub: "3 patients past 6-month recall", badge: "3" },
  { type: "warn", title: "Lab Results Pending", sub: "Zirconia crown - Osei case", badge: "!" },
  { type: "info", title: "Consent Form Missing", sub: "Chidi Mensah - surgery today" },
  { type: "warn", title: "Appointment Reminder", sub: "2 patients unconfirmed for tomorrow", badge: "2" },
];

export const appointmentTypes = {
  check: "appt-check",
  crown: "appt-crown",
  xray: "appt-xray",
  surgery: "appt-surgery",
};

export const statusStyles = {
  pending: { background: "var(--amber-l)", color: "var(--amber-d)" },
  scheduled: { background: "var(--blue-l)", color: "var(--blue-d)" },
  planned: { background: "var(--green-l)", color: "var(--green-d)" },
  completed: { background: "var(--teal-l)", color: "var(--teal-d)" },
  recall: { background: "var(--gray-50)", color: "var(--gray-400)" },
  paid: { background: "var(--teal-l)", color: "var(--teal-d)" },
  unpaid: { background: "var(--red-l)", color: "var(--red-d)" },
  ready: { background: "var(--teal-l)", color: "var(--teal-d)" },
  delivered: { background: "var(--green-l)", color: "var(--green-d)" },
  inprogress: { background: "var(--purple-l)", color: "var(--purple-d)" },
};

export const toothColors = {
  healthy: { background: "var(--surface)", borderColor: "var(--border)" },
  caries: { background: "var(--surface)", borderColor: "var(--text)" },
  fractured_tooth: { background: "var(--red-l)", borderColor: "var(--red)", textColor: "var(--red-d)" },
  tender_to_percussion: { background: "var(--amber-l)", borderColor: "var(--amber)", textColor: "var(--amber-d)" },
  mobility: { background: "var(--blue-l)", borderColor: "var(--blue)", textColor: "var(--blue-d)" },
  missing_tooth: { background: "var(--gray-50)", borderColor: "var(--gray-400)", textColor: "var(--gray-400)" },
  retained_root: { background: "var(--coral-l)", borderColor: "var(--coral)", textColor: "var(--coral-d)" },
  discoloration: { background: "var(--purple-l)", borderColor: "var(--purple)", textColor: "var(--purple-d)" },
  calculus: { background: "var(--teal-l)", borderColor: "var(--teal)", textColor: "var(--teal-d)" },
  swelling: { background: "var(--green-l)", borderColor: "var(--green)", textColor: "var(--green-d)" },
};

export const chartPathologyOptions = [
  { value: "caries", label: "Caries" },
  { value: "fractured_tooth", label: "Fractured Tooth" },
  { value: "tender_to_percussion", label: "Tender to Percussion" },
  { value: "mobility", label: "Mobility" },
  { value: "missing_tooth", label: "Missing Tooth" },
  { value: "retained_root", label: "Retained Root" },
  { value: "discoloration", label: "Discoloration" },
  { value: "calculus", label: "Calculus" },
  { value: "swelling", label: "Swelling" },
  { value: "healthy", label: "Healthy" },
];

export const legendItems = [
  { label: "Check-up", color: "var(--teal)" },
  { label: "Crown", color: "var(--purple)" },
  { label: "Surgery", color: "var(--coral)" },
  { label: "Imaging", color: "var(--blue)" },
];

export const teamMessages = [
  { time: "8:47 AM", from: "Sr. Ngozi (Hyg.)", text: "Room 2 ready for Emeka. Impression trays sterilized." },
  { time: "8:32 AM", from: "Front Desk - Kemi", text: "Chidi Mensah consent form still not signed. Calling him now." },
  { time: "8:15 AM", from: "You", text: "Please confirm lab pickup for Osei crown and check with LagosDental.", highlight: true },
];

export const dentalChartRows = {
  upper: [
    { n: "18", s: "healthy" }, { n: "17", s: "healthy" }, { n: "16", s: "healthy" }, { n: "15", s: "healthy" },
    { n: "14", s: "healthy" }, { n: "13", s: "healthy" }, { n: "12", s: "healthy" }, { n: "11", s: "healthy" },
    { n: "21", s: "healthy" }, { n: "22", s: "healthy" }, { n: "23", s: "healthy" }, { n: "24", s: "healthy" },
    { n: "25", s: "healthy" }, { n: "26", s: "healthy" }, { n: "27", s: "healthy" }, { n: "28", s: "healthy" },
  ],
  lower: [
    { n: "48", s: "healthy" }, { n: "47", s: "healthy" }, { n: "46", s: "healthy" }, { n: "45", s: "healthy" },
    { n: "44", s: "healthy" }, { n: "43", s: "healthy" }, { n: "42", s: "healthy" }, { n: "41", s: "healthy" },
    { n: "31", s: "healthy" }, { n: "32", s: "healthy" }, { n: "33", s: "healthy" }, { n: "34", s: "healthy" },
    { n: "35", s: "healthy" }, { n: "36", s: "healthy" }, { n: "37", s: "healthy" }, { n: "38", s: "healthy" },
  ],
};

export const chartJawLabelStyle = {
  fontSize: 10,
  color: "var(--text-3)",
  textAlign: "center",
  marginBottom: 6,
  fontWeight: 600,
};

export const subsectionLabelStyle = {
  fontSize: 12,
  fontWeight: 600,
  marginBottom: 8,
};
