import { useMemo, useState } from "react";
import { addonCatalog, calculateStorageUsage, calculateSubscriptionTotal, formatNaira, planCatalog } from "./businessConsole";
import { StatusBadge } from "./dashboardHelpers";

export function ReportsPage({ appointments, businessConfig, messages, patients }) {
  const branchRows = useMemo(() => {
    const grouped = patients.reduce((rows, patient) => {
      const branchName = patient.location || "Unassigned";
      if (!rows[branchName]) {
        rows[branchName] = {
          branch: branchName,
          patients: 0,
          outstanding: 0,
          appointments: 0,
        };
      }
      rows[branchName].patients += 1;
      rows[branchName].outstanding += parseMoney(patient.billingSummary?.[0]?.value);
      rows[branchName].appointments += appointments.filter((appointment) => appointment.patientId === patient.id).length;
      return rows;
    }, {});
    return Object.values(grouped).sort((left, right) => right.outstanding - left.outstanding);
  }, [appointments, patients]);

  const claimsRows = businessConfig.claims ?? [];
  const outstandingTotal = patients.reduce((sum, patient) => sum + parseMoney(patient.billingSummary?.[0]?.value), 0);
  const activeTreatmentPlans = patients.reduce((sum, patient) => sum + (patient.plan?.length ?? 0), 0);
  const pendingLabs = patients.reduce((sum, patient) => sum + (patient.labFiles ?? []).filter((file) => file.tone === "pending").length, 0);
  const imagingCount = patients.reduce((sum, patient) => sum + (patient.imagingStudies?.length ?? 0), 0);
  const reminderCampaigns = businessConfig.reminderCampaigns ?? [];

  return (
    <div className="product-page">
      <div className="page-hero">
        <div>
          <div className="page-kicker">Reports</div>
          <h2 className="page-heading">Operational and revenue intelligence</h2>
          <p className="page-copy">Use live clinic data to support plan upsells, branch performance reviews, and follow-up decisions.</p>
        </div>
      </div>
      <div className="product-grid three-up">
        <section className="panel-card stat">
          <h3>{patients.length}</h3>
          <p>Active patients in the digital folder</p>
        </section>
        <section className="panel-card stat">
          <h3>{formatNaira(outstandingTotal)}</h3>
          <p>Outstanding revenue to recover</p>
        </section>
        <section className="panel-card stat">
          <h3>{imagingCount}</h3>
          <p>Archived imaging studies ready to review</p>
        </section>
      </div>
      <div className="product-grid two-up">
        <section className="panel-card">
          <div className="panel-head">
            <div>
              <h3>Practice Performance</h3>
              <p>Core indicators that justify Starter, Clinic, and Pro pricing.</p>
            </div>
          </div>
          <div className="stack-list">
            <div className="mini-card">
              <strong>{appointments.length} appointments</strong>
              <span>Scheduled visits across the current working day.</span>
            </div>
            <div className="mini-card">
              <strong>{activeTreatmentPlans} treatment plan items</strong>
              <span>Procedures currently tracked in patient folders.</span>
            </div>
            <div className="mini-card">
              <strong>{pendingLabs} pending lab items</strong>
              <span>Lab tracking workload for the Clinic plan.</span>
            </div>
            <div className="mini-card">
              <strong>{messages.length} team messages</strong>
              <span>Internal coordination activity captured in the communication hub.</span>
            </div>
          </div>
        </section>
        <section className="panel-card">
          <div className="panel-head">
            <div>
              <h3>Reminder and Claims Add-ons</h3>
              <p>Usage signals for monetizable add-on services.</p>
            </div>
          </div>
          <div className="stack-list">
            <div className="mini-card">
              <strong>{reminderCampaigns.length} reminder campaigns</strong>
              <span>WhatsApp/SMS reminder batches created from the business console.</span>
            </div>
            <div className="mini-card">
              <strong>{claimsRows.length} insurance claims</strong>
              <span>Claims workflow records currently tracked.</span>
            </div>
            <div className="mini-card">
              <strong>{claimsRows.filter((claim) => claim.status === "Approved").length} approved claims</strong>
              <span>Converted insurance claims ready for reconciliation.</span>
            </div>
          </div>
        </section>
      </div>
      <section className="panel-card">
        <div className="panel-head">
          <div>
            <h3>Branch Revenue Snapshot</h3>
            <p>Uses patient location as the active branch marker for multi-location reporting.</p>
          </div>
        </div>
        <div className="entity-list">
          {branchRows.map((row) => (
            <div className="entity-row static" key={row.branch}>
              <div className="entity-main">
                <div className="entity-title">{row.branch}</div>
                <div className="entity-meta">
                  {row.patients} patient{row.patients === 1 ? "" : "s"} | {row.appointments} appointment{row.appointments === 1 ? "" : "s"} | Outstanding {formatNaira(row.outstanding)}
                </div>
              </div>
            </div>
          ))}
          {!branchRows.length ? <div className="empty-state">No branch-tagged patient locations available yet.</div> : null}
        </div>
      </section>
    </div>
  );
}

