import { chartPathologyOptions, statusStyles, toothColors } from "./dashboardData";

export function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function tabLabel(tab) {
  if (tab === "images") return "Images & Labs";
  if (tab === "plan") return "Treatment Plan";
  if (tab === "chart") return "Dental Chart";
  return capitalize(tab);
}

export function flagClass(flag) {
  const value = flag.toLowerCase();
  if (value.includes("allergy") || value.includes("latex") || value.includes("penicillin")) return "flag flag-allergy";
  if (value.includes("metformin") || value.includes("amlodipine") || value.includes("med")) return "flag flag-med";
  return "flag flag-note";
}

export function StatusBadge({ label, tone }) {
  const style = statusStyles[tone];

  return (
    <span
      style={{
        fontSize: 10,
        padding: "2px 6px",
        borderRadius: 20,
        background: style.background,
        color: style.color,
      }}
    >
      {label}
    </span>
  );
}

export function InfoCard({ children, title }) {
  return (
    <div style={{ background: "var(--gray-50)", borderRadius: "var(--r)", padding: 12 }}>
      <div
        style={{
          fontSize: 11,
          color: "var(--text-3)",
          marginBottom: 6,
          textTransform: "uppercase",
          letterSpacing: 0.5,
        }}
      >
        {title}
      </div>
      {children}
    </div>
  );
}

export function ToothButton({ onSelect, tooth }) {
  const toothStyle = toothColors[tooth.s] ?? toothColors.healthy;
  const style = {
    background: toothStyle.background,
    borderColor: toothStyle.borderColor,
    color: toothStyle.textColor ?? "var(--text)",
    fontWeight: tooth.s === "healthy" ? 500 : 700,
  };

  return (
    <button className={`tooth-btn ${tooth.s}`} onClick={() => onSelect({ number: tooth.n, status: tooth.s })} style={style} title={`#${tooth.n}`} type="button">
      <span className="tooth-num">{tooth.n}</span>
    </button>
  );
}

export function MiniChart({ groups, onSelectTooth }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      {groups.map((group, index) => (
        <div key={index}>
          {index === 2 ? <div style={{ borderTop: "1px dashed var(--gray-100)", margin: "2px 0 4px" }} /> : null}
          <div style={{ display: "flex", gap: 2, justifyContent: "center" }}>
            {group.map((tooth) => {
              const toothStyle = toothColors[tooth.s] ?? toothColors.healthy;
              return (
                <button
                  key={tooth.n}
                  onClick={() => onSelectTooth({ number: tooth.n, status: tooth.s })}
                  style={{
                    width: 17,
                    height: 22,
                    borderRadius: 3,
                    border: `1px solid ${toothStyle.borderColor}`,
                    cursor: "pointer",
                    transition: "all .15s",
                    flexShrink: 0,
                    background: toothStyle.background,
                  }}
                  title={`#${tooth.n}`}
                  type="button"
                />
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

const pathologyLabelMap = Object.fromEntries(chartPathologyOptions.map((option) => [option.value, option.label]));
const pathologyOrderMap = new Map(chartPathologyOptions.map((option, index) => [option.value, index]));

export function formatFindingLabel(value = "") {
  return pathologyLabelMap[value] ?? value
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function buildPathologyRows(chartMap = {}) {
  const groupedFindings = Object.entries(chartMap).reduce((rows, [tooth, status]) => {
    if (!status || status === "healthy") return rows;
    if (!rows[status]) {
      rows[status] = {
        status,
        label: formatFindingLabel(status),
        teeth: [],
        count: 0,
      };
    }
    rows[status].teeth.push(`#${tooth}`);
    rows[status].count += 1;
    return rows;
  }, {});

  return Object.values(groupedFindings).sort((left, right) => {
    const leftOrder = pathologyOrderMap.get(left.status) ?? Number.MAX_SAFE_INTEGER;
    const rightOrder = pathologyOrderMap.get(right.status) ?? Number.MAX_SAFE_INTEGER;
    if (leftOrder !== rightOrder) return leftOrder - rightOrder;
    return left.label.localeCompare(right.label);
  });
}

export function summarizeChartFindings(chartMap = {}, emptyText = "No teeth have been charted yet.") {
  const rows = buildPathologyRows(chartMap);
  if (!rows.length) return emptyText;
  return rows.map((row) => `${row.label} on ${row.teeth.join(", ")}`).join(" | ");
}

export function NavIcon({ type }) {
  if (type === "grid") {
    return <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>;
  }
  if (type === "users") {
    return <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>;
  }
  if (type === "calendar") {
    return <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>;
  }
  if (type === "image") {
    return <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></svg>;
  }
  if (type === "billing") {
    return <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8"><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>;
  }
  if (type === "reports") {
    return <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8"><line x1="5" y1="20" x2="5" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="19" y1="20" x2="19" y2="13" /></svg>;
  }
  if (type === "briefcase") {
    return <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8"><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><line x1="3" y1="12" x2="21" y2="12" /></svg>;
  }
  return <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>;
}

export function AlertIcon({ type }) {
  if (type === "danger") {
    return <svg viewBox="0 0 24 24" fill="none" strokeWidth="2"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>;
  }
  if (type === "info") {
    return <svg viewBox="0 0 24 24" fill="none" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>;
  }
  return <svg viewBox="0 0 24 24" fill="none" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>;
}
