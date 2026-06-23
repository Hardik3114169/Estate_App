import { useEffect, useState } from "react";
import { propertyAPI, dashboardAPI, analyticsAPI, adminAPI, salesAPI } from "../services/api";
import { Shield, Eye, BarChart, Check, X, ShieldAlert, Users, Percent, TrendingUp, Building, MessageSquare, Calendar, UserCheck, Briefcase } from "lucide-react";

// ─── Reusable Detail Modal ────────────────────────────────────────────────────
function DetailModal({ title, icon: Icon, onClose, children }) {
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.65)",
        display: "flex", justifyContent: "center", alignItems: "center",
        zIndex: 2000, backdropFilter: "blur(4px)", padding: "1rem"
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-lg)",
          border: "1px solid var(--border-color)", width: "100%", maxWidth: "820px",
          maxHeight: "85vh", display: "flex", flexDirection: "column",
          boxShadow: "0 25px 60px rgba(0,0,0,0.5)"
        }}
      >
        {/* Header */}
        <div style={{
          padding: "1.25rem 1.75rem", borderBottom: "1px solid var(--border-color)",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          background: "linear-gradient(135deg, rgba(59,130,246,0.08) 0%, rgba(147,51,234,0.08) 100%)",
          borderRadius: "var(--radius-lg) var(--radius-lg) 0 0"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            {Icon && <Icon size={20} style={{ color: "var(--primary)" }} />}
            <h3 style={{ margin: 0, fontWeight: "700", fontSize: "1.1rem" }}>{title}</h3>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "rgba(255,255,255,0.06)", border: "1px solid var(--border-color)",
              borderRadius: "var(--radius-sm)", color: "var(--text-primary)", cursor: "pointer",
              padding: "0.3rem 0.6rem", fontSize: "1rem", lineHeight: 1, transition: "background 0.2s"
            }}
          >✕</button>
        </div>
        {/* Scrollable body */}
        <div style={{ overflowY: "auto", padding: "1.5rem", flex: 1 }}>
          {children}
        </div>
      </div>
    </div>
  );
}

// ─── Clickable Stat Card ──────────────────────────────────────────────────────
function ClickableStatCard({ value, label, color, onClick }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      className="stat-card"
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        cursor: "pointer",
        transition: "transform 0.2s, box-shadow 0.2s, border-color 0.2s",
        transform: hovered ? "translateY(-3px) scale(1.02)" : "none",
        boxShadow: hovered ? "0 8px 30px rgba(59,130,246,0.25)" : undefined,
        borderColor: hovered ? "var(--primary)" : undefined,
        position: "relative", overflow: "hidden"
      }}
    >
      {hovered && (
        <div style={{
          position: "absolute", top: "6px", right: "8px",
          fontSize: "0.65rem", color: "var(--primary)", fontWeight: "600", letterSpacing: "0.05em"
        }}>
          VIEW DETAILS ↗
        </div>
      )}
      <div className="stat-val" style={{ color: color || "var(--text-primary)" }}>{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

// ─── Demographic Card (analytics tab) ────────────────────────────────────────
function DemographicCard({ label, value, color, onClickModal }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onClick={onClickModal}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        padding: "1rem", background: "var(--bg-tertiary)", borderRadius: "var(--radius-md)",
        cursor: "pointer", transition: "transform 0.2s, box-shadow 0.2s, border-color 0.2s",
        transform: hovered ? "translateY(-2px)" : "none",
        boxShadow: hovered ? "0 6px 24px rgba(59,130,246,0.2)" : "none",
        border: `1px solid ${hovered ? "var(--primary)" : "transparent"}`, position: "relative"
      }}
    >
      {hovered && <div style={{ position: "absolute", top: "4px", right: "6px", fontSize: "0.6rem", color: "var(--primary)", fontWeight: "600" }}>VIEW ↗</div>}
      <div style={{ fontSize: "1.75rem", fontWeight: "700", color }}>{value}</div>
      <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", textTransform: "uppercase" }}>{label}</div>
    </div>
  );
}

