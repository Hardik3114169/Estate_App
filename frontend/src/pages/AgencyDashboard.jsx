import { useEffect, useState } from "react";
import { propertyAPI, agencyAPI, analyticsAPI, attendanceAPI, targetAPI, taskAPI } from "../services/api";
import { 
  PlusCircle, Building, Users, FileText, CheckCircle2, AlertCircle, 
  RefreshCw, UserPlus, Trash2, Edit3, ClipboardList, TrendingUp, HelpCircle,
  Clock, DollarSign, Star, Activity, X, ChevronRight, Target, CheckSquare, Shield
} from "lucide-react";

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
          border: "1px solid var(--border-color)", width: "100%", maxWidth: "860px",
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
              padding: "0.3rem 0.6rem", fontSize: "1rem", lineHeight: 1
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
function StatCard({ value, label, color, onClick, sublabel }) {
  const [hovered, setHovered] = useState(false);
  const isClickable = !!onClick;
  return (
    <div
      className="stat-card"
      onClick={onClick}
      onMouseEnter={() => isClickable && setHovered(true)}
      onMouseLeave={() => isClickable && setHovered(false)}
      style={{
        cursor: isClickable ? "pointer" : "default",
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
          fontSize: "0.6rem", color: "var(--primary)", fontWeight: "600", letterSpacing: "0.05em"
        }}>
          VIEW ↗
        </div>
      )}
      <div className="stat-val" style={{ color: color || "var(--text-primary)" }}>{value}</div>
      <div className="stat-label">{label}</div>
      {sublabel && <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "0.2rem" }}>{sublabel}</div>}
    </div>
  );
}