export function BusinessPage({
  businessConfig,
  communications = [],
  communicationsStatus = "idle",
  currentUser,
  onAddBranch,
  onAddClaim,
  onAddCustomRole,
  onAddSupportTicket,
  onExportBusinessData,
  onExportClinicData,
  onQueueReminders,
  onRefreshCommunications,
  onRemoveBranch,
  onRemoveCustomRole,
  onSendCommunication,
  onToggleAddon,
  onToggleOnboardingItem,
  onUpdateBranding,
  onUpdateClaimStatus,
  onUpdateIntegrations,
  onUpdateSubscription,
  patients,
}) {
  const [branchForm, setBranchForm] = useState({ name: "", location: "", chairCount: "3", phone: "" });
  const [roleForm, setRoleForm] = useState({ name: "", permissions: ["patients", "appointments", "reports"] });
  const [claimForm, setClaimForm] = useState({
    patientKey: patients[0]?.key ?? "",
    payer: "",
    amount: "N0",
  });
  const [integrationDraft, setIntegrationDraft] = useState(businessConfig.integrations);
  const [brandingDraft, setBrandingDraft] = useState(businessConfig.branding);
  const [supportDraft, setSupportDraft] = useState({ title: "" });
  const [communicationForm, setCommunicationForm] = useState({
    patientKey: patients[0]?.key ?? "",
    channel: "email",
    subject: "Appointment reminder",
    content: "Hello, this is a reminder from your dental clinic.",
  });
  const totals = calculateSubscriptionTotal(businessConfig.subscription);
  const storageUsage = calculateStorageUsage(patients, businessConfig.subscription);
  const activePlan = planCatalog.find((plan) => plan.id === businessConfig.subscription.activePlan) ?? planCatalog[0];

  return (
    <div className="product-page">
      <div className="page-hero">
        <div>
          <div className="page-kicker">Business</div>
          <h2 className="page-heading">Subscription packaging and growth operations</h2>
          <p className="page-copy">Everything needed to price, sell, and operate Starter, Clinic, and Pro from one admin surface.</p>
        </div>
        <div className="action-row">
          <button className="btn" onClick={onExportClinicData} type="button">Export Clinic JSON</button>
          <button className="btn btn-primary" onClick={onExportBusinessData} type="button">Export Business Config</button>
        </div>
      </div>

      <div className="product-grid two-up">
        <section className="panel-card">
          <div className="panel-head">
            <div>
              <h3>Plans and Pricing</h3>
              <p>{currentUser?.role === "ADMIN" ? "Admin can change the commercial package." : "Commercial structure visible to clinical leadership."}</p>
            </div>
          </div>
          <div className="stack-list">
            {planCatalog.map((plan) => {
              const isActive = businessConfig.subscription.activePlan === plan.id;
              const price = businessConfig.subscription.billingCycle === "annual" ? plan.annualPrice : plan.monthlyPrice;
              return (
                <button
                  className="mini-card"
                  key={plan.id}
                  onClick={() => onUpdateSubscription({ activePlan: plan.id })}
                  style={{
                    alignItems: "flex-start",
                    border: isActive ? "1px solid var(--teal)" : "1px solid var(--border)",
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                  type="button"
                >
                  <strong>{plan.name}</strong>
                  <span>{plan.subtitle}</span>
                  <span>{formatNaira(price)} / {businessConfig.subscription.billingCycle === "annual" ? "year" : "month"}</span>
                  <span style={{ color: "var(--text-3)" }}>{plan.features.join(" | ")}</span>
                </button>
              );
            })}
            <div className="action-row">
              <button className={`btn ${businessConfig.subscription.billingCycle === "monthly" ? "btn-primary" : ""}`} onClick={() => onUpdateSubscription({ billingCycle: "monthly" })} type="button">Monthly</button>
              <button className={`btn ${businessConfig.subscription.billingCycle === "annual" ? "btn-primary" : ""}`} onClick={() => onUpdateSubscription({ billingCycle: "annual" })} type="button">Annual</button>
            </div>
            <div className="mini-card accent">
              <strong>Current package total</strong>
              <span>{formatNaira(totals.grandTotal)} including active add-ons.</span>
              <span style={{ color: "var(--text-3)" }}>{activePlan.name} plan + {businessConfig.subscription.activeAddons.length} add-on{businessConfig.subscription.activeAddons.length === 1 ? "" : "s"}.</span>
            </div>
          </div>
        </section>

        <section className="panel-card">
          <div className="panel-head">
            <div>
              <h3>Add-ons</h3>
              <p>Monetizable modules that expand the digital folder.</p>
            </div>
          </div>
          <div className="stack-list">
            {addonCatalog.map((addon) => {
              const enabled = businessConfig.subscription.activeAddons.includes(addon.id);
              const price = businessConfig.subscription.billingCycle === "annual" ? addon.annualPrice : addon.monthlyPrice;
              return (
                <div className="mini-card" key={addon.id} style={{ border: "1px solid var(--border)" }}>
                  <strong>{addon.name}</strong>
                  <span>{formatNaira(price)}{addon.kind === "one_time" ? " one-time" : ` / ${businessConfig.subscription.billingCycle === "annual" ? "year" : "month"}`}</span>
                  <div className="action-row">
                    <StatusBadge label={enabled ? "Active" : "Inactive"} tone={enabled ? "completed" : "scheduled"} />
                    <button className="btn btn-sm" onClick={() => onToggleAddon(addon.id)} type="button">{enabled ? "Remove" : "Activate"}</button>
                  </div>
                </div>
              );
            })}
            <div className="mini-card">
              <strong>Image storage usage</strong>
              <span>{storageUsage.usedGb}GB used of {storageUsage.totalGb}GB across {storageUsage.imageCount} image asset{storageUsage.imageCount === 1 ? "" : "s"}.</span>
            </div>
          </div>
        </section>
      </div>

      <div className="product-grid two-up">
        <section className="panel-card">
          <div className="panel-head">
            <div>
              <h3>Multi-Branch Setup</h3>
              <p>Manage branches that support the Pro / Multi-Branch package.</p>
            </div>
          </div>
          <div className="inline-form">
            <input placeholder="Branch name" value={branchForm.name} onChange={(event) => setBranchForm((current) => ({ ...current, name: event.target.value }))} />
            <input placeholder="Location" value={branchForm.location} onChange={(event) => setBranchForm((current) => ({ ...current, location: event.target.value }))} />
            <input placeholder="Chairs" value={branchForm.chairCount} onChange={(event) => setBranchForm((current) => ({ ...current, chairCount: event.target.value }))} />
            <input placeholder="Phone" value={branchForm.phone} onChange={(event) => setBranchForm((current) => ({ ...current, phone: event.target.value }))} />
            <button
              className="btn btn-primary"
              onClick={() => {
                if (!branchForm.name.trim()) return;
                onAddBranch(branchForm);
                setBranchForm({ name: "", location: "", chairCount: "3", phone: "" });
              }}
              type="button"
            >
              Add Branch
            </button>
          </div>
          <div className="stack-list">
            {businessConfig.branches.map((branch) => (
              <div className="mini-card" key={branch.id}>
                <strong>{branch.name}</strong>
                <span>{branch.location} | {branch.chairCount} chairs | {branch.phone}</span>
                <div className="action-row">
                  <button className="btn btn-sm" onClick={() => onRemoveBranch(branch.id)} type="button">Remove</button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel-card">
          <div className="panel-head">
            <div>
              <h3>Custom Roles</h3>
              <p>Create reusable access profiles for larger clinic teams.</p>
            </div>
          </div>
          <div className="inline-form">
            <input placeholder="Role name" value={roleForm.name} onChange={(event) => setRoleForm((current) => ({ ...current, name: event.target.value }))} />
            <select value={roleForm.permissions[0] ?? "patients"} onChange={(event) => setRoleForm((current) => ({ ...current, permissions: [event.target.value] }))}>
              {["patients", "appointments", "billing", "messages", "reports", "images"].map((permission) => (
                <option key={permission} value={permission}>{permission}</option>
              ))}
            </select>
            <button
              className="btn btn-primary"
              onClick={() => {
                if (!roleForm.name.trim()) return;
                onAddCustomRole(roleForm);
                setRoleForm({ name: "", permissions: ["patients", "appointments", "reports"] });
              }}
              type="button"
            >
              Save Role
            </button>
          </div>
          <div className="stack-list">
            {businessConfig.customRoles.map((role) => (
              <div className="mini-card" key={role.id}>
                <strong>{role.name}</strong>
                <span>{role.permissions.join(", ")}</span>
                <div className="action-row">
                  <button className="btn btn-sm" onClick={() => onRemoveCustomRole(role.id)} type="button">Delete</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="product-grid two-up">
        <section className="panel-card">
          <div className="panel-head">
            <div>
              <h3>Patient Communications</h3>
              <p>Send live email, SMS, or WhatsApp messages directly from the digital folder.</p>
            </div>
            <button className="btn btn-sm" onClick={onRefreshCommunications} type="button">Refresh Log</button>
          </div>
          <div className="inline-form">
            <select value={communicationForm.patientKey} onChange={(event) => setCommunicationForm((current) => ({ ...current, patientKey: event.target.value }))}>
              {patients.map((patient) => (
                <option key={patient.key} value={patient.key}>{patient.name}</option>
              ))}
            </select>
            <select value={communicationForm.channel} onChange={(event) => setCommunicationForm((current) => ({ ...current, channel: event.target.value }))}>
              {["email", "sms", "whatsapp"].map((channel) => (
                <option key={channel} value={channel}>{channel.toUpperCase()}</option>
              ))}
            </select>
            <input
              placeholder="Subject"
              value={communicationForm.subject}
              onChange={(event) => setCommunicationForm((current) => ({ ...current, subject: event.target.value }))}
            />
          </div>
          <textarea
            style={{ width: "100%", minHeight: 110, padding: "10px 12px", borderRadius: "var(--r)", border: "1px solid var(--border)", resize: "vertical" }}
            value={communicationForm.content}
            onChange={(event) => setCommunicationForm((current) => ({ ...current, content: event.target.value }))}
          />
          <div className="action-row" style={{ marginTop: 12 }}>
            <button
              className="btn btn-primary"
              onClick={() => onSendCommunication(communicationForm)}
              type="button"
            >
              Send {communicationForm.channel.toUpperCase()}
            </button>
            <span style={{ fontSize: 11, color: "var(--text-3)" }}>
              Status: {communicationsStatus}
            </span>
          </div>
        </section>

        <section className="panel-card">
          <div className="panel-head">
            <div>
              <h3>Recent Delivery Log</h3>
              <p>Tracks outbound communication status by provider.</p>
            </div>
          </div>
          <div className="stack-list">
            {communications.slice(0, 8).map((item) => (
              <div className="mini-card" key={item.id}>
                <strong>{item.patientName || item.recipient}</strong>
                <span>{item.channel.toUpperCase()} | {item.provider} | {item.recipient}</span>
                <div className="action-row">
                  <StatusBadge label={item.status} tone={item.status === "sent" || item.status === "delivered" ? "completed" : item.status === "failed" ? "unpaid" : "scheduled"} />
                  <span style={{ fontSize: 10, color: "var(--text-3)" }}>{new Date(item.createdAt).toLocaleString()}</span>
                </div>
                {item.error ? <span style={{ color: "var(--red)" }}>{item.error}</span> : null}
              </div>
            ))}
            {!communications.length ? <div className="empty-state">No outbound communication has been sent yet.</div> : null}
          </div>
        </section>
      </div>

      <div className="product-grid two-up">
        <section className="panel-card">
          <div className="panel-head">
            <div>
              <h3>Integrations and Reminder Channels</h3>
              <p>Operational settings for PACS, API hooks, WhatsApp, and SMS workflows.</p>
            </div>
          </div>
          <div className="form-grid">
            <label>
              Email Provider
              <input value={integrationDraft.emailProvider} onChange={(event) => setIntegrationDraft((current) => ({ ...current, emailProvider: event.target.value }))} />
            </label>
            <label>
              Sender Email
              <input value={integrationDraft.senderEmail} onChange={(event) => setIntegrationDraft((current) => ({ ...current, senderEmail: event.target.value }))} />
            </label>
            <label>
              PACS URL
              <input value={integrationDraft.pacsUrl} onChange={(event) => setIntegrationDraft((current) => ({ ...current, pacsUrl: event.target.value }))} />
            </label>
            <label>
              SMS Sender ID
              <input value={integrationDraft.smsSenderId} onChange={(event) => setIntegrationDraft((current) => ({ ...current, smsSenderId: event.target.value }))} />
            </label>
            <label>
              Webhook URL
              <input value={integrationDraft.webhookUrl} onChange={(event) => setIntegrationDraft((current) => ({ ...current, webhookUrl: event.target.value }))} />
            </label>
            <label>
              API Key Label
              <input value={integrationDraft.apiKeyLabel} onChange={(event) => setIntegrationDraft((current) => ({ ...current, apiKeyLabel: event.target.value }))} />
            </label>
            <label>
              WhatsApp Provider
              <input value={integrationDraft.whatsappProvider} onChange={(event) => setIntegrationDraft((current) => ({ ...current, whatsappProvider: event.target.value }))} />
            </label>
            <label>
              SMS Provider
              <input value={integrationDraft.smsProvider} onChange={(event) => setIntegrationDraft((current) => ({ ...current, smsProvider: event.target.value }))} />
            </label>
            <label>
              WhatsApp Phone Number ID
              <input value={integrationDraft.whatsappPhoneNumberId} onChange={(event) => setIntegrationDraft((current) => ({ ...current, whatsappPhoneNumberId: event.target.value }))} />
            </label>
            <label>
              Support Email
              <input value={integrationDraft.supportEmail} onChange={(event) => setIntegrationDraft((current) => ({ ...current, supportEmail: event.target.value }))} />
            </label>
          </div>
          <div className="action-row" style={{ marginTop: 12 }}>
            <button className="btn btn-primary" onClick={() => onUpdateIntegrations(integrationDraft)} type="button">Save Integrations</button>
            <button className="btn" onClick={() => onQueueReminders("whatsapp")} type="button">Send WhatsApp Reminders</button>
            <button className="btn" onClick={() => onQueueReminders("sms")} type="button">Send SMS Reminders</button>
            <button className="btn" onClick={() => onQueueReminders("email")} type="button">Send Email Reminders</button>
          </div>
        </section>

        <section className="panel-card">
          <div className="panel-head">
            <div>
              <h3>Branding and White-Label</h3>
              <p>Support the custom domain and white-label add-on directly in the app shell.</p>
            </div>
          </div>
          <div className="form-grid">
            <label>
              Clinic Name
              <input value={brandingDraft.clinicName} onChange={(event) => setBrandingDraft((current) => ({ ...current, clinicName: event.target.value }))} />
            </label>
            <label>
              Custom Domain
              <input value={brandingDraft.customDomain} onChange={(event) => setBrandingDraft((current) => ({ ...current, customDomain: event.target.value }))} />
            </label>
            <label>
              Accent Color
              <input type="color" value={brandingDraft.accentColor} onChange={(event) => setBrandingDraft((current) => ({ ...current, accentColor: event.target.value }))} />
            </label>
            <label>
              Logo Text
              <input value={brandingDraft.logoText} onChange={(event) => setBrandingDraft((current) => ({ ...current, logoText: event.target.value }))} />
            </label>
          </div>
          <div className="action-row" style={{ marginTop: 12 }}>
            <button className="btn btn-primary" onClick={() => onUpdateBranding(brandingDraft)} type="button">Save Branding</button>
          </div>
          <div className="mini-card accent" style={{ marginTop: 12 }}>
            <strong>{brandingDraft.clinicName}</strong>
            <span>{brandingDraft.customDomain}</span>
            <span style={{ color: brandingDraft.accentColor }}>Accent preview | {brandingDraft.logoText}</span>
          </div>
        </section>
      </div>

      <div className="product-grid two-up">
        <section className="panel-card">
          <div className="panel-head">
            <div>
              <h3>Insurance Claims Workflow</h3>
              <p>Track submitted, approved, and paid insurance claims as an add-on service.</p>
            </div>
          </div>
          <div className="inline-form">
            <select value={claimForm.patientKey} onChange={(event) => setClaimForm((current) => ({ ...current, patientKey: event.target.value }))}>
              {patients.map((patient) => (
                <option key={patient.key} value={patient.key}>{patient.name}</option>
              ))}
            </select>
            <input placeholder="Payer" value={claimForm.payer} onChange={(event) => setClaimForm((current) => ({ ...current, payer: event.target.value }))} />
            <input placeholder="Amount" value={claimForm.amount} onChange={(event) => setClaimForm((current) => ({ ...current, amount: event.target.value }))} />
            <button
              className="btn btn-primary"
              onClick={() => {
                if (!claimForm.patientKey || !claimForm.payer.trim()) return;
                onAddClaim(claimForm);
                setClaimForm((current) => ({ ...current, payer: "", amount: "N0" }));
              }}
              type="button"
            >
              Create Claim
            </button>
          </div>
          <div className="stack-list">
            {businessConfig.claims.map((claim) => (
              <div className="mini-card" key={claim.id}>
                <strong>{claim.patientName}</strong>
                <span>{claim.payer} | {claim.amount} | {claim.submittedAt}</span>
                <div className="action-row">
                  <StatusBadge label={claim.status} tone={claim.status === "Approved" ? "completed" : claim.status === "Paid" ? "paid" : "scheduled"} />
                  <select value={claim.status} onChange={(event) => onUpdateClaimStatus(claim.id, event.target.value)}>
                    {["Submitted", "Approved", "Paid", "Rejected"].map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel-card">
          <div className="panel-head">
            <div>
              <h3>Migration, Onboarding, and Training</h3>
              <p>Operational checklist for paid onboarding and go-live support.</p>
            </div>
          </div>
          <div className="stack-list">
            {businessConfig.onboardingChecklist.map((item) => (
              <label className="mini-card" key={item.id} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <input checked={item.completed} onChange={() => onToggleOnboardingItem(item.id)} type="checkbox" />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </section>
      </div>

      <div className="product-grid two-up">
        <section className="panel-card">
          <div className="panel-head">
            <div>
              <h3>Priority Support</h3>
              <p>Operational queue for Pro support commitments and escalation tracking.</p>
            </div>
          </div>
          <div className="inline-form">
            <input placeholder="Support request title" value={supportDraft.title} onChange={(event) => setSupportDraft({ title: event.target.value })} />
            <button
              className="btn btn-primary"
              onClick={() => {
                if (!supportDraft.title.trim()) return;
                onAddSupportTicket(supportDraft.title);
                setSupportDraft({ title: "" });
              }}
              type="button"
            >
              Log Support Ticket
            </button>
          </div>
          <div className="stack-list">
            {businessConfig.supportTickets?.map((ticket) => (
              <div className="mini-card" key={ticket.id}>
                <strong>{ticket.title}</strong>
                <span>{ticket.priority} | {ticket.status} | {ticket.createdAt}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel-card">
          <div className="panel-head">
            <div>
              <h3>Commercial Readiness</h3>
              <p>Quick proof that the monetizable stack is present in the product.</p>
            </div>
          </div>
          <div className="stack-list">
            <div className="mini-card">
              <strong>Starter ready</strong>
              <span>Patients, appointments, charting, notes, billing, and image viewing are active.</span>
            </div>
            <div className="mini-card">
              <strong>Clinic ready</strong>
              <span>Staff access, treatment plans, lab tracking, reminders, reports, and imaging workspace are active.</span>
            </div>
            <div className="mini-card">
              <strong>Pro ready</strong>
              <span>Branches, analytics, audit logs, custom roles, integrations, support queue, and export tools are active.</span>
            </div>
          </div>
        </section>
      </div>

      <section className="panel-card">
        <div className="panel-head">
          <div>
            <h3>Audit Log</h3>
            <p>Tracks commercial and operational changes for enterprise-grade accountability.</p>
          </div>
        </div>
        <div className="stack-list">
          {businessConfig.auditLogs.map((entry) => (
            <div className="mini-card" key={entry.id}>
              <strong>{entry.action}</strong>
              <span>{entry.time} | {entry.actor} | {entry.role}</span>
              <span>{entry.detail}</span>
            </div>
          ))}
          {!businessConfig.auditLogs.length ? <div className="empty-state">No audit events captured yet.</div> : null}
        </div>
      </section>
    </div>
  );
}

function parseMoney(value) {
  return Number(String(value ?? "0").replace(/[^0-9.-]+/g, "")) || 0;
}