// ─── Badge helper ─────────────────────────────────────────────────────────────
function RoleBadge({ role }) {
  const colors = {
    admin: "#ef4444", agency: "#8b5cf6", agent: "#3b82f6",
    seller: "#f59e0b", buyer: "#10b981"
  };
  return (
    <span style={{
      display: "inline-block", padding: "0.15rem 0.5rem", borderRadius: "999px",
      fontSize: "0.7rem", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.05em",
      backgroundColor: `${colors[role] || "#6b7280"}22`,
      color: colors[role] || "#6b7280", border: `1px solid ${colors[role] || "#6b7280"}44`
    }}>
      {role}
    </span>
  );
}

function StatusBadge({ ok, trueLabel = "Yes", falseLabel = "No" }) {
  return (
    <span style={{
      display: "inline-block", padding: "0.15rem 0.5rem", borderRadius: "999px",
      fontSize: "0.7rem", fontWeight: "600",
      backgroundColor: ok ? "rgba(16,185,129,0.15)" : "rgba(239,68,68,0.15)",
      color: ok ? "#10b981" : "#ef4444",
      border: `1px solid ${ok ? "#10b981" : "#ef4444"}44`
    }}>
      {ok ? trueLabel : falseLabel}
    </span>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
function AdminDashboard({ user }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState({ total_users: 0, total_properties: 0, pending_properties: 0, total_inquiries: 0, total_visits: 0 });
  const [pendingProperties, setPendingProperties] = useState([]);
  const [userStats, setUserStats] = useState({ buyers: 0, sellers: 0, admins: 0 });
  const [sellerPerformance, setSellerPerformance] = useState([]);
  const [salesStats, setSalesStats] = useState({
    total_sales: 0, total_sold_properties: 0, total_commission: 0,
    total_agencies: 0, total_agents: 0, leads_by_stage: {},
    lead_conversion_rate: 0, property_status_distribution: {},
    monthly_revenue: [], monthly_sold_properties: [], top_agents: [], top_agencies: []
  });
  const [salesHistory, setSalesHistory] = useState([]);
  const [selectedDealBuyer, setSelectedDealBuyer] = useState(null);

  // Modal state
  const [modal, setModal] = useState(null); // { type, title, data }
  const [modalLoading, setModalLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsRes, pendingRes, userRes, sellerRes, salesRes, historyRes] = await Promise.all([
        dashboardAPI.getAdmin(),
        propertyAPI.getPending(),
        analyticsAPI.getUsers(),
        analyticsAPI.getSellerPerformance(),
        adminAPI.getSalesDashboard(),
        salesAPI.getHistory(),
      ]);
      setStats(statsRes.data);
      setPendingProperties(pendingRes.data);
      setUserStats(userRes.data);
      setSellerPerformance(sellerRes.data);
      setSalesStats(salesRes.data);
      setSalesHistory(historyRes.data);
    } catch (err) {
      console.error("Error loading admin data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [user]);

  const openModal = async (type, title, icon) => {
    setModalLoading(true);
    setModal({ type, title, icon, data: null });
    try {
      const fetchers = {
        users: adminAPI.getDetailUsers,
        properties: adminAPI.getDetailProperties,
        inquiries: adminAPI.getDetailInquiries,
        visits: adminAPI.getDetailVisits,
        agencies: adminAPI.getDetailAgencies,
        agents: adminAPI.getDetailAgents,
      };
      const res = await fetchers[type]();
      setModal({ type, title, icon, data: res.data });
    } catch (err) {
      console.error("Modal fetch error:", err);
      setModal(null);
    } finally {
      setModalLoading(false);
    }
  };

  const handleApprove = async (id) => {
    try { await propertyAPI.approve(id); alert("Property approved!"); loadData(); }
    catch { alert("Failed to approve property."); }
  };
  const handleReject = async (id) => {
    if (!window.confirm("Reject this property?")) return;
    try { await propertyAPI.reject(id); alert("Property rejected."); loadData(); }
    catch { alert("Failed to reject property."); }
  };

  // ── Modal Content Renderers ────────────────────────────────────────────────
  const renderModalContent = () => {
    if (modalLoading) return (
      <div style={{ display: "flex", justifyContent: "center", padding: "3rem" }}>
        <div style={{ border: "4px solid var(--border-color)", borderTop: "4px solid var(--primary)", borderRadius: "50%", width: "36px", height: "36px", animation: "spin 1s linear infinite" }} />
      </div>
    );
    if (!modal?.data) return null;
    const { type, data } = modal;

    if (type === "users") return (
      <div className="table-container">
        <table className="table">
          <thead><tr><th>#</th><th>Name</th><th>Email</th><th>Role</th><th>Phone</th><th>Status</th></tr></thead>
          <tbody>
            {data.map(u => (
              <tr key={u.id}>
                <td style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>{u.id}</td>
                <td style={{ fontWeight: "600" }}>{u.name}</td>
                <td style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>{u.email}</td>
                <td><RoleBadge role={u.role} /></td>
                <td style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>{u.phone || "—"}</td>
                <td><StatusBadge ok={u.is_active !== false} trueLabel="Active" falseLabel="Inactive" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );

    if (type === "properties") return (
      <div className="table-container">
        <table className="table">
          <thead><tr><th>#</th><th>Title</th><th>Location</th><th>Price</th><th>Type</th><th>Owner</th><th>Approved</th><th>Available</th></tr></thead>
          <tbody>
            {data.map(p => (
              <tr key={p.id}>
                <td style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>{p.id}</td>
                <td style={{ fontWeight: "600" }}>{p.title}</td>
                <td style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>{p.locality}, {p.city}</td>
                <td style={{ fontWeight: "600", color: "var(--accent)" }}>₹{p.price?.toLocaleString("en-IN")}</td>
                <td style={{ textTransform: "capitalize", fontSize: "0.85rem" }}>{p.property_type}</td>
                <td>
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontWeight: "500", fontSize: "0.85rem" }}>{p.owner_name}</span>
                    <RoleBadge role={p.owner_role} />
                  </div>
                </td>
                <td><StatusBadge ok={p.is_approved} trueLabel="Approved" falseLabel="Pending" /></td>
                <td><StatusBadge ok={p.is_available} trueLabel="Available" falseLabel="Sold/Unavailable" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );

    if (type === "inquiries") return (
      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        {data.length === 0 ? <p style={{ color: "var(--text-muted)" }}>No inquiries yet.</p> : data.map(inq => (
          <div key={inq.id} style={{ padding: "1rem 1.25rem", background: "var(--bg-tertiary)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.4rem" }}>
              <span style={{ fontWeight: "600" }}>{inq.buyer_name} <span style={{ color: "var(--text-muted)", fontWeight: "400", fontSize: "0.8rem" }}>({inq.buyer_email})</span></span>
              <StatusBadge ok={inq.status !== "pending"} trueLabel={inq.status} falseLabel="Pending" />
            </div>
            <div style={{ fontSize: "0.85rem", color: "var(--primary)", marginBottom: "0.3rem" }}>🏠 {inq.property_title}</div>
            <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)", fontStyle: "italic" }}>"{inq.message}"</div>
          </div>
        ))}
      </div>
    );

    if (type === "visits") return (
      <div className="table-container">
        <table className="table">
          <thead><tr><th>#</th><th>Buyer</th><th>Property</th><th>Visit Date</th><th>Status</th></tr></thead>
          <tbody>
            {data.length === 0 ? <tr><td colSpan="5" style={{ textAlign: "center", color: "var(--text-muted)" }}>No visits booked yet.</td></tr> : data.map(v => (
              <tr key={v.id}>
                <td style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>{v.id}</td>
                <td style={{ fontWeight: "600" }}>{v.buyer_name}</td>
                <td style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>{v.property_title}</td>
                <td style={{ fontSize: "0.85rem" }}>{new Date(v.visit_date).toLocaleString()}</td>
                <td>
                  <span style={{
                    padding: "0.15rem 0.5rem", borderRadius: "999px", fontSize: "0.7rem", fontWeight: "600",
                    backgroundColor: v.status === "Completed" ? "rgba(16,185,129,0.15)" : v.status === "Cancelled" ? "rgba(239,68,68,0.15)" : "rgba(245,158,11,0.15)",
                    color: v.status === "Completed" ? "#10b981" : v.status === "Cancelled" ? "#ef4444" : "#f59e0b"
                  }}>{v.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );

    if (type === "agencies") return (
      <div className="table-container">
        <table className="table">
          <thead><tr><th>#</th><th>Agency</th><th>Email</th><th>Phone</th><th>Agents</th><th>Properties</th><th>Deals Closed</th><th>Total Revenue</th></tr></thead>
          <tbody>
            {data.length === 0 ? <tr><td colSpan="8" style={{ textAlign: "center", color: "var(--text-muted)" }}>No agencies registered yet.</td></tr> : data.map(ag => (
              <tr key={ag.id}>
                <td style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>{ag.id}</td>
                <td style={{ fontWeight: "700" }}>{ag.name}</td>
                <td style={{ color: "var(--text-secondary)", fontSize: "0.82rem" }}>{ag.email}</td>
                <td style={{ fontSize: "0.82rem" }}>{ag.phone || "—"}</td>
                <td style={{ textAlign: "center" }}><span style={{ fontWeight: "600", color: "var(--primary)" }}>{ag.agents}</span></td>
                <td style={{ textAlign: "center" }}>{ag.properties}</td>
                <td style={{ textAlign: "center" }}><span style={{ fontWeight: "600", color: "var(--accent)" }}>{ag.deals_closed}</span></td>
                <td style={{ fontWeight: "700", color: "var(--success)" }}>₹{ag.total_revenue?.toLocaleString("en-IN")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );

    if (type === "agents") return (
      <div className="table-container">
        <table className="table">
          <thead><tr><th>#</th><th>Name</th><th>Email</th><th>Agency</th><th>Phone</th><th>Deals</th><th>Commission Earned</th><th>Active</th></tr></thead>
          <tbody>
            {data.length === 0 ? <tr><td colSpan="8" style={{ textAlign: "center", color: "var(--text-muted)" }}>No agents registered yet.</td></tr> : data.map(ag => (
              <tr key={ag.id}>
                <td style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>{ag.id}</td>
                <td style={{ fontWeight: "700" }}>{ag.name}</td>
                <td style={{ color: "var(--text-secondary)", fontSize: "0.82rem" }}>{ag.email}</td>
                <td style={{ fontSize: "0.82rem", color: "var(--primary)" }}>{ag.agency_name}</td>
                <td style={{ fontSize: "0.82rem" }}>{ag.phone || "—"}</td>
                <td style={{ textAlign: "center", fontWeight: "600", color: "var(--accent)" }}>{ag.deals_closed}</td>
                <td style={{ fontWeight: "700", color: "var(--success)" }}>₹{ag.commission_earned?.toLocaleString("en-IN")}</td>
                <td><StatusBadge ok={ag.is_active} trueLabel="Active" falseLabel="Inactive" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
    return null;
  };

  return (
    <div className="container">
      <h2>Admin Dashboard</h2>

      <div className="dashboard-grid">
        {/* Sidebar */}
        <div className="dashboard-sidebar">
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.5rem 1rem 1rem", borderBottom: "1px solid var(--border-color)", marginBottom: "1rem" }}>
            <Shield size={20} className="text-secondary" />
            <div>
              <div style={{ fontWeight: "600", fontSize: "0.95rem" }}>{user.name}</div>
              <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Administrator Portal</div>
            </div>
          </div>
          {[
            { id: "overview",        icon: BarChart,    label: "Overview & Stats" },
            { id: "approvals",       icon: ShieldAlert, label: `Pending Approvals (${pendingProperties.length})` },
            { id: "analytics",       icon: Users,       label: "Platform Analytics" },
            { id: "sales_dashboard", icon: TrendingUp,  label: "Global Sales Dashboard" },
          ].map(({ id, icon: Icon, label }) => (
            <button key={id} className={`dashboard-menu-item ${activeTab === id ? "active" : ""}`} onClick={() => setActiveTab(id)}>
              <Icon size={16} /><span>{label}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="dashboard-content">
          {loading ? (
            <div style={{ display: "flex", justifyContent: "center", padding: "4rem" }}>
              <div style={{ border: "4px solid var(--border-color)", borderTop: "4px solid var(--primary)", borderRadius: "50%", width: "32px", height: "32px", animation: "spin 1s linear infinite" }} />
            </div>
          ) : (
            <>
              {/* ── Overview & Stats ─────────────────────────────── */}
              {activeTab === "overview" && (
                <div>
                  <h3 style={{ marginBottom: "1.5rem" }}>System Overview</h3>
                  <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginBottom: "1rem", marginTop: "-0.75rem" }}>
                    Click any card to view detailed records.
                  </p>
                  <div className="stats-grid" style={{ marginBottom: "2rem" }}>
                    <ClickableStatCard value={stats.total_users} label="Total Users" onClick={() => openModal("users", "All Platform Users", Users)} />
                    <ClickableStatCard value={stats.total_properties} label="Total Properties" color="var(--primary)" onClick={() => openModal("properties", "All Properties", Building)} />
                    <ClickableStatCard value={stats.pending_properties} label="Pending Approval" color="var(--warning)" onClick={() => setActiveTab("approvals")} />
                    <ClickableStatCard value={stats.total_inquiries} label="Total Inquiries" color="var(--accent)" onClick={() => openModal("inquiries", "All Inquiries", MessageSquare)} />
                    <ClickableStatCard value={stats.total_visits} label="Booked Visits" color="var(--info)" onClick={() => openModal("visits", "All Booked Visits", Calendar)} />
                  </div>
                  <div style={{ padding: "1.5rem", background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-lg)" }}>
                    <h4 style={{ fontWeight: "600", marginBottom: "0.5rem" }}>Pending Action Queue</h4>
                    <p style={{ fontSize: "0.95rem", color: "var(--text-secondary)" }}>
                      There are currently <strong>{pendingProperties.length}</strong> properties waiting for approval. Go to the moderation tab to review them.
                    </p>
                  </div>
                </div>
              )}

              {/* ── Pending Approvals ────────────────────────────── */}
              {activeTab === "approvals" && (
                <div>
                  <h3 style={{ marginBottom: "1.5rem" }}>Pending Moderation Queue</h3>
                  {pendingProperties.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "3rem", backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                      <p style={{ color: "var(--text-secondary)" }}>No listings are currently waiting for moderation. Good job!</p>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                      {pendingProperties.map(prop => (
                        <div key={prop.id} style={{ backgroundColor: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-lg)", padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.5rem" }}>
                            <div>
                              <span className="card-badge badge-warning" style={{ position: "static", display: "inline-block", marginBottom: "0.5rem" }}>{prop.property_type}</span>
                              <h4 style={{ fontSize: "1.2rem", fontWeight: "600" }}>{prop.title}</h4>
                              <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Listed by Owner ID: #{prop.owner_id} in {prop.locality}, {prop.city}</p>
                            </div>
                            <div style={{ fontSize: "1.35rem", fontWeight: "700", color: "var(--accent)" }}>₹ {prop.price.toLocaleString("en-IN")}</div>
                          </div>
                          <p style={{ fontSize: "0.95rem", color: "var(--text-secondary)" }}>{prop.description}</p>
                          <div style={{ display: "flex", gap: "1rem", borderTop: "1px solid var(--border-color)", paddingTop: "1rem" }}>
                            <button onClick={() => handleApprove(prop.id)} className="btn btn-accent btn-sm" style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                              <Check size={14} /><span>Approve Listing</span>
                            </button>
                            <button onClick={() => handleReject(prop.id)} className="btn btn-danger btn-sm" style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                              <X size={14} /><span>Reject Listing</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── Analytics ──────────────────────────────────────── */}
              {activeTab === "analytics" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
                  {/* User Role Demographics — clickable cards */}
                  <div style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-lg)", padding: "1.5rem" }}>
                    <h4 style={{ fontWeight: "600", marginBottom: "0.5rem" }}>User Role Demographics</h4>
                    <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "1.25rem" }}>Click a card to see the full list.</p>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem", textAlign: "center" }}>
                      <DemographicCard label="Buyers" value={userStats.buyers} color="var(--primary)" onClickModal={() => openModal("users", "All Platform Users", Users)} />
                      <DemographicCard label="Sellers" value={userStats.sellers} color="var(--primary)" onClickModal={() => openModal("users", "All Platform Users", Users)} />
                      <DemographicCard label="Admins" value={userStats.admins} color="var(--warning)" onClickModal={() => openModal("users", "All Platform Users", Users)} />
                    </div>
                  </div>

                  {/* Seller Performance Table */}
                  <div style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-lg)", padding: "1.5rem" }}>
                    <h4 style={{ fontWeight: "600", marginBottom: "1rem" }}>Seller Listing Metrics</h4>
                    {sellerPerformance.length === 0 ? (
                      <p style={{ color: "var(--text-muted)" }}>No sellers registered yet.</p>
                    ) : (
                      <div className="table-container">
                        <table className="table">
                          <thead><tr><th>Seller ID</th><th>Seller Name</th><th>Properties Listed</th></tr></thead>
                          <tbody>
                            {sellerPerformance.map(seller => (
                              <tr key={seller.seller_id}>
                                <td>#{seller.seller_id}</td>
                                <td style={{ fontWeight: "500" }}>{seller.seller_name}</td>
                                <td>{seller.total_properties} properties</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── Global Sales Dashboard ─────────────────────────── */}
              {activeTab === "sales_dashboard" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
                  <h3 style={{ marginBottom: "0" }}>Global Sales & Transactions Dashboard</h3>
                  <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "-1rem" }}>Click any card for a detailed breakdown.</p>

                  {/* KPI Cards */}
                  <div className="stats-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
                    <ClickableStatCard value={`₹${salesStats.total_sales?.toLocaleString("en-IN")}`} label="Total Property Sales" color="var(--success)" onClick={() => openModal("properties", "All Properties", Building)} />
                    <ClickableStatCard value={salesStats.total_sold_properties} label="Properties Sold" onClick={() => openModal("properties", "All Properties", Building)} />
                    <ClickableStatCard value={`₹${salesStats.total_commission?.toLocaleString("en-IN")}`} label="Commissions Generated" color="var(--primary)" onClick={() => openModal("agents", "All Agents", UserCheck)} />
                    <ClickableStatCard value={salesStats.total_agencies} label="Active Agencies" color="var(--accent)" onClick={() => openModal("agencies", "All Agencies", Briefcase)} />
                    <ClickableStatCard value={salesStats.total_agents} label="Active Agents" onClick={() => openModal("agents", "All Agents", UserCheck)} />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2rem" }}>
                    {/* Top Agencies */}
                    <div style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-lg)", padding: "1.5rem" }}>
                      <h4 style={{ fontWeight: "600", marginBottom: "1rem" }}>Top Agencies (By Volume)</h4>
                      {!salesStats.top_agencies?.length ? (
                        <p style={{ color: "var(--text-muted)", fontStyle: "italic" }}>No agency transaction data logged.</p>
                      ) : (
                        <div className="table-container">
                          <table className="table">
                            <thead><tr><th>Agency</th><th>Sales Volume</th></tr></thead>
                            <tbody>
                              {salesStats.top_agencies.map((ag, i) => (
                                <tr key={i}><td style={{ fontWeight: "500" }}>{ag.agency}</td><td style={{ fontWeight: "600", color: "var(--primary)" }}>₹{ag.sales.toLocaleString("en-IN")}</td></tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* Top Agents */}
                    <div style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-lg)", padding: "1.5rem" }}>
                      <h4 style={{ fontWeight: "600", marginBottom: "1rem" }}>Top Agents (By Volume)</h4>
                      {!salesStats.top_agents?.length ? (
                        <p style={{ color: "var(--text-muted)", fontStyle: "italic" }}>No agent transaction data logged.</p>
                      ) : (
                        <div className="table-container">
                          <table className="table">
                            <thead><tr><th>Agent</th><th>Sales Volume</th></tr></thead>
                            <tbody>
                              {salesStats.top_agents.map((ag, i) => (
                                <tr key={i}><td style={{ fontWeight: "500" }}>{ag.agent}</td><td style={{ fontWeight: "600", color: "var(--success)" }}>₹{ag.sales.toLocaleString("en-IN")}</td></tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2rem" }}>
                    {/* Monthly Revenue */}
                    <div style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-lg)", padding: "1.5rem" }}>
                      <h4 style={{ fontWeight: "600", marginBottom: "1rem" }}>Monthly Sales Revenue (INR)</h4>
                      <div className="table-container">
                        <table className="table">
                          <thead><tr><th>Month</th><th>Revenue</th></tr></thead>
                          <tbody>
                            {salesStats.monthly_revenue?.map((row, i) => (
                              <tr key={i}><td>{row.month}</td><td>₹{row.revenue.toLocaleString("en-IN")}</td></tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Lead Conversion + Property Status */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                      <div style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-lg)", padding: "1.5rem", textAlign: "center" }}>
                        <h4 style={{ fontWeight: "600", marginBottom: "0.5rem" }}>Lead Conversion Rate</h4>
                        <div style={{ fontSize: "2.5rem", fontWeight: "800", color: "var(--accent)" }}>{salesStats.lead_conversion_rate}%</div>
                        <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginTop: "0.5rem" }}>Ratio of Won/Closed deals against total inquiries.</p>
                      </div>
                      <div style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-lg)", padding: "1.5rem" }}>
                        <h4 style={{ fontWeight: "600", marginBottom: "1rem" }}>Property Status Breakdown</h4>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "0.5rem", textAlign: "center" }}>
                          {[
                            { label: "Available", key: "available", color: "var(--success)" },
                            { label: "Reserved", key: "reserved", color: "var(--warning)" },
                            { label: "Negotiate", key: "under negotiation", color: "var(--primary)" },
                            { label: "Sold", key: "sold", color: "var(--text-muted)" },
                            { label: "Rented", key: "rented", color: "var(--accent)" },
                          ].map(({ label, key, color }) => (
                            <div key={key} style={{ background: "var(--bg-tertiary)", padding: "0.5rem", borderRadius: "var(--radius-sm)" }}>
                              <div style={{ fontWeight: "600", color }}>{salesStats.property_status_distribution?.[key] || 0}</div>
                              <div style={{ fontSize: "0.7rem", color: "var(--text-secondary)" }}>{label}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Global Sales Ledger */}
                  <div style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-lg)", padding: "1.5rem" }}>
                    <h4 style={{ fontWeight: "600", marginBottom: "1rem" }}>Global Sales Ledger (Completed Deals)</h4>
                    {salesHistory.length === 0 ? (
                      <p style={{ color: "var(--text-muted)", fontStyle: "italic" }}>No properties sold on the platform yet.</p>
                    ) : (
                      <div className="table-container">
                        <table className="table">
                          <thead>
                            <tr><th>Property</th><th>Agency</th><th>Agent</th><th>Buyer</th><th>Sale Price</th><th>Commission Splits</th><th>Closing Date</th><th>Action</th></tr>
                          </thead>
                          <tbody>
                            {salesHistory.map((h, i) => (
                              <tr key={i}>
                                <td style={{ fontWeight: "500" }}>{h.property?.title}</td>
                                <td>{h.agency?.name}</td>
                                <td>{h.agent?.name}</td>
                                <td>{h.buyer?.name}</td>
                                <td style={{ fontWeight: "600", color: "var(--success)" }}>₹{h.sale_price.toLocaleString("en-IN")}</td>
                                <td>
                                  <div style={{ fontSize: "0.8rem", display: "flex", flexDirection: "column" }}>
                                    <span>Total: ₹{h.commission?.amount.toLocaleString("en-IN")}</span>
                                    <span style={{ color: "var(--text-muted)" }}>Agency: ₹{h.commission?.agency_share.toLocaleString("en-IN")}</span>
                                    <span style={{ color: "var(--text-muted)" }}>Agent: ₹{h.commission?.agent_share.toLocaleString("en-IN")}</span>
                                  </div>
                                </td>
                                <td>{h.closing_date ? new Date(h.closing_date).toLocaleDateString() : "N/A"}</td>
                                <td>
                                  <button onClick={() => setSelectedDealBuyer(h.buyer)} className="btn btn-secondary btn-sm" style={{ padding: "0.15rem 0.4rem", fontSize: "0.75rem" }}>Buyer Info</button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Buyer Info Modal (Sales Ledger) */}
              {selectedDealBuyer && (
                <DetailModal title="Buyer Contact Details" icon={Users} onClose={() => setSelectedDealBuyer(null)}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem", fontSize: "0.95rem" }}>
                    <div><strong>Full Name:</strong> {selectedDealBuyer.name}</div>
                    <div><strong>Email:</strong> {selectedDealBuyer.email}</div>
                    <div><strong>Phone:</strong> {selectedDealBuyer.phone || "N/A"}</div>
                    <div><strong>Address:</strong> {selectedDealBuyer.address || "N/A"}</div>
                  </div>
                </DetailModal>
              )}
            </>
          )}
        </div>
      </div>

      {/* Generic Detail Modal */}
      {modal && (
        <DetailModal title={modal.title} icon={modal.icon} onClose={() => setModal(null)}>
          {renderModalContent()}
        </DetailModal>
      )}

      <style>{`
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

export default AdminDashboard;