// ─── Badge helpers ────────────────────────────────────────────────────────────
function Badge({ ok, trueLabel = "Yes", falseLabel = "No" }) {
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

function StageBadge({ stage }) {
  const color = stage === "Won" ? "#10b981" : stage === "Lost" ? "#ef4444" : "#f59e0b";
  return (
    <span style={{
      display: "inline-block", padding: "0.15rem 0.5rem", borderRadius: "999px",
      fontSize: "0.7rem", fontWeight: "600",
      backgroundColor: `${color}22`, color, border: `1px solid ${color}44`
    }}>{stage}</span>
  );
}

// Custom interactive SVG bar chart for revenue trends
function SvgRevenueChart({ data, periodType }) {
  if (!data || data.length === 0) {
    return <p style={{ color: "var(--text-muted)", fontStyle: "italic", padding: "1rem" }}>No revenue history logged yet.</p>;
  }

  const height = 240;
  const width = 580;
  const paddingLeft = 60;
  const paddingRight = 20;
  const paddingTop = 25;
  const paddingBottom = 40;

  const chartHeight = height - paddingTop - paddingBottom;
  const chartWidth = width - paddingLeft - paddingRight;

  const maxVal = Math.max(...data.map(d => d.revenue), 10000);
  const step = chartWidth / data.length;
  const barWidth = Math.max(12, (chartWidth / data.length) - 20);

  return (
    <div style={{ backgroundColor: "var(--bg-secondary)", padding: "1.5rem", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)", width: "100%", overflowX: "auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
        <h4 style={{ margin: 0, textTransform: "capitalize" }}>{periodType} Commission Revenue Trend</h4>
        <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Values in INR (L = Lakhs)</span>
      </div>
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: "visible" }}>
        {/* Gradients */}
        <defs>
          <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="1" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.3" />
          </linearGradient>
        </defs>

        {/* Y Axis gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
          const y = paddingTop + chartHeight * (1 - ratio);
          const val = maxVal * ratio;
          let labelText = "0";
          if (val >= 100000) {
            labelText = (val / 100000).toFixed(1) + "L";
          } else if (val > 0) {
            labelText = val.toLocaleString("en-IN");
          }
          return (
            <g key={idx}>
              <line x1={paddingLeft} y1={y} x2={width - paddingRight} y2={y} stroke="var(--border-color)" strokeDasharray="3 3" strokeWidth="1" />
              <text x={paddingLeft - 8} y={y + 4} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: "10px", fontWeight: "600" }}>
                ₹ {labelText}
              </text>
            </g>
          );
        })}

        {/* Bars */}
        {data.map((d, idx) => {
          const x = paddingLeft + (idx * step) + (step - barWidth) / 2;
          const barHeight = (d.revenue / maxVal) * chartHeight;
          const y = paddingTop + chartHeight - barHeight;

          return (
            <g key={idx}>
              <rect 
                x={x} 
                y={y} 
                width={barWidth} 
                height={barHeight} 
                fill="url(#chartGradient)" 
                rx="4" 
                style={{ transition: "all 0.3s ease" }}
              />
              <text 
                x={x + barWidth / 2} 
                y={y - 6} 
                textAnchor="middle" 
                fill="var(--text-primary)" 
                style={{ fontSize: "9px", fontWeight: "700" }}
              >
                ₹{(d.revenue >= 100000 ? (d.revenue / 100000).toFixed(1) + "L" : d.revenue.toLocaleString())}
              </text>
              <text 
                x={x + barWidth / 2} 
                y={height - paddingBottom + 16} 
                textAnchor="middle" 
                fill="var(--text-secondary)" 
                style={{ fontSize: "9px", fontWeight: "600" }}
              >
                {d.period}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
function AgencyDashboard({ user }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [deals, setDeals] = useState([]);
  const [dealsSubTab, setDealsSubTab] = useState("pending");
  const [selectedDealBuyer, setSelectedDealBuyer] = useState(null);

  // Data States
  const [agents, setAgents] = useState([]);
  const [properties, setProperties] = useState([]);
  const [leads, setLeads] = useState([]);
  const [topAgents, setTopAgents] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [stats, setStats] = useState({
    total_agents: 0, active_agents: 0, inactive_agents: 0,
    assigned_properties: 0, active_leads: 0, properties_sold: 0,
    monthly_sales: 0, yearly_sales: 0, agency_commission: 0, active_deals: 0
  });

  // New features data states
  const [targets, setTargets] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [attendance, setAttendance] = useState({ history: [], total_working_hours: 0 });
  const [revenuePeriod, setRevenuePeriod] = useState("monthly");
  const [revenueData, setRevenueData] = useState([]);
  const [agentFilterStatus, setAgentFilterStatus] = useState("");

  // Modal state
  const [modal, setModal] = useState(null); // { type, title, icon }

  // Forms
  const [agentForm, setAgentForm] = useState({ name: "", email: "", password: "", phone: "" });
  const [propertyForm, setPropertyForm] = useState({
    title: "", description: "", price: "", city: "", locality: "", property_type: "apartment",
    area: "", bedrooms: "", bathrooms: "", location: "", amenities: ""
  });
  const [editingAgentId, setEditingAgentId] = useState(null);
  const [editAgentForm, setEditAgentForm] = useState({ name: "", email: "", phone: "", password: "" });

  // New Target Form state
  const [targetForm, setTargetForm] = useState({
    agent_id: "", target_type: "properties_sold", target_value: "", start_date: "", end_date: ""
  });

  // New Task Form state
  const [taskForm, setTaskForm] = useState({
    agent_id: "", title: "", description: "", due_date: ""
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [agentsRes, propsRes, statsRes, leadsRes, topRes, auditRes, dealsRes, targetsRes, tasksRes, attendanceRes] = await Promise.all([
        agencyAPI.getAgents(),
        agencyAPI.getProperties(),
        agencyAPI.getDashboard(),
        agencyAPI.getLeads(),
        agencyAPI.getTopAgents(),
        agencyAPI.getAuditLogs(),
        agencyAPI.getDeals(),
        targetAPI.getProgress(),
        taskAPI.getAll(),
        attendanceAPI.getHistory(),
      ]);
      setAgents(agentsRes.data);
      setProperties(propsRes.data);
      setStats(statsRes.data);
      setLeads(leadsRes.data);
      setTopAgents(topRes.data);
      setAuditLogs(auditRes.data);
      setDeals(dealsRes.data);
      setTargets(targetsRes.data);
      setTasks(tasksRes.data);
      setAttendance(attendanceRes.data);

      // Load revenue chart data
      const revRes = await (revenuePeriod === "monthly" 
        ? analyticsAPI.getMonthlyRevenue() 
        : revenuePeriod === "quarterly" 
          ? analyticsAPI.getQuarterlyRevenue() 
          : analyticsAPI.getYearlyRevenue()
      );
      setRevenueData(revRes.data);

    } catch (err) {
      console.error("Error loading agency dashboard data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [user, revenuePeriod]);

  // Derived data
  const pendingProperties = properties.filter(p => !p.is_approved);
  const approvedProperties = properties.filter(p => p.is_approved);
  const assignedProperties = properties.filter(p => p.assigned_agent_id);
  const activeAgents = agents.filter(a => a.is_active);
  const inactiveAgents = agents.filter(a => !a.is_active);
  const activeLeads = leads.filter(l => l.stage !== "Won" && l.stage !== "Lost");
  const closedDeals = deals.filter(d => d.deal_status === "Completed");

  // Filter agents by availability / status
  const getFilteredAgents = () => {
    if (!agentFilterStatus) return agents;
    return agents.filter(a => a.status === agentFilterStatus);
  };

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleRegisterAgent = async (e) => {
    e.preventDefault();
    if (!agentForm.name || !agentForm.email || !agentForm.password || !agentForm.phone) return;
    try {
      await agencyAPI.createAgent(agentForm);
      alert(`Agent "${agentForm.name}" registered successfully!`);
      setAgentForm({ name: "", email: "", password: "", phone: "" });
      loadData();
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to register agent.");
    }
  };

  const handleEditClick = (agent) => {
    setEditingAgentId(agent.id);
    setEditAgentForm({ name: agent.name, email: agent.email, phone: agent.phone || "", password: "" });
  };

  const handleUpdateAgent = async (e) => {
    e.preventDefault();
    try {
      const payload = { name: editAgentForm.name, email: editAgentForm.email, phone: editAgentForm.phone };
      if (editAgentForm.password) payload.password = editAgentForm.password;
      await agencyAPI.updateAgent(editingAgentId, payload);
      alert("Agent details updated!");
      setEditingAgentId(null);
      loadData();
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to update agent.");
    }
  };

  const handleDeactivateAgent = async (agentId, agentName) => {
    if (!window.confirm(`Deactivate agent "${agentName}"?`)) return;
    try {
      await agencyAPI.deactivateAgent(agentId);
      alert(`Agent "${agentName}" deactivated.`);
      loadData();
    } catch (err) {
      alert("Failed to deactivate agent.");
    }
  };

  const handleAddProperty = async (e) => {
    e.preventDefault();
    try {
      await propertyAPI.create({ 
        ...propertyForm, 
        price: parseFloat(propertyForm.price),
        area: propertyForm.area ? parseFloat(propertyForm.area) : null,
        bedrooms: propertyForm.bedrooms ? parseInt(propertyForm.bedrooms) : null,
        bathrooms: propertyForm.bathrooms ? parseInt(propertyForm.bathrooms) : null,
      });
      alert("Property submitted for admin approval!");
      setPropertyForm({ title: "", description: "", price: "", city: "", locality: "", property_type: "apartment", area: "", bedrooms: "", bathrooms: "", location: "", amenities: "" });
      loadData();
      setActiveTab("overview");
    } catch (err) {
      alert("Failed to submit property.");
    }
  };

  const handleAssignAgent = async (propertyId, agentIdStr) => {
    const agentId = agentIdStr ? parseInt(agentIdStr) : null;
    try {
      await agencyAPI.assignProperty(propertyId, agentId);
      alert("Property assignment updated!");
      loadData();
    } catch (err) {
      alert("Failed to update assignment: " + (err.response?.data?.detail || ""));
    }
  };

  const handleUpdateDealStatus = async (dealId, status) => {
    try {
      await agencyAPI.updateDealStatus(dealId, status);
      alert("Deal status updated successfully!");
      loadData();
    } catch (err) {
      alert("Failed to update deal status: " + (err.response?.data?.detail || ""));
    }
  };

  const handleUpdateDealSplit = async (dealId, agencyPct) => {
    if (!agencyPct) return;
    try {
      const agencyPctFloat = parseFloat(agencyPct);
      const agentPctFloat = 100.0 - agencyPctFloat;
      await agencyAPI.updateDeal(dealId, { agency_share_percentage: agencyPctFloat, agent_share_percentage: agentPctFloat });
      alert("Split percentages updated!");
      loadData();
    } catch (err) {
      alert("Failed to update split percentages.");
    }
  };

  const handleSetTarget = async (e) => {
    e.preventDefault();
    if (!targetForm.agent_id || !targetForm.target_value || !targetForm.start_date || !targetForm.end_date) {
      alert("Please fill out all target parameters.");
      return;
    }
    try {
      await targetAPI.create({
        agent_id: parseInt(targetForm.agent_id),
        target_type: targetForm.target_type,
        target_value: parseFloat(targetForm.target_value),
        start_date: new Date(targetForm.start_date).toISOString(),
        end_date: new Date(targetForm.end_date).toISOString()
      });
      alert("Target set successfully!");
      setTargetForm({ agent_id: "", target_type: "properties_sold", target_value: "", start_date: "", end_date: "" });
      
      // Reload targets
      const targetsRes = await targetAPI.getProgress();
      setTargets(targetsRes.data);
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to set target.");
    }
  };

  const handleAssignTask = async (e) => {
    e.preventDefault();
    if (!taskForm.agent_id || !taskForm.title || !taskForm.due_date) {
      alert("Please fill out all task parameters.");
      return;
    }
    try {
      await taskAPI.create({
        agent_id: parseInt(taskForm.agent_id),
        title: taskForm.title,
        description: taskForm.description,
        due_date: new Date(taskForm.due_date).toISOString()
      });
      alert("Task assigned successfully!");
      setTaskForm({ agent_id: "", title: "", description: "", due_date: "" });

      // Reload tasks
      const tasksRes = await taskAPI.getAll();
      setTasks(tasksRes.data);
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to assign task.");
    }
  };

  const getAgentPropsCount = (agentId) => properties.filter(p => p.assigned_agent_id === agentId).length;

  // ── Modal content ─────────────────────────────────────────────────────────
  const openModal = (type, title, icon) => setModal({ type, title, icon });
  const closeModal = () => setModal(null);

  const renderModalContent = () => {
    if (!modal) return null;
    const { type } = modal;

    if (type === "all_agents") return (
      <div className="table-container">
        <table className="table">
          <thead><tr><th>#</th><th>Name</th><th>Email</th><th>Phone</th><th>Status</th><th>Properties</th><th>Availability</th></tr></thead>
          <tbody>
            {agents.map(a => (
              <tr key={a.id}>
                <td style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>{a.id}</td>
                <td style={{ fontWeight: "600" }}>{a.name}</td>
                <td style={{ color: "var(--text-secondary)", fontSize: "0.82rem" }}>{a.email}</td>
                <td style={{ fontSize: "0.82rem" }}>{a.phone || "—"}</td>
                <td style={{ fontWeight: "600" }}>
                  <span style={{ 
                    color: a.status === "Available" ? "var(--accent)" : a.status === "Busy" ? "var(--warning)" : "var(--text-muted)"
                  }}>
                    {a.status || "Available"}
                  </span>
                </td>
                <td style={{ textAlign: "center", fontWeight: "600", color: "var(--primary)" }}>{getAgentPropsCount(a.id)}</td>
                <td><Badge ok={a.is_active} trueLabel="Active" falseLabel="Inactive" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );

    if (type === "active_agents") return (
      <div className="table-container">
        <table className="table">
          <thead><tr><th>#</th><th>Name</th><th>Email</th><th>Phone</th><th>Properties Managed</th></tr></thead>
          <tbody>
            {activeAgents.length === 0
              ? <tr><td colSpan="5" style={{ textAlign: "center", color: "var(--text-muted)" }}>No active agents.</td></tr>
              : activeAgents.map(a => (
                <tr key={a.id}>
                  <td style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>{a.id}</td>
                  <td style={{ fontWeight: "600" }}>{a.name}</td>
                  <td style={{ color: "var(--text-secondary)", fontSize: "0.82rem" }}>{a.email}</td>
                  <td style={{ fontSize: "0.82rem" }}>{a.phone || "—"}</td>
                  <td style={{ textAlign: "center", color: "var(--accent)", fontWeight: "600" }}>{getAgentPropsCount(a.id)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    );

    if (type === "inactive_agents") return (
      <div className="table-container">
        <table className="table">
          <thead><tr><th>#</th><th>Name</th><th>Email</th><th>Phone</th></tr></thead>
          <tbody>
            {inactiveAgents.length === 0
              ? <tr><td colSpan="4" style={{ textAlign: "center", color: "var(--text-muted)" }}>No inactive agents.</td></tr>
              : inactiveAgents.map(a => (
                <tr key={a.id} style={{ opacity: 0.7 }}>
                  <td style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>{a.id}</td>
                  <td style={{ fontWeight: "600" }}>{a.name}</td>
                  <td style={{ color: "var(--text-secondary)", fontSize: "0.82rem" }}>{a.email}</td>
                  <td style={{ fontSize: "0.82rem" }}>{a.phone || "—"}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    );

    if (type === "assigned_properties") return (
      <div className="table-container">
        <table className="table">
          <thead><tr><th>Title</th><th>Location</th><th>Price</th><th>Assigned Agent</th><th>Status</th></tr></thead>
          <tbody>
            {assignedProperties.length === 0
              ? <tr><td colSpan="5" style={{ textAlign: "center", color: "var(--text-muted)" }}>No assigned properties.</td></tr>
              : assignedProperties.map(p => (
                <tr key={p.id}>
                  <td style={{ fontWeight: "600" }}>{p.title}</td>
                  <td style={{ color: "var(--text-secondary)", fontSize: "0.82rem" }}>{p.locality}, {p.city}</td>
                  <td style={{ fontWeight: "600", color: "var(--accent)" }}>₹{p.price?.toLocaleString("en-IN")}</td>
                  <td style={{ color: "var(--primary)", fontWeight: "500" }}>{p.agent_name || "—"}</td>
                  <td><Badge ok={p.is_approved} trueLabel="Approved" falseLabel="Pending" /></td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    );

    if (type === "active_leads") return (
      <div className="table-container">
        <table className="table">
          <thead><tr><th>Buyer</th><th>Property</th><th>Agent</th><th>Message</th><th>Stage</th></tr></thead>
          <tbody>
            {activeLeads.length === 0
              ? <tr><td colSpan="5" style={{ textAlign: "center", color: "var(--text-muted)" }}>No active leads.</td></tr>
              : activeLeads.map(l => (
                <tr key={l.id}>
                  <td style={{ fontWeight: "600" }}>{l.buyer_name}</td>
                  <td style={{ fontSize: "0.82rem" }}>{l.property_title}</td>
                  <td style={{ color: "var(--primary)", fontSize: "0.82rem" }}>{l.agent_name}</td>
                  <td style={{ color: "var(--text-secondary)", fontSize: "0.82rem", fontStyle: "italic" }}>"{l.message}"</td>
                  <td><StageBadge stage={l.stage} /></td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    );

    if (type === "closed_deals") return (
      <div className="table-container">
        <table className="table">
          <thead><tr><th>Property</th><th>Agent</th><th>Buyer</th><th>Sale Price</th><th>Commission</th><th>Closing Date</th></tr></thead>
          <tbody>
            {closedDeals.length === 0
              ? <tr><td colSpan="6" style={{ textAlign: "center", color: "var(--text-muted)" }}>No closed deals yet.</td></tr>
              : closedDeals.map(d => (
                <tr key={d.id}>
                  <td style={{ fontWeight: "600" }}>{d.property_title}</td>
                  <td>{d.agent_name}</td>
                  <td>{d.buyer_name}</td>
                  <td style={{ fontWeight: "600", color: "var(--success)" }}>₹{d.sale_price?.toLocaleString("en-IN")}</td>
                  <td style={{ color: "var(--primary)" }}>₹{d.commission_amount?.toLocaleString("en-IN")}</td>
                  <td style={{ fontSize: "0.82rem" }}>{d.closing_date ? new Date(d.closing_date).toLocaleDateString() : "N/A"}</td>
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
      <h2>Agency Dashboard</h2>

      <div className="dashboard-grid">
        {/* Sidebar Menu */}
        <div className="dashboard-sidebar">
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.5rem 1rem 1rem", borderBottom: "1px solid var(--border-color)", marginBottom: "1rem" }}>
            <Building size={20} className="text-secondary" />
            <div>
              <div style={{ fontWeight: "600", fontSize: "0.95rem" }}>{user.name}</div>
              <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Agency Portal</div>
            </div>
          </div>

          {[
            { id: "overview",     icon: FileText,       label: "Overview & Listings" },
            { id: "add_property", icon: PlusCircle,     label: "Add Property" },
            { id: "agents",       icon: Users,          label: "Agents & Attendance" },
            { id: "leads",        icon: ClipboardList,  label: "Lead Monitoring" },
            { id: "sales_deals",  icon: TrendingUp,     label: `Sales & Revenues` },
            { id: "targets",      icon: Target,         label: "Agent Targets" },
            { id: "tasks",        icon: CheckSquare,    label: "Task Checklists" },
            { id: "reports",      icon: ClipboardList,  label: "System Audit Trail" },
          ].map(({ id, icon: Icon, label }) => (
            <button key={id} className={`dashboard-menu-item ${activeTab === id ? "active" : ""}`} onClick={() => setActiveTab(id)}>
              <Icon size={16} /><span>{label}</span>
            </button>
          ))}
        </div>

        {/* Content Section */}
        <div className="dashboard-content">
          {loading ? (
            <div style={{ display: "flex", justifyContent: "center", padding: "4rem" }}>
              <div style={{ border: "4px solid var(--border-color)", borderTop: "4px solid var(--primary)", borderRadius: "50%", width: "32px", height: "32px", animation: "spin 1s linear infinite" }} />
            </div>
          ) : (
            <>
              {/* ── Tab: Overview & Listings ────────────────────────── */}
              {activeTab === "overview" && (
                <div>
                  <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "1rem", marginTop: "-0.5rem" }}>Click any card to view detailed records.</p>
                  {/* Stats Summary */}
                  <div className="stats-grid" style={{ marginBottom: "2rem", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
                    <StatCard value={stats.total_agents} label="Total Agents" onClick={() => openModal("all_agents", "All Agency Agents", Users)} />
                    <StatCard value={stats.active_agents} label="Active Agents" color="var(--accent)" onClick={() => openModal("active_agents", "Active Agents", Users)} />
                    <StatCard value={stats.inactive_agents} label="Inactive Agents" color="var(--text-muted)" onClick={() => openModal("inactive_agents", "Inactive Agents", Users)} />
                    <StatCard value={stats.assigned_properties} label="Assigned Properties" onClick={() => openModal("assigned_properties", "Assigned Properties", Building)} />
                    <StatCard value={stats.active_leads} label="Active Leads" color="var(--warning)" onClick={() => openModal("active_leads", "Active Leads", ClipboardList)} />
                    <StatCard value={stats.properties_sold || 0} label="Closed Deals" color="var(--accent)" onClick={() => openModal("closed_deals", "Closed Deals", TrendingUp)} />
                  </div>

                  {/* Monthly Revenue Banner */}
                  <div style={{
                    background: "linear-gradient(135deg, rgba(59,130,246,0.15) 0%, rgba(147,51,234,0.15) 100%)",
                    border: "1px solid var(--primary)", borderRadius: "var(--radius-lg)",
                    padding: "1.5rem 2rem", display: "flex", justifyContent: "space-between",
                    alignItems: "center", marginBottom: "2rem"
                  }}>
                    <div>
                      <h3 style={{ margin: 0, fontWeight: "600", fontSize: "1.1rem" }}>Total Agency Commission Earned</h3>
                      <p style={{ margin: "0.25rem 0 0", fontSize: "0.85rem", color: "var(--text-secondary)" }}>Cumulative commission from all completed deals.</p>
                    </div>
                    <div style={{ fontSize: "1.85rem", fontWeight: "800", color: "var(--primary)" }}>
                      ₹ {(stats.agency_commission || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>

                  {/* Pending Approval Alert */}
                  {pendingProperties.length > 0 && (
                    <div
                      onClick={() => setActiveTab("sales_deals")}
                      style={{
                        background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.4)",
                        borderRadius: "var(--radius-md)", padding: "1rem 1.25rem",
                        display: "flex", alignItems: "center", justifyContent: "space-between",
                        marginBottom: "2rem", cursor: "pointer", transition: "background 0.2s"
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                        <AlertCircle size={18} style={{ color: "#f59e0b", flexShrink: 0 }} />
                        <div>
                          <div style={{ fontWeight: "600", color: "#f59e0b" }}>{pendingProperties.length} Propert{pendingProperties.length > 1 ? "ies" : "y"} Awaiting Admin Approval</div>
                          <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.15rem" }}>Click to view pending approval details in Sales & Deals tab.</div>
                        </div>
                      </div>
                      <ChevronRight size={18} style={{ color: "#f59e0b" }} />
                    </div>
                  )}

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
                    <h3>Agency Listings & Assignments</h3>
                    <button onClick={loadData} className="btn btn-secondary btn-sm" style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                      <RefreshCw size={12} /><span>Refresh</span>
                    </button>
                  </div>

                  {properties.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "3rem", backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                      <p style={{ color: "var(--text-secondary)" }}>No listings found. Post some properties to start managing.</p>
                      <button onClick={() => setActiveTab("add_property")} className="btn btn-primary btn-sm" style={{ marginTop: "1rem" }}>Post Agency Property</button>
                    </div>
                  ) : (
                    <div className="table-container">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Property</th><th>Location</th><th>Price</th>
                            <th>Verification</th><th>Availability</th><th>Assigned Agent</th><th>Assignment Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {properties.map(prop => (
                            <tr key={prop.id}>
                              <td style={{ fontWeight: "500" }}>{prop.title}</td>
                              <td style={{ color: "var(--text-secondary)" }}>{prop.locality}, {prop.city}</td>
                              <td>₹ {prop.price.toLocaleString("en-IN")}</td>
                              <td>
                                <span className={`card-badge ${prop.is_approved ? "badge-success" : "badge-warning"}`} style={{ position: "static" }}>
                                  {prop.is_approved ? "Approved" : "Pending"}
                                </span>
                              </td>
                              <td>
                                <span className={`card-badge ${prop.is_available ? "badge-success" : "badge-danger"}`} style={{ position: "static" }}>
                                  {prop.is_available ? "Available" : "Sold"}
                                </span>
                              </td>
                              <td>
                                {prop.agent_name ? (
                                  <div style={{ display: "flex", flexDirection: "column" }}>
                                    <span style={{ fontWeight: "500", color: "var(--text-primary)" }}>{prop.agent_name}</span>
                                    <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{prop.agent_email}</span>
                                  </div>
                                ) : (
                                  <span style={{ fontStyle: "italic", color: "var(--text-muted)" }}>Not Assigned</span>
                                )}
                              </td>
                              <td>
                                <select
                                  value={prop.assigned_agent_id || ""}
                                  onChange={(e) => handleAssignAgent(prop.id, e.target.value)}
                                  className="form-control"
                                  style={{ fontSize: "0.8rem", padding: "0.25rem 0.5rem", height: "32px", backgroundColor: "var(--bg-primary)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-sm)", color: "var(--text-primary)" }}
                                >
                                  <option value="">-- Select Agent --</option>
                                  {agents.filter(a => a.is_active).map(agent => (
                                    <option key={agent.id} value={agent.id}>{agent.name}</option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* ── Tab: Add Property ──────────────────────────────── */}
              {activeTab === "add_property" && (
                <div style={{ backgroundColor: "var(--bg-secondary)", padding: "2rem", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                  <h3 style={{ marginBottom: "1.5rem" }}>List New Agency Property</h3>
                  <form onSubmit={handleAddProperty}>
                    <div className="form-group">
                      <label className="form-label">Property Title</label>
                      <input type="text" className="form-control" placeholder="e.g. Luxury 4BHK Penthouse" value={propertyForm.title} onChange={(e) => setPropertyForm({ ...propertyForm, title: e.target.value })} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Detailed Description</label>
                      <textarea rows="4" className="form-control" placeholder="Provide details about size, amenities, highlights..." value={propertyForm.description} onChange={(e) => setPropertyForm({ ...propertyForm, description: e.target.value })} required />
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem" }}>
                      <div className="form-group">
                        <label className="form-label">Price (INR ₹)</label>
                        <input type="number" className="form-control" placeholder="e.g. 15000000" value={propertyForm.price} onChange={(e) => setPropertyForm({ ...propertyForm, price: e.target.value })} required />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Area (sqft)</label>
                        <input type="number" className="form-control" placeholder="e.g. 2400" value={propertyForm.area} onChange={(e) => setPropertyForm({ ...propertyForm, area: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Property Type</label>
                        <select className="form-control" value={propertyForm.property_type} onChange={(e) => setPropertyForm({ ...propertyForm, property_type: e.target.value })} required>
                          <option value="apartment">Apartment</option>
                          <option value="house">House</option>
                          <option value="villa">Villa</option>
                          <option value="condo">Condo</option>
                          <option value="office">Office</option>
                          <option value="penthouse">Penthouse</option>
                        </select>
                      </div>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                      <div className="form-group">
                        <label className="form-label">Bedrooms (BHK)</label>
                        <input type="number" className="form-control" placeholder="e.g. 3" value={propertyForm.bedrooms} onChange={(e) => setPropertyForm({ ...propertyForm, bedrooms: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Bathrooms</label>
                        <input type="number" className="form-control" placeholder="e.g. 3" value={propertyForm.bathrooms} onChange={(e) => setPropertyForm({ ...propertyForm, bathrooms: e.target.value })} />
                      </div>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                      <div className="form-group">
                        <label className="form-label">City</label>
                        <input type="text" className="form-control" placeholder="e.g. Indore" value={propertyForm.city} onChange={(e) => setPropertyForm({ ...propertyForm, city: e.target.value })} required />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Locality</label>
                        <input type="text" className="form-control" placeholder="e.g. Vijay Nagar" value={propertyForm.locality} onChange={(e) => setPropertyForm({ ...propertyForm, locality: e.target.value })} required />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Exact Physical Address</label>
                      <input type="text" className="form-control" placeholder="e.g. Plot 42, Vijay Nagar Sector C" value={propertyForm.location} onChange={(e) => setPropertyForm({ ...propertyForm, location: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Amenities (comma-separated)</label>
                      <input type="text" className="form-control" placeholder="e.g. Gym, Pool, Parking, Lift, 24x7 Security" value={propertyForm.amenities} onChange={(e) => setPropertyForm({ ...propertyForm, amenities: e.target.value })} />
                    </div>
                    <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "1rem", height: "45px" }}>
                      Submit Property for Approval
                    </button>
                  </form>
                </div>
              )}

              {/* ── Tab: Manage Agents & Attendance ─────────────────── */}
              {activeTab === "agents" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
                  {/* Status filter tool */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "var(--bg-secondary)", padding: "1rem 1.5rem", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)", flexWrap: "wrap", gap: "1rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <Activity size={18} />
                      <span style={{ fontWeight: "600" }}>Filter Agents Status:</span>
                    </div>
                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      {["", "Available", "Busy", "On Leave", "Inactive"].map(st => (
                        <button 
                          key={st}
                          onClick={() => setAgentFilterStatus(st)}
                          className={`btn btn-sm ${agentFilterStatus === st ? "btn-primary" : "btn-secondary"}`}
                        >
                          {st || "All Statuses"}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "2rem" }}>
                    <div>
                      <h3 style={{ marginBottom: "1.5rem" }}>Registered Agency Agents</h3>
                      {getFilteredAgents().length === 0 ? (
                        <div style={{ padding: "2rem", textAlign: "center", backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                          <p style={{ color: "var(--text-muted)" }}>No agents match the selected status.</p>
                        </div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                          {getFilteredAgents().map(agent => (
                            <div key={agent.id} style={{
                              padding: "1.25rem", backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-lg)",
                              border: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between",
                              alignItems: "center", opacity: agent.is_active ? 1 : 0.6
                            }}>
                              <div>
                                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                                  <div style={{ fontWeight: "600", fontSize: "1rem" }}>{agent.name}</div>
                                  <span className={`card-badge ${
                                    agent.status === "Available" ? "badge-success" : 
                                    agent.status === "Busy" ? "badge-warning" : "badge-info"
                                  }`} style={{ position: "static", fontSize: "0.7rem", padding: "0.1rem 0.4rem" }}>
                                    {agent.status || "Available"}
                                  </span>
                                </div>
                                <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.25rem" }}><strong>Email:</strong> {agent.email}</div>
                                <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.15rem" }}><strong>Phone:</strong> {agent.phone || "N/A"}</div>
                                <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.15rem" }}><strong>Properties Managed:</strong> {getAgentPropsCount(agent.id)}</div>
                              </div>
                              <div style={{ display: "flex", gap: "0.5rem" }}>
                                <button onClick={() => handleEditClick(agent)} className="btn btn-secondary btn-sm" style={{ padding: "0.35rem" }} title="Edit Agent"><Edit3 size={14} /></button>
                                {agent.is_active && (
                                  <button onClick={() => handleDeactivateAgent(agent.id, agent.name)} className="btn btn-danger btn-sm" style={{ padding: "0.35rem" }} title="Deactivate Agent"><Trash2 size={14} /></button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      {editingAgentId ? (
                        <div style={{ backgroundColor: "var(--bg-secondary)", padding: "1.5rem", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                          <h4 style={{ fontWeight: "600", marginBottom: "1.25rem" }}>Edit Agent Details</h4>
                          <form onSubmit={handleUpdateAgent}>
                            <div className="form-group"><label className="form-label">Full Name</label><input type="text" className="form-control" value={editAgentForm.name} onChange={(e) => setEditAgentForm({ ...editAgentForm, name: e.target.value })} required /></div>
                            <div className="form-group"><label className="form-label">Email Address</label><input type="email" className="form-control" value={editAgentForm.email} onChange={(e) => setEditAgentForm({ ...editAgentForm, email: e.target.value })} required /></div>
                            <div className="form-group"><label className="form-label">Phone Number</label><input type="text" className="form-control" value={editAgentForm.phone} onChange={(e) => setEditAgentForm({ ...editAgentForm, phone: e.target.value })} required /></div>
                            <div className="form-group"><label className="form-label">New Password (blank = keep same)</label><input type="password" className="form-control" placeholder="••••••••" value={editAgentForm.password} onChange={(e) => setEditAgentForm({ ...editAgentForm, password: e.target.value })} /></div>
                            <div style={{ display: "flex", gap: "0.5rem" }}>
                              <button type="submit" className="btn btn-primary" style={{ flexGrow: 1 }}>Save Changes</button>
                              <button type="button" className="btn btn-secondary" onClick={() => setEditingAgentId(null)}>Cancel</button>
                            </div>
                          </form>
                        </div>
                      ) : (
                        <div style={{ backgroundColor: "var(--bg-secondary)", padding: "1.5rem", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.25rem" }}>
                            <UserPlus size={18} className="text-secondary" />
                            <h4 style={{ fontWeight: "600", margin: 0 }}>Register New Agent</h4>
                          </div>
                          <form onSubmit={handleRegisterAgent}>
                            <div className="form-group"><label className="form-label">Agent Full Name</label><input type="text" className="form-control" placeholder="e.g. Alice Smith" value={agentForm.name} onChange={(e) => setAgentForm({ ...agentForm, name: e.target.value })} required /></div>
                            <div className="form-group"><label className="form-label">Email Address</label><input type="email" className="form-control" placeholder="e.g. alice@realty.com" value={agentForm.email} onChange={(e) => setAgentForm({ ...agentForm, email: e.target.value })} required /></div>
                            <div className="form-group"><label className="form-label">Phone Number</label><input type="text" className="form-control" placeholder="e.g. 9876543210" value={agentForm.phone} onChange={(e) => setAgentForm({ ...agentForm, phone: e.target.value })} required /></div>
                            <div className="form-group"><label className="form-label">Temporary Password</label><input type="password" className="form-control" placeholder="••••••••" value={agentForm.password} onChange={(e) => setAgentForm({ ...agentForm, password: e.target.value })} required /></div>
                            <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "0.75rem" }}>Register Agent</button>
                          </form>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Attendance Section */}
                  <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: "2rem", marginTop: "1rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                      <h3>Agent Shift Attendance & Geolocation Log</h3>
                      <div style={{ fontSize: "0.85rem", fontWeight: "600", color: "var(--accent)" }}>
                        Total Working Hours: {attendance.total_working_hours} hours
                      </div>
                    </div>

                    {attendance.history.length === 0 ? (
                      <p style={{ color: "var(--text-muted)", fontStyle: "italic" }}>No attendance logs captured for today.</p>
                    ) : (
                      <div className="table-container">
                        <table className="table">
                          <thead>
                            <tr>
                              <th>Agent</th>
                              <th>Check In</th>
                              <th>Check Out</th>
                              <th>Coordinates</th>
                              <th>Duration</th>
                            </tr>
                          </thead>
                          <tbody>
                            {attendance.history.map(att => (
                              <tr key={att.id}>
                                <td style={{ fontWeight: "600" }}>{att.agent_name}</td>
                                <td>{new Date(att.check_in_time).toLocaleString()}</td>
                                <td>{att.check_out_time ? new Date(att.check_out_time).toLocaleString() : <span style={{ color: "var(--warning)", fontWeight: "600" }}>Active Shift</span>}</td>
                                <td style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                                  Lat: {att.latitude.toFixed(4)}, Lon: {att.longitude.toFixed(4)}
                                </td>
                                <td style={{ fontWeight: "600" }}>{att.hours > 0 ? `${att.hours} hrs` : "--"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── Tab: Lead Monitoring ───────────────────────────── */}
              {activeTab === "leads" && (
                <div>
                  <h3 style={{ marginBottom: "1.5rem" }}>Lead Monitoring</h3>
                  {leads.length === 0 ? (
                    <div style={{ padding: "2rem", textAlign: "center", backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                      <p style={{ color: "var(--text-muted)" }}>No customer inquiries registered as leads yet.</p>
                    </div>
                  ) : (
                    <div className="table-container">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Customer Name</th>
                            <th>Property Interested</th>
                            <th>Initial Message</th>
                            <th>Assigned Agent</th>
                            <th>Current Stage</th>
                          </tr>
                        </thead>
                        <tbody>
                          {leads.map(lead => (
                            <tr key={lead.id}>
                              <td style={{ fontWeight: "500" }}>{lead.buyer_name}</td>
                              <td>{lead.property_title}</td>
                              <td style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>"{lead.message}"</td>
                              <td style={{ fontWeight: "500" }}>{lead.agent_name}</td>
                              <td><StageBadge stage={lead.stage} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* ── Tab: Sales, Deals & Revenues ────────────────────── */}
              {activeTab === "sales_deals" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                  {/* Sub navigation */}
                  <div style={{ display: "flex", gap: "1rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.5rem", flexWrap: "wrap" }}>
                    {[
                      { id: "pending",     label: `Pending Approval (${pendingProperties.length})` },
                      { id: "dashboard",   label: "Sales Dashboard & Standings" },
                      { id: "charts",      label: "Revenue Analytics Charts" },
                      { id: "management",  label: "Deal Pipeline Management" },
                      { id: "history",     label: "Sold Properties" },
                      { id: "commissions", label: "Commission Reports" },
                    ].map(({ id, label }) => (
                      <button
                        key={id}
                        onClick={() => setDealsSubTab(id)}
                        style={{
                          background: "none", border: "none", cursor: "pointer", paddingBottom: "0.25rem", fontSize: "0.9rem",
                          color: dealsSubTab === id ? "var(--primary)" : "var(--text-secondary)",
                          fontWeight: dealsSubTab === id ? "600" : "400",
                          borderBottom: dealsSubTab === id ? "2px solid var(--primary)" : "2px solid transparent",
                          transition: "color 0.2s"
                        }}
                      >{label}</button>
                    ))}
                  </div>

                  {/* Pending Approval Sub-tab */}
                  {dealsSubTab === "pending" && (
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
                        <div>
                          <h3 style={{ marginBottom: "0.25rem" }}>Pending Admin Approval</h3>
                          <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", margin: 0 }}>
                            These properties have been submitted but are awaiting approval from the admin.
                          </p>
                        </div>
                        <div style={{
                          padding: "0.4rem 1rem", borderRadius: "999px", fontSize: "0.8rem", fontWeight: "600",
                          backgroundColor: pendingProperties.length > 0 ? "rgba(245,158,11,0.15)" : "rgba(16,185,129,0.15)",
                          color: pendingProperties.length > 0 ? "#f59e0b" : "#10b981",
                          border: `1px solid ${pendingProperties.length > 0 ? "#f59e0b44" : "#10b98144"}`
                        }}>
                          {pendingProperties.length > 0 ? `${pendingProperties.length} Awaiting` : "All Clear ✓"}
                        </div>
                      </div>

                      {pendingProperties.length === 0 ? (
                        <div style={{ textAlign: "center", padding: "3rem", backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                          <CheckCircle2 size={40} style={{ color: "var(--success)", marginBottom: "1rem" }} />
                          <h4 style={{ fontWeight: "600", marginBottom: "0.5rem" }}>All Properties Approved!</h4>
                          <p style={{ color: "var(--text-secondary)" }}>No properties are currently waiting for admin approval. Great job!</p>
                        </div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                          {pendingProperties.map(prop => (
                            <div key={prop.id} style={{
                              backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-lg)",
                              border: "1px solid rgba(245,158,11,0.35)", padding: "1.5rem",
                              display: "flex", flexDirection: "column", gap: "1rem"
                            }}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.5rem" }}>
                                <div>
                                  <span style={{
                                    display: "inline-block", padding: "0.2rem 0.6rem", borderRadius: "999px",
                                    fontSize: "0.7rem", fontWeight: "600", textTransform: "capitalize",
                                    backgroundColor: "rgba(245,158,11,0.15)", color: "#f59e0b",
                                    border: "1px solid #f59e0b44", marginBottom: "0.5rem"
                                  }}>{prop.property_type}</span>
                                  <h4 style={{ fontSize: "1.15rem", fontWeight: "700", margin: "0 0 0.25rem" }}>{prop.title}</h4>
                                  <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", margin: 0 }}>{prop.locality}, {prop.city}</p>
                                </div>
                                <div style={{ textAlign: "right" }}>
                                  <div style={{ fontSize: "1.35rem", fontWeight: "700", color: "var(--accent)" }}>₹ {prop.price?.toLocaleString("en-IN")}</div>
                                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>Listed Price</div>
                                </div>
                              </div>

                              {prop.description && (
                                <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", margin: 0, lineHeight: 1.6 }}>{prop.description}</p>
                              )}

                              <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", paddingTop: "0.75rem", borderTop: "1px solid var(--border-color)" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                                  <Clock size={13} style={{ color: "#f59e0b" }} />
                                  <span>Awaiting Admin Review</span>
                                </div>
                                {prop.agent_name ? (
                                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                                    <Users size={13} style={{ color: "var(--primary)" }} />
                                    <span>Agent: <strong style={{ color: "var(--primary)" }}>{prop.agent_name}</strong></span>
                                  </div>
                                ) : (
                                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.82rem", color: "var(--text-muted)" }}>
                                    <Users size={13} />
                                    <span>No agent assigned</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Sales Dashboard Sub-tab */}
                  {dealsSubTab === "dashboard" && (
                    <div>
                      <h3 style={{ marginBottom: "0.5rem" }}>Sales Analytics Dashboard</h3>
                      <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "1.5rem" }}>Click any card to view detailed breakdown.</p>
                      <div className="stats-grid" style={{ marginBottom: "2rem", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
                        <StatCard value={stats.total_agents} label="Total Agents" onClick={() => openModal("all_agents", "All Agency Agents", Users)} />
                        <StatCard value={stats.properties_sold} label="Properties Sold" color="var(--success)" onClick={() => openModal("closed_deals", "Completed Deals", TrendingUp)} />
                        <StatCard value={`₹${stats.monthly_sales?.toLocaleString("en-IN")}`} label="Monthly Sales" color="var(--primary)" onClick={() => openModal("closed_deals", "Completed Deals", TrendingUp)} />
                        <StatCard value={`₹${stats.yearly_sales?.toLocaleString("en-IN")}`} label="Yearly Sales" color="var(--accent)" onClick={() => openModal("closed_deals", "Completed Deals", TrendingUp)} />
                        <StatCard value={`₹${stats.agency_commission?.toLocaleString("en-IN")}`} label="Agency Commission" color="var(--success)" onClick={() => openModal("closed_deals", "Completed Deals", TrendingUp)} />
                        <StatCard value={stats.active_deals} label="Active Deals" color="var(--warning)" onClick={() => openModal("active_deals", "Active Deals", Activity)} />
                      </div>

                      <h4 style={{ marginBottom: "1rem" }}>Agent Performance Standings</h4>
                      {topAgents.length === 0 ? (
                        <p style={{ color: "var(--text-muted)", fontStyle: "italic" }}>No standings data yet.</p>
                      ) : (
                        <div className="table-container">
                          <table className="table">
                            <thead><tr><th>Rank</th><th>Agent Name</th><th>Closed Deals</th><th>Total Sales Generated</th><th>Commissions (Total)</th></tr></thead>
                            <tbody>
                              {topAgents.map((agent, i) => (
                                <tr key={i}>
                                  <td><strong style={{ color: i === 0 ? "#f59e0b" : "var(--text-primary)" }}>#{i + 1}</strong></td>
                                  <td>{agent.agent_name}</td>
                                  <td>{agent.closed_deals}</td>
                                  <td>₹{agent.revenue_generated?.toLocaleString("en-IN")}</td>
                                  <td style={{ color: "var(--success)", fontWeight: "600" }}>₹{agent.commission_earned?.toLocaleString("en-IN")}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Revenue Charts Sub-tab (using pure SVG) */}
                  {dealsSubTab === "charts" && (
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
                        <div>
                          <h3 style={{ marginBottom: "0.25rem" }}>Interactive Revenue Metrics</h3>
                          <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", margin: 0 }}>
                            Select filters to analyze historical agency commissions.
                          </p>
                        </div>
                        <div style={{ display: "flex", gap: "0.5rem" }}>
                          {["monthly", "quarterly", "yearly"].map(p => (
                            <button
                              key={p}
                              className={`btn btn-sm ${revenuePeriod === p ? "btn-primary" : "btn-secondary"}`}
                              onClick={() => setRevenuePeriod(p)}
                              style={{ textTransform: "capitalize" }}
                            >
                              {p}
                            </button>
                          ))}
                        </div>
                      </div>

                      <SvgRevenueChart data={revenueData} periodType={revenuePeriod} />
                    </div>
                  )}

                  {/* Deal Management Sub-tab */}
                  {dealsSubTab === "management" && (
                    <div>
                      <h3 style={{ marginBottom: "1rem" }}>Deal Pipeline Management</h3>
                      {deals.length === 0 ? (
                        <p style={{ color: "var(--text-secondary)", fontStyle: "italic" }}>No deals logged in the system.</p>
                      ) : (
                        <div className="table-container">
                          <table className="table">
                            <thead>
                              <tr>
                                <th>Property</th><th>Agent</th><th>Buyer Details</th><th>Sale Price</th>
                                <th>Split % (Agency / Agent)</th><th>Deal Stage</th><th>Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {deals.map(deal => (
                                <tr key={deal.id}>
                                  <td style={{ fontWeight: "500" }}>{deal.property_title}</td>
                                  <td>{deal.agent_name}</td>
                                  <td>
                                    <div style={{ display: "flex", flexDirection: "column" }}>
                                      <span>{deal.buyer_name}</span>
                                      <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{deal.buyer_phone}</span>
                                    </div>
                                  </td>
                                  <td>₹{deal.sale_price?.toLocaleString("en-IN")}</td>
                                  <td>
                                    <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                                      <input
                                        type="number" defaultValue={deal.agency_share_percentage}
                                        onBlur={(e) => handleUpdateDealSplit(deal.id, e.target.value)}
                                        style={{ width: "50px", padding: "0.15rem", border: "1px solid var(--border-color)", backgroundColor: "var(--bg-primary)", color: "var(--text-primary)", textAlign: "center", borderRadius: "var(--radius-sm)" }}
                                      />
                                      <span>/</span>
                                      <span>{deal.agent_share_percentage}%</span>
                                    </div>
                                  </td>
                                  <td>
                                    <span className={`card-badge ${deal.deal_status === "Completed" ? "badge-success" : "badge-warning"}`} style={{ position: "static" }}>
                                      {deal.deal_status}
                                    </span>
                                  </td>
                                  <td>
                                    <div style={{ display: "flex", gap: "0.5rem" }}>
                                      <select
                                        value={deal.deal_status}
                                        onChange={(e) => handleUpdateDealStatus(deal.id, e.target.value)}
                                        disabled={deal.deal_status === "Completed" || deal.deal_status === "Cancelled"}
                                        className="form-control"
                                        style={{ fontSize: "0.75rem", height: "28px", padding: "0.15rem", width: "120px" }}
                                      >
                                        {["Lead","Interested","Visit Scheduled","Negotiation","Offer Sent","Offer Accepted","Booking Amount Received","Documentation Pending","Loan Processing","Payment Pending","Completed","Cancelled"].map(s => (
                                          <option key={s} value={s}>{s}</option>
                                        ))}
                                      </select>
                                      <button onClick={() => setSelectedDealBuyer(deal)} className="btn btn-secondary btn-sm" style={{ padding: "0.15rem 0.4rem", fontSize: "0.75rem" }}>Buyer Info</button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Sold Properties Sub-tab */}
                  {dealsSubTab === "history" && (
                    <div>
                      <h3 style={{ marginBottom: "1rem" }}>Sold Properties History</h3>
                      {closedDeals.length === 0 ? (
                        <p style={{ color: "var(--text-secondary)", fontStyle: "italic" }}>No properties sold yet.</p>
                      ) : (
                        <div className="table-container">
                          <table className="table">
                            <thead><tr><th>Property</th><th>Agent</th><th>Buyer</th><th>Sale Price</th><th>Booking Amount</th><th>Closing Date</th></tr></thead>
                            <tbody>
                              {closedDeals.map(deal => (
                                <tr key={deal.id}>
                                  <td style={{ fontWeight: "500" }}>{deal.property_title}</td>
                                  <td>{deal.agent_name}</td>
                                  <td>{deal.buyer_name}</td>
                                  <td style={{ fontWeight: "600", color: "var(--success)" }}>₹{deal.sale_price?.toLocaleString("en-IN")}</td>
                                  <td>₹{deal.booking_amount?.toLocaleString("en-IN")}</td>
                                  <td>{deal.closing_date ? new Date(deal.closing_date).toLocaleDateString() : "N/A"}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Commission Reports Sub-tab */}
                  {dealsSubTab === "commissions" && (
                    <div>
                      <h3 style={{ marginBottom: "1rem" }}>Commission Splits & Revenue Reports</h3>
                      {closedDeals.length === 0 ? (
                        <p style={{ color: "var(--text-secondary)", fontStyle: "italic" }}>No commission data to report.</p>
                      ) : (
                        <div className="table-container">
                          <table className="table">
                            <thead><tr><th>Property</th><th>Agent</th><th>Sale Price</th><th>Total Commission</th><th>Agency Share</th><th>Agent Share</th><th>Payment Status</th></tr></thead>
                            <tbody>
                              {closedDeals.map(deal => (
                                <tr key={deal.id}>
                                  <td style={{ fontWeight: "500" }}>{deal.property_title}</td>
                                  <td>{deal.agent_name}</td>
                                  <td>₹{deal.sale_price?.toLocaleString("en-IN")}</td>
                                  <td>₹{deal.commission_amount?.toLocaleString("en-IN")} {deal.commission_percentage ? `(${deal.commission_percentage}%)` : "(Fixed)"}</td>
                                  <td style={{ fontWeight: "600", color: "var(--primary)" }}>₹{deal.agency_share?.toLocaleString("en-IN")} ({deal.agency_share_percentage}%)</td>
                                  <td style={{ color: "var(--text-secondary)" }}>₹{deal.agent_share?.toLocaleString("en-IN")} ({deal.agent_share_percentage}%)</td>
                                  <td><span className="card-badge badge-success" style={{ position: "static" }}>{deal.payment_status}</span></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ── Tab: Agent Targets (NEW) ────────────────────────── */}
              {activeTab === "targets" && (
                <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "2rem" }}>
                  <div>
                    <h3 style={{ marginBottom: "1.5rem" }}>Agents Targets & Completion Tracking</h3>
                    {targets.length === 0 ? (
                      <p style={{ color: "var(--text-muted)", fontStyle: "italic" }}>No targets set for agents in this period.</p>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                        {targets.map(tar => (
                          <div key={tar.id} style={{ padding: "1.25rem", backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                              <strong>{tar.agent_name}</strong>
                              <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", textTransform: "capitalize" }}>
                                {tar.target_type.replace("_", " ")}
                              </span>
                            </div>

                            <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.5rem" }}>
                              Progress: <strong>{tar.current_value}</strong> / <strong>{tar.target_value}</strong>
                            </div>

                            {/* Progress bar */}
                            <div style={{ width: "100%", height: "8px", backgroundColor: "var(--bg-tertiary)", borderRadius: "var(--radius-full)", overflow: "hidden", marginBottom: "0.5rem" }}>
                              <div style={{ 
                                width: `${Math.min(100, tar.progress_percentage)}%`, 
                                height: "100%", 
                                backgroundColor: tar.progress_percentage >= 100 ? "var(--accent)" : "var(--primary)",
                                transition: "width 0.3s ease"
                              }} />
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "var(--text-muted)" }}>
                              <span>Start: {new Date(tar.start_date).toLocaleDateString()}</span>
                              <span>End: {new Date(tar.end_date).toLocaleDateString()}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <div style={{ backgroundColor: "var(--bg-secondary)", padding: "1.5rem", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                      <h4 style={{ fontWeight: "600", marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <Target size={18} />
                        <span>Establish Performance Target</span>
                      </h4>

                      <form onSubmit={handleSetTarget}>
                        <div className="form-group">
                          <label className="form-label">Assign Agent</label>
                          <select 
                            className="form-control"
                            value={targetForm.agent_id}
                            onChange={(e) => setTargetForm({ ...targetForm, agent_id: e.target.value })}
                            required
                          >
                            <option value="">-- Choose Agent --</option>
                            {agents.filter(a => a.is_active).map(a => (
                              <option key={a.id} value={a.id}>{a.name}</option>
                            ))}
                          </select>
                        </div>

                        <div className="form-group">
                          <label className="form-label">Target Metrics</label>
                          <select 
                            className="form-control"
                            value={targetForm.target_type}
                            onChange={(e) => setTargetForm({ ...targetForm, target_type: e.target.value })}
                            required
                          >
                            <option value="properties_sold">Properties Sold</option>
                            <option value="revenue">Commission Revenue Generated (INR)</option>
                            <option value="lead_conversion">Lead Conversion Rate (%)</option>
                          </select>
                        </div>

                        <div className="form-group">
                          <label className="form-label">Target Goal Value</label>
                          <input 
                            type="number" 
                            className="form-control" 
                            placeholder="e.g. 5, or 100000"
                            value={targetForm.target_value}
                            onChange={(e) => setTargetForm({ ...targetForm, target_value: e.target.value })}
                            required 
                          />
                        </div>

                        <div className="form-group">
                          <label className="form-label">Start Date</label>
                          <input 
                            type="date" 
                            className="form-control" 
                            value={targetForm.start_date}
                            onChange={(e) => setTargetForm({ ...targetForm, start_date: e.target.value })}
                            required 
                          />
                        </div>

                        <div className="form-group">
                          <label className="form-label">End Date</label>
                          <input 
                            type="date" 
                            className="form-control" 
                            value={targetForm.end_date}
                            onChange={(e) => setTargetForm({ ...targetForm, end_date: e.target.value })}
                            required 
                          />
                        </div>

                        <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>Create Target Plan</button>
                      </form>
                    </div>
                  </div>
                </div>
              )}

              {/* ── Tab: Agent Tasks & Checklists (NEW) ─────────────── */}
              {activeTab === "tasks" && (
                <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "2rem" }}>
                  <div>
                    <h3 style={{ marginBottom: "1.5rem" }}>Agent Task Checklists</h3>
                    {tasks.length === 0 ? (
                      <p style={{ color: "var(--text-muted)", fontStyle: "italic" }}>No tasks checklists currently assigned.</p>
                    ) : (
                      <div className="table-container">
                        <table className="table">
                          <thead>
                            <tr>
                              <th>Agent</th>
                              <th>Task Title</th>
                              <th>Due Date</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {tasks.map(task => (
                              <tr key={task.id}>
                                <td style={{ fontWeight: "600" }}>{task.agent_name}</td>
                                <td>
                                  <div><strong>{task.title}</strong></div>
                                  <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>{task.description}</div>
                                </td>
                                <td style={{ fontSize: "0.85rem" }}>{new Date(task.due_date).toLocaleDateString()}</td>
                                <td>
                                  <span className={`card-badge ${
                                    task.status === "Completed" ? "badge-success" : 
                                    task.status === "In Progress" ? "badge-info" : "badge-warning"
                                  }`} style={{ position: "static" }}>
                                    {task.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div>
                    <div style={{ backgroundColor: "var(--bg-secondary)", padding: "1.5rem", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                      <h4 style={{ fontWeight: "600", marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <CheckSquare size={18} />
                        <span>Assign Task Checklist Item</span>
                      </h4>

                      <form onSubmit={handleAssignTask}>
                        <div className="form-group">
                          <label className="form-label">Agent</label>
                          <select 
                            className="form-control"
                            value={taskForm.agent_id}
                            onChange={(e) => setTaskForm({ ...taskForm, agent_id: e.target.value })}
                            required
                          >
                            <option value="">-- Choose Agent --</option>
                            {agents.filter(a => a.is_active).map(a => (
                              <option key={a.id} value={a.id}>{a.name}</option>
                            ))}
                          </select>
                        </div>

                        <div className="form-group">
                          <label className="form-label">Task Title</label>
                          <input 
                            type="text" 
                            className="form-control" 
                            placeholder="e.g. Schedule Verification Meeting"
                            value={taskForm.title}
                            onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                            required 
                          />
                        </div>

                        <div className="form-group">
                          <label className="form-label">Description</label>
                          <textarea 
                            className="form-control" 
                            rows="3"
                            placeholder="Verify documents of luxury penthouse with buyer..."
                            value={taskForm.description}
                            onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                          />
                        </div>

                        <div className="form-group">
                          <label className="form-label">Due Date</label>
                          <input 
                            type="date" 
                            className="form-control" 
                            value={taskForm.due_date}
                            onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })}
                            required 
                          />
                        </div>

                        <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>Assign Task Item</button>
                      </form>
                    </div>
                  </div>
                </div>
              )}

              {/* ── Tab: System Audit Trail ──────────────────────── */}
              {activeTab === "reports" && (
                <div>
                  <h3 style={{ marginBottom: "1rem" }}>System Audit Trail</h3>
                  {auditLogs.length === 0 ? (
                    <p style={{ color: "var(--text-muted)" }}>No audit logs recorded.</p>
                  ) : (
                    <div style={{ maxHeight: "450px", overflowY: "auto", backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)", padding: "1rem" }}>
                      {auditLogs.map((log) => (
                        <div key={log.id} style={{ padding: "0.75rem 0.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "flex-start", fontSize: "0.85rem" }}>
                          <div style={{ flexGrow: 1, paddingRight: "1rem" }}>
                            <span style={{ fontWeight: "bold", color: "var(--primary)", marginRight: "0.5rem" }}>[{log.action}]</span>
                            <span style={{ color: "var(--text-primary)", fontWeight: "500", marginRight: "0.5rem" }}>{log.user_name}:</span>
                            <span style={{ color: "var(--text-secondary)" }}>{log.details}</span>
                          </div>
                          <span style={{ color: "var(--text-muted)", fontSize: "0.75rem", flexShrink: 0 }}>{new Date(log.timestamp).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── Buyer Details Modal (Deal Management) ─────────── */}
              {selectedDealBuyer && (
                <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1000 }}>
                  <div style={{ backgroundColor: "var(--bg-secondary)", padding: "2rem", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)", width: "90%", maxWidth: "500px" }}>
                    <h3 style={{ borderBottom: "1px solid var(--border-color)", paddingBottom: "0.5rem", marginBottom: "1rem" }}>Buyer Contact Card</h3>
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", fontSize: "0.95rem" }}>
                      <div><strong>Full Name:</strong> {selectedDealBuyer.buyer_name}</div>
                      <div><strong>Email:</strong> {selectedDealBuyer.buyer_email}</div>
                      <div><strong>Phone:</strong> {selectedDealBuyer.buyer_phone}</div>
                      <div><strong>Address:</strong> {selectedDealBuyer.buyer_address || "N/A"}</div>
                    </div>
                    <button onClick={() => setSelectedDealBuyer(null)} className="btn btn-primary" style={{ marginTop: "1.5rem", width: "100%" }}>Dismiss</button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ── Generic Detail Modal ─────────────────────────────────────── */}
      {modal && (
        <DetailModal title={modal.title} icon={modal.icon} onClose={closeModal}>
          {renderModalContent()}
        </DetailModal>
      )}

      <style>{`
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

export default AgencyDashboard;
