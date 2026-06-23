import { useEffect, useState } from "react";
import { agentAPI, authAPI, attendanceAPI, targetAPI, noteAPI, taskAPI } from "../services/api";
import { 
  Building, Users, FileText, CheckCircle2, AlertCircle, RefreshCw, 
  MapPin, Calendar, MessageSquare, DollarSign, Award, Check, Briefcase,
  Play, Square, Compass, Clock, CheckSquare, Plus, Star
} from "lucide-react";

function DetailModal({ title, icon: Icon, onClose, children }) {
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.65)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000, backdropFilter: "blur(4px)", padding: "1rem" }}>
      <div onClick={e => e.stopPropagation()} style={{ backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)", width: "100%", maxWidth: "820px", maxHeight: "85vh", display: "flex", flexDirection: "column", boxShadow: "0 25px 60px rgba(0,0,0,0.5)" }}>
        <div style={{ padding: "1.25rem 1.75rem", borderBottom: "1px solid var(--border-color)", display: "flex", alignItems: "center", justifyContent: "space-between", background: "linear-gradient(135deg, rgba(59,130,246,0.08) 0%, rgba(147,51,234,0.08) 100%)", borderRadius: "var(--radius-lg) var(--radius-lg) 0 0" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            {Icon && <Icon size={20} style={{ color: "var(--primary)" }} />}
            <h3 style={{ margin: 0, fontWeight: "700", fontSize: "1.1rem" }}>{title}</h3>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-sm)", color: "var(--text-primary)", cursor: "pointer", padding: "0.3rem 0.6rem", fontSize: "1rem", lineHeight: 1 }}>✕</button>
        </div>
        <div style={{ overflowY: "auto", padding: "1.5rem", flex: 1 }}>{children}</div>
      </div>
    </div>
  );
}

function StatCard({ value, label, color, onClick }) {
  const [hovered, setHovered] = useState(false);
  const clickable = !!onClick;
  return (
    <div className="stat-card" onClick={onClick}
      onMouseEnter={() => clickable && setHovered(true)}
      onMouseLeave={() => clickable && setHovered(false)}
      style={{ cursor: clickable ? "pointer" : "default", transition: "transform 0.2s, box-shadow 0.2s, border-color 0.2s", transform: hovered ? "translateY(-3px) scale(1.02)" : "none", boxShadow: hovered ? "0 8px 30px rgba(59,130,246,0.25)" : undefined, borderColor: hovered ? "var(--primary)" : undefined, position: "relative", overflow: "hidden" }}>
      {hovered && <div style={{ position: "absolute", top: "6px", right: "8px", fontSize: "0.6rem", color: "var(--primary)", fontWeight: "600" }}>VIEW ↗</div>}
      <div className="stat-val" style={{ color: color || "var(--text-primary)" }}>{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

function AgentDashboard({ user }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);

  // Data States
  const [properties, setProperties] = useState([]);
  const [leads, setLeads] = useState([]);
  const [visits, setVisits] = useState([]);
  const [deals, setDeals] = useState([]);
  const [stats, setStats] = useState({
    assigned_properties: 0,
    active_leads: 0,
    scheduled_visits: 0,
    closed_deals: 0,
    commission_earned: 0
  });

  // New features data states
  const [agentStatus, setAgentStatus] = useState(user.status || "Available");
  const [targets, setTargets] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [attendance, setAttendance] = useState({ history: [], total_working_hours: 0 });
  const [notes, setNotes] = useState([]);
  const [selectedLeadNoteId, setSelectedLeadNoteId] = useState("");
  const [newNoteContent, setNewNoteContent] = useState("");
  const [checkingIn, setCheckingIn] = useState(false);

  const [dealsSubTab, setDealsSubTab] = useState("all");
  const [selectedDealBuyer, setSelectedDealBuyer] = useState(null);
  const [modal, setModal] = useState(null);

  // Forms
  const [visitForm, setVisitForm] = useState({
    property_id: "",
    buyer_id: "",
    visit_date: ""
  });

  const [dealForm, setDealForm] = useState({
    property_id: "",
    buyer_name: "",
    buyer_email: "",
    buyer_phone: "",
    buyer_address: "",
    sale_price: "",
    agreed_price: "",
    commission_type: "Percentage",
    commission_percentage: "2",
    commission_amount: "",
    agency_share_percentage: "60",
    agent_share_percentage: "40",
    booking_amount: "0",
    deal_status: "Lead",
    payment_status: "Pending",
    notes: ""
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsRes, propsRes, leadsRes, visitsRes, dealsRes, targetsRes, tasksRes, attendanceRes] = await Promise.all([
        agentAPI.getDashboard(),
        agentAPI.getProperties(),
        agentAPI.getLeads(),
        agentAPI.getVisits(),
        agentAPI.getDeals(),
        targetAPI.getProgress(),
        taskAPI.getAll(),
        attendanceAPI.getHistory()
      ]);
      setStats(statsRes.data);
      setProperties(propsRes.data);
      setLeads(leadsRes.data);
      setVisits(visitsRes.data);
      setDeals(dealsRes.data);
      setTargets(targetsRes.data);
      setTasks(tasksRes.data);
      setAttendance(attendanceRes.data);

    } catch (err) {
      console.error("Error loading agent dashboard data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  // Handlers
  const handleUpdateLeadStage = async (leadId, newStage) => {
    try {
      await agentAPI.updateLeadStatus(leadId, newStage);
      alert("Lead stage updated successfully!");
      loadData();
    } catch (err) {
      console.error(err);
      alert("Failed to update lead stage: " + (err.response?.data?.detail || ""));
    }
  };

  const handleScheduleVisit = async (e) => {
    e.preventDefault();
    if (!visitForm.property_id || !visitForm.buyer_id || !visitForm.visit_date) return;
    try {
      await agentAPI.scheduleVisit({
        property_id: parseInt(visitForm.property_id),
        buyer_id: parseInt(visitForm.buyer_id),
        visit_date: new Date(visitForm.visit_date).toISOString()
      });
      alert("Physical visit scheduled successfully!");
      setVisitForm({ property_id: "", buyer_id: "", visit_date: "" });
      loadData();
      setActiveTab("visits");
    } catch (err) {
      console.error(err);
      alert("Failed to schedule visit: " + (err.response?.data?.detail || ""));
    }
  };

  const handleUpdateVisitStatus = async (visitId, newStatus) => {
    try {
      await agentAPI.updateVisitStatus(visitId, newStatus);
      alert("Visit status updated!");
      loadData();
    } catch (err) {
      console.error(err);
      alert("Failed to update visit status.");
    }
  };

  const handleCreateDeal = async (e) => {
    e.preventDefault();
    if (!dealForm.property_id || !dealForm.buyer_name || !dealForm.sale_price) return;
    try {
      await agentAPI.createDeal({
        property_id: parseInt(dealForm.property_id),
        buyer_name: dealForm.buyer_name,
        buyer_email: dealForm.buyer_email,
        buyer_phone: dealForm.buyer_phone,
        buyer_address: dealForm.buyer_address,
        sale_price: parseFloat(dealForm.sale_price),
        agreed_price: parseFloat(dealForm.agreed_price || dealForm.sale_price),
        commission_type: dealForm.commission_type,
        commission_percentage: dealForm.commission_type === "Percentage" ? parseFloat(dealForm.commission_percentage) : null,
        commission_amount: dealForm.commission_type === "Fixed" ? parseFloat(dealForm.commission_amount) : null,
        agency_share_percentage: parseFloat(dealForm.agency_share_percentage),
        agent_share_percentage: parseFloat(dealForm.agent_share_percentage),
        booking_amount: parseFloat(dealForm.booking_amount || 0),
        deal_status: dealForm.deal_status,
        payment_status: dealForm.payment_status,
        notes: dealForm.notes
      });
      alert("Deal record saved successfully!");
      setDealForm({
        property_id: "",
        buyer_name: "",
        buyer_email: "",
        buyer_phone: "",
        buyer_address: "",
        sale_price: "",
        agreed_price: "",
        commission_type: "Percentage",
        commission_percentage: "2",
        commission_amount: "",
        agency_share_percentage: "60",
        agent_share_percentage: "40",
        booking_amount: "0",
        deal_status: "Lead",
        payment_status: "Pending",
        notes: ""
      });
      loadData();
      setActiveTab("deals");
    } catch (err) {
      console.error(err);
      alert("Failed to save deal record: " + (err.response?.data?.detail || ""));
    }
  };

  const handleUpdateDealStatus = async (dealId, newStatus) => {
    try {
      await agentAPI.updateDealStatus(dealId, newStatus);
      alert("Deal status updated successfully!");
      loadData();
    } catch (err) {
      console.error(err);
      alert("Failed to update deal status.");
    }
  };

  // Checkin attendance handlers
  const handleCheckin = async () => {
    setCheckingIn(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          await attendanceAPI.checkin(position.coords.latitude, position.coords.longitude);
          alert("Checked in successfully!");
          const attRes = await attendanceAPI.getHistory();
          setAttendance(attRes.data);
        } catch (err) {
          alert(err.response?.data?.detail || "Checkin failed.");
        } finally {
          setCheckingIn(false);
        }
      },
      async (error) => {
        console.warn("Geolocation failed, checking in with default coordinates:", error);
        try {
          await attendanceAPI.checkin(22.7196, 75.8577);
          alert("Checked in successfully! (Fallback location: Indore)");
          const attRes = await attendanceAPI.getHistory();
          setAttendance(attRes.data);
        } catch (err) {
          alert(err.response?.data?.detail || "Checkin failed.");
        } finally {
          setCheckingIn(false);
        }
      },
      { timeout: 5000 }
    );
  };

  const handleCheckout = async () => {
    setCheckingIn(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          await attendanceAPI.checkout(position.coords.latitude, position.coords.longitude);
          alert("Checked out successfully!");
          const attRes = await attendanceAPI.getHistory();
          setAttendance(attRes.data);
        } catch (err) {
          alert(err.response?.data?.detail || "Checkout failed.");
        } finally {
          setCheckingIn(false);
        }
      },
      async (error) => {
        console.warn("Geolocation failed, checking out with default coordinates:", error);
        try {
          await attendanceAPI.checkout(22.7196, 75.8577);
          alert("Checked out successfully! (Fallback location: Indore)");
          const attRes = await attendanceAPI.getHistory();
          setAttendance(attRes.data);
        } catch (err) {
          alert(err.response?.data?.detail || "Checkout failed.");
        } finally {
          setCheckingIn(false);
        }
      },
      { timeout: 5000 }
    );
  };

  // Status availability changer
  const handleStatusChange = async (newStatus) => {
    try {
      await agentAPI.updateStatus(newStatus);
      setAgentStatus(newStatus);
      alert(`Availability status updated to: ${newStatus}`);
    } catch (err) {
      alert("Failed to update status.");
    }
  };

  // Toggle tasks status
  const handleToggleTaskStatus = async (taskId, currentStatus) => {
    const nextStatus = currentStatus === "Completed" ? "Pending" : currentStatus === "In Progress" ? "Completed" : "In Progress";
    try {
      await taskAPI.updateStatus(taskId, nextStatus);
      alert(`Task marked as ${nextStatus}`);
      const tasksRes = await taskAPI.getAll();
      setTasks(tasksRes.data);
    } catch (err) {
      alert("Failed to update task.");
    }
  };

  // Notes actions
  const loadNotesForLead = async (leadId) => {
    if (!leadId) {
      setNotes([]);
      return;
    }
    try {
      const res = await noteAPI.getByLead(parseInt(leadId));
      setNotes(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!selectedLeadNoteId || !newNoteContent.trim()) return;
    try {
      await noteAPI.create(parseInt(selectedLeadNoteId), newNoteContent);
      alert("Note recorded successfully!");
      setNewNoteContent("");
      loadNotesForLead(selectedLeadNoteId);
    } catch (err) {
      alert("Failed to save note.");
    }
  };

  const isCheckedIn = attendance.history && attendance.history.some(att => !att.check_out_time);

  return (
    <div className="container">
      <h2>Agent Dashboard</h2>

      <div className="dashboard-grid">
        {/* Sidebar Menu */}
        <div className="dashboard-sidebar">
          <div style={{ padding: "0.5rem 1rem 1rem 1rem", borderBottom: "1px solid var(--border-color)", marginBottom: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
              <Briefcase size={20} className="text-primary" />
              <div>
                <div style={{ fontWeight: "600", fontSize: "0.95rem" }}>{user.name}</div>
                <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Licensed Agent</div>
              </div>
            </div>

            {/* Availability status dropdown */}
            <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: "0.5rem" }}>
              <label className="form-label" style={{ fontSize: "0.75rem", fontWeight: "600" }}>Set Status:</label>
              <select
                value={agentStatus}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="form-control"
                style={{ fontSize: "0.8rem", padding: "0.25rem 0.5rem", height: "30px", backgroundColor: "var(--bg-primary)" }}
              >
                <option value="Available">🟢 Available</option>
                <option value="Busy">🟡 Busy</option>
                <option value="On Leave">🔴 On Leave</option>
                <option value="Inactive">⚫ Inactive</option>
              </select>
            </div>
          </div>

          {[
            { id: "overview",       icon: Award,         label: "Overview Metrics" },
            { id: "attendance",     icon: MapPin,        label: "Shift & Check-in" },
            { id: "targets",        icon: Star,          label: "My Targets Plan" },
            { id: "tasks",          icon: CheckSquare,    label: "Assigned Tasks" },
            { id: "notes",          icon: MessageSquare, label: "Lead Audit Notes" },
            { id: "properties",     icon: Building,      label: "Assigned Properties" },
            { id: "leads",          icon: Users,         label: "My Leads" },
            { id: "visits",         icon: Calendar,      label: "Visits Management" },
            { id: "deals",          icon: DollarSign,    label: "Deals & Commission" },
          ].map(({ id, icon: Icon, label }) => (
            <button key={id} className={`dashboard-menu-item ${activeTab === id ? "active" : ""}`} onClick={() => setActiveTab(id)}>
              <Icon size={16} /><span>{label}</span>
            </button>
          ))}
        </div>

        {/* Content Section */}
        <div className="dashboard-content">
          {loading && activeTab === "overview" ? (
            <div style={{ display: "flex", justifyContent: "center", padding: "4rem" }}>
              <div style={{ border: '4px solid var(--border-color)', borderTop: '4px solid var(--primary)', borderRadius: '50%', width: '32px', height: '32px', animation: 'spin 1s linear infinite' }} />
            </div>
          ) : (
            <>
              {/* Tab: Overview */}
              {activeTab === "overview" && (
                <div>
                  <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "1rem", marginTop: "-0.5rem" }}>Click any card to view detailed records.</p>
                  <div className="stats-grid" style={{ marginBottom: "2rem" }}>
                    <StatCard value={stats.assigned_properties} label="Assigned Properties"
                      onClick={() => setModal({ type: "properties", title: "Assigned Properties", icon: Building })} />
                    <StatCard value={stats.active_leads} label="Active Leads" color="var(--warning)"
                      onClick={() => setModal({ type: "active_leads", title: "Active Leads", icon: Users })} />
                    <StatCard value={stats.scheduled_visits} label="Scheduled Visits" color="var(--primary)"
                      onClick={() => setModal({ type: "visits", title: "Scheduled Visits", icon: Calendar })} />
                    <StatCard value={stats.closed_deals} label="Closed Deals" color="var(--accent)"
                      onClick={() => setModal({ type: "closed_deals", title: "Closed Deals", icon: DollarSign })} />
                  </div>

                  {/* Commission Callout Card */}
                  <div
                    onClick={() => setModal({ type: "commissions", title: "Commission Earnings", icon: DollarSign })}
                    style={{
                      background: "linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(59, 130, 246, 0.15) 100%)",
                      border: "1px solid var(--accent)", borderRadius: "var(--radius-lg)",
                      padding: "2rem", display: "flex", justifyContent: "space-between", alignItems: "center",
                      boxShadow: "var(--shadow-md)", cursor: "pointer", transition: "transform 0.2s"
                    }}
                  >
                    <div>
                      <h3 style={{ margin: 0, fontWeight: "600", fontSize: "1.15rem", color: "var(--text-primary)" }}>Accumulated Commission Earnings</h3>
                      <p style={{ margin: "0.25rem 0 0", fontSize: "0.85rem", color: "var(--text-secondary)" }}>Click to see commission breakdown per deal.</p>
                    </div>
                    <div style={{ fontSize: "2rem", fontWeight: "800", color: "var(--accent)" }}>₹ {(stats.commission_earned || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                  </div>
                </div>
              )}

              {/* Tab: Shift Attendance check-in / check-out */}
              {activeTab === "attendance" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
                    {/* Shift Control Panel */}
                    <div style={{ backgroundColor: "var(--bg-secondary)", padding: "2rem", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)", textAlign: "center", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", gap: "1rem" }}>
                      <MapPin size={40} className="text-secondary" style={{ color: isCheckedIn ? "var(--accent)" : "var(--danger)" }} />
                      <h3>Shift Tracking</h3>
                      
                      <div style={{ fontSize: "0.95rem", color: "var(--text-secondary)" }}>
                        Current Status: <strong style={{ color: isCheckedIn ? "var(--accent)" : "var(--danger)" }}>{isCheckedIn ? "Checked In" : "Checked Out"}</strong>
                      </div>

                      {isCheckedIn ? (
                        <button 
                          onClick={handleCheckout} 
                          className="btn btn-danger"
                          style={{ width: "100%", maxWidth: "240px", height: "45px" }}
                          disabled={checkingIn}
                        >
                          <Square size={16} />
                          <span>{checkingIn ? "Processing..." : "Clock Out"}</span>
                        </button>
                      ) : (
                        <button 
                          onClick={handleCheckin} 
                          className="btn btn-accent"
                          style={{ width: "100%", maxWidth: "240px", height: "45px" }}
                          disabled={checkingIn}
                        >
                          <Play size={16} />
                          <span>{checkingIn ? "Processing..." : "Clock In"}</span>
                        </button>
                      )}
                    </div>

                    {/* Cumulative hours stats card */}
                    <div style={{ backgroundColor: "var(--bg-secondary)", padding: "2rem", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)", display: "flex", flexDirection: "column", justifyContent: "center", gap: "0.5rem" }}>
                      <Clock size={32} className="text-primary" />
                      <div style={{ fontSize: "0.85rem", textTransform: "uppercase", color: "var(--text-secondary)", fontWeight: "600", letterSpacing: "0.05em" }}>Shift Hours Cumulative</div>
                      <div style={{ fontSize: "2.5rem", fontWeight: "800", color: "var(--primary)" }}>{attendance.total_working_hours} hrs</div>
                      <p style={{ color: "var(--text-muted)", fontSize: "0.8rem", margin: 0 }}>Computed automatically from check-in/out timestamps.</p>
                    </div>
                  </div>

                  {/* Attendance Log Table */}
                  <div>
                    <h3 style={{ marginBottom: "1rem" }}>Shift Location Logs</h3>
                    {(!attendance.history || attendance.history.length === 0) ? (
                      <p style={{ color: "var(--text-muted)", fontStyle: "italic" }}>No attendance logs recorded yet.</p>
                    ) : (
                      <div className="table-container">
                        <table className="table">
                          <thead>
                            <tr>
                              <th>Date</th>
                              <th>Check In Time</th>
                              <th>Check Out Time</th>
                              <th>Coordinates Checked</th>
                              <th>Duration</th>
                            </tr>
                          </thead>
                          <tbody>
                            {attendance.history.map(att => (
                              <tr key={att.id}>
                                <td>{new Date(att.check_in_time).toLocaleDateString()}</td>
                                <td>{new Date(att.check_in_time).toLocaleTimeString()}</td>
                                <td>{att.check_out_time ? new Date(att.check_out_time).toLocaleTimeString() : <span className="card-badge badge-warning" style={{ position: "static" }}>Active</span>}</td>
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

              {/* Tab: Target Checklist */}
              {activeTab === "targets" && (
                <div>
                  <h3 style={{ marginBottom: "1.5rem" }}>Target Performance checklists</h3>
                  {targets.length === 0 ? (
                    <p style={{ color: "var(--text-muted)", fontStyle: "italic" }}>No target goals currently assigned to you. Contact your agency.</p>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                      {targets.map(tar => (
                        <div key={tar.id} style={{ padding: "1.5rem", backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)", boxShadow: "var(--shadow-sm)" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                            <strong style={{ fontSize: "1.1rem", textTransform: "capitalize" }}>{tar.target_type.replace("_", " ")} Plan</strong>
                            <span className="card-badge badge-info" style={{ position: "static" }}>
                              {tar.progress_percentage >= 100 ? "Goal Met ✓" : "In Progress"}
                            </span>
                          </div>

                          <div style={{ fontSize: "0.9rem", color: "var(--text-secondary)", marginBottom: "0.75rem" }}>
                            Current progress: <strong style={{ color: "var(--primary)" }}>{tar.current_value}</strong> / <strong>{tar.target_value}</strong> ({tar.progress_percentage}%)
                          </div>

                          {/* Progress bar */}
                          <div style={{ width: "100%", height: "10px", backgroundColor: "var(--bg-tertiary)", borderRadius: "var(--radius-full)", overflow: "hidden", marginBottom: "0.75rem" }}>
                            <div style={{ 
                              width: `${Math.min(100, tar.progress_percentage)}%`, 
                              height: "100%", 
                              backgroundColor: tar.progress_percentage >= 100 ? "var(--accent)" : "var(--primary)",
                              transition: "width 0.4s ease"
                            }} />
                          </div>

                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "var(--text-muted)" }}>
                            <span>Assigned Date: {new Date(tar.start_date).toLocaleDateString()}</span>
                            <span>Due Date: {new Date(tar.end_date).toLocaleDateString()}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab: Tasks Checklist */}
              {activeTab === "tasks" && (
                <div>
                  <h3 style={{ marginBottom: "1.5rem" }}>My Tasks checklists</h3>
                  {tasks.length === 0 ? (
                    <p style={{ color: "var(--text-muted)", fontStyle: "italic" }}>No tasks assigned. Good job!</p>
                  ) : (
                    <div className="table-container">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Task Title / Description</th>
                            <th>Due Date</th>
                            <th>Status Checklist</th>
                          </tr>
                        </thead>
                        <tbody>
                          {tasks.map(task => (
                            <tr key={task.id}>
                              <td>
                                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                                  <input 
                                    type="checkbox" 
                                    checked={task.status === "Completed"} 
                                    onChange={() => handleToggleTaskStatus(task.id, task.status)}
                                    style={{ width: "16px", height: "16px", cursor: "pointer" }}
                                  />
                                  <strong style={{ textDecoration: task.status === "Completed" ? "line-through" : "none" }}>{task.title}</strong>
                                </div>
                                <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginLeft: "1.5rem" }}>{task.description}</div>
                              </td>
                              <td style={{ fontSize: "0.85rem" }}>{new Date(task.due_date).toLocaleDateString()}</td>
                              <td>
                                <button 
                                  onClick={() => handleToggleTaskStatus(task.id, task.status)}
                                  className={`btn btn-sm ${
                                    task.status === "Completed" ? "btn-secondary" : 
                                    task.status === "In Progress" ? "btn-accent" : "btn-primary"
                                  }`}
                                  style={{ padding: "0.25rem 0.5rem", fontSize: "0.75rem" }}
                                >
                                  {task.status}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Tab: Lead Notes Manager */}
              {activeTab === "notes" && (
                <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "2rem" }}>
                  <div>
                    <h3 style={{ marginBottom: "1.5rem" }}>Lead Audit Trail Notes</h3>
                    
                    <div className="form-group" style={{ marginBottom: "1.5rem" }}>
                      <label className="form-label">Select Active Lead:</label>
                      <select
                        className="form-control"
                        value={selectedLeadNoteId}
                        onChange={(e) => {
                          setSelectedLeadNoteId(e.target.value);
                          loadNotesForLead(e.target.value);
                        }}
                      >
                        <option value="">-- Choose Lead --</option>
                        {leads.map(l => (
                          <option key={l.id} value={l.id}>{l.buyer_name} ({l.property_title})</option>
                        ))}
                      </select>
                    </div>

                    {selectedLeadNoteId ? (
                      notes.length === 0 ? (
                        <p style={{ color: "var(--text-muted)" }}>No notes written for this lead yet.</p>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                          {notes.map(note => (
                            <div key={note.id} style={{ padding: "1rem", backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)" }}>
                              <p style={{ fontSize: "0.95rem", color: "var(--text-primary)", margin: 0, whiteSpace: "pre-wrap" }}>{note.content}</p>
                              <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", display: "block", marginTop: "0.5rem" }}>
                                Logged: {new Date(note.created_at).toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>
                      )
                    ) : (
                      <p style={{ color: "var(--text-muted)", fontStyle: "italic" }}>Please select a lead from the dropdown to load and write notes.</p>
                    )}
                  </div>

                  <div>
                    {selectedLeadNoteId && (
                      <div style={{ backgroundColor: "var(--bg-secondary)", padding: "1.5rem", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                        <h4 style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
                          <Plus size={16} />
                          <span>Append Audit Note</span>
                        </h4>

                        <form onSubmit={handleAddNote}>
                          <div className="form-group">
                            <label className="form-label">Note Content</label>
                            <textarea
                              className="form-control"
                              rows="5"
                              placeholder="Record comments on phone discussions, budget modifications, or negotiations..."
                              value={newNoteContent}
                              onChange={(e) => setNewNoteContent(e.target.value)}
                              required
                            />
                          </div>

                          <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>Save Lead Note</button>
                        </form>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab: Assigned Properties */}
              {activeTab === "properties" && (
                <div>
                  <h3 style={{ marginBottom: "1.5rem" }}>Assigned Properties</h3>
                  {properties.length === 0 ? (
                    <div style={{ padding: "2rem", textAlign: "center", backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                      <p style={{ color: "var(--text-muted)" }}>No properties have been assigned to you by your agency yet.</p>
                    </div>
                  ) : (
                    <div className="table-container">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>ID</th>
                            <th>Property</th>
                            <th>Location</th>
                            <th>Price</th>
                            <th>Availability</th>
                          </tr>
                        </thead>
                        <tbody>
                          {properties.map(prop => (
                            <tr key={prop.id}>
                              <td>{prop.id}</td>
                              <td style={{ fontWeight: "500" }}>{prop.title}</td>
                              <td style={{ color: "var(--text-secondary)" }}>{prop.locality}, {prop.city}</td>
                              <td>₹ {prop.price.toLocaleString("en-IN")}</td>
                              <td>
                                <span className={`card-badge ${prop.is_available ? "badge-success" : "badge-danger"}`} style={{ position: "static" }}>
                                  {prop.is_available ? "Available" : "Sold"}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Tab: Leads */}
              {activeTab === "leads" && (
                <div>
                  <h3 style={{ marginBottom: "1.5rem" }}>My Leads</h3>
                  {leads.length === 0 ? (
                    <div style={{ padding: "2rem", textAlign: "center", backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                      <p style={{ color: "var(--text-muted)" }}>No leads found. When buyers inquire about your properties, they will show up here.</p>
                    </div>
                  ) : (
                    <div className="table-container">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Buyer info</th>
                            <th>Inquired Property</th>
                            <th>Inquiry Message</th>
                            <th>Lead Stage</th>
                            <th>Update Stage</th>
                          </tr>
                        </thead>
                        <tbody>
                          {leads.map(lead => (
                            <tr key={lead.id}>
                              <td>
                                <div style={{ display: "flex", flexDirection: "column" }}>
                                  <span style={{ fontWeight: "500", color: "var(--text-primary)" }}>{lead.buyer_name} (ID: {lead.buyer_id})</span>
                                  <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{lead.buyer_email}</span>
                                </div>
                              </td>
                              <td style={{ fontWeight: "500" }}>{lead.property_title} (ID: {lead.property_id})</td>
                              <td style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>"{lead.message}"</td>
                              <td>
                                <span className={`card-badge badge-warning`} style={{ position: "static" }}>
                                  {lead.stage}
                                </span>
                              </td>
                              <td>
                                <select
                                  value={lead.stage}
                                  onChange={(e) => handleUpdateLeadStage(lead.id, e.target.value)}
                                  className="form-control"
                                  style={{
                                    fontSize: "0.8rem",
                                    padding: "0.25rem 0.5rem",
                                    height: "32px",
                                    backgroundColor: "var(--bg-primary)",
                                    border: "1px solid var(--border-color)",
                                    borderRadius: "var(--radius-sm)",
                                    color: "var(--text-primary)"
                                  }}
                                >
                                  <option value="New">New</option>
                                  <option value="Contacted">Contacted</option>
                                  <option value="Interested">Interested</option>
                                  <option value="Visit Scheduled">Visit Scheduled</option>
                                  <option value="Negotiation">Negotiation</option>
                                  <option value="Won">Won</option>
                                  <option value="Lost">Lost</option>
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

              {/* Tab: Visits */}
              {activeTab === "visits" && (
                <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "2rem" }}>
                  {/* Left Column: Scheduled Visits */}
                  <div>
                    <h3 style={{ marginBottom: "1.5rem" }}>Physical Visits</h3>
                    {visits.length === 0 ? (
                      <div style={{ padding: "2rem", textAlign: "center", backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                        <p style={{ color: "var(--text-muted)" }}>No physical visits scheduled.</p>
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                        {visits.map(visit => (
                          <div 
                            key={visit.id} 
                            style={{ 
                              padding: "1.25rem", 
                              backgroundColor: "var(--bg-secondary)", 
                              borderRadius: "var(--radius-lg)", 
                              border: "1px solid var(--border-color)"
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.75rem" }}>
                              <span style={{ fontWeight: "600", fontSize: "1rem" }}>{visit.property_title}</span>
                              <span className={`card-badge ${
                                visit.status === "Completed" ? "badge-success" :
                                visit.status === "Cancelled" ? "badge-danger" : "badge-warning"
                              }`} style={{ position: "static" }}>
                                {visit.status}
                              </span>
                            </div>
                            <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.5rem" }}>
                              <strong>Buyer:</strong> {visit.buyer_name} (ID: {visit.buyer_id})
                            </div>
                            <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.75rem" }}>
                              <strong>Date/Time:</strong> {new Date(visit.visit_date).toLocaleString()}
                            </div>
                            {visit.status === "Scheduled" && (
                              <div style={{ display: "flex", gap: "0.5rem" }}>
                                <button 
                                  onClick={() => handleUpdateVisitStatus(visit.id, "Completed")} 
                                  className="btn btn-primary btn-sm"
                                  style={{ padding: "0.25rem 0.5rem", fontSize: "0.75rem" }}
                                >
                                  Complete
                                </button>
                                <button 
                                  onClick={() => handleUpdateVisitStatus(visit.id, "Cancelled")} 
                                  className="btn btn-secondary btn-sm"
                                  style={{ padding: "0.25rem 0.5rem", fontSize: "0.75rem" }}
                                >
                                  Cancel
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right Column: Schedule Visit Form */}
                  <div style={{ backgroundColor: "var(--bg-secondary)", padding: "1.5rem", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)", height: "fit-content" }}>
                    <h4 style={{ fontWeight: "600", marginBottom: "1.25rem" }}>Schedule New Visit</h4>
                    <form onSubmit={handleScheduleVisit}>
                      <div className="form-group">
                        <label className="form-label">Select Assigned Property</label>
                        <select
                          className="form-control"
                          value={visitForm.property_id}
                          onChange={(e) => setVisitForm({ ...visitForm, property_id: e.target.value })}
                          required
                        >
                          <option value="">-- Choose Property --</option>
                          {properties.map(p => (
                            <option key={p.id} value={p.id}>{p.title} (ID: {p.id})</option>
                          ))}
                        </select>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Buyer User ID</label>
                        <input
                          type="number"
                          className="form-control"
                          placeholder="e.g. 8"
                          value={visitForm.buyer_id}
                          onChange={(e) => setVisitForm({ ...visitForm, buyer_id: e.target.value })}
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Visit Date & Time</label>
                        <input
                          type="datetime-local"
                          className="form-control"
                          value={visitForm.visit_date}
                          onChange={(e) => setVisitForm({ ...visitForm, visit_date: e.target.value })}
                          required
                        />
                      </div>

                      <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "0.75rem" }}>
                        Schedule Appointment
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {/* Tab: Deals */}
              <div style={{ display: activeTab === "deals" ? "flex" : "none", flexDirection: "column", gap: "1.5rem" }}>
                {/* Sub Tab Navigation */}
                <div style={{ display: "flex", gap: "1rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.5rem" }}>
                  <button 
                    onClick={() => setDealsSubTab("all")} 
                    style={{ 
                      background: "none", border: "none", color: dealsSubTab === "all" ? "var(--primary)" : "var(--text-secondary)", 
                      fontWeight: dealsSubTab === "all" ? "600" : "400", cursor: "pointer", 
                      borderBottom: dealsSubTab === "all" ? "2px solid var(--primary)" : "none", paddingBottom: "0.25rem",
                      fontSize: "0.95rem"
                    }}
                  >
                    My Deals (Active)
                  </button>
                  <button 
                    onClick={() => setDealsSubTab("completed")} 
                    style={{ 
                      background: "none", border: "none", color: dealsSubTab === "completed" ? "var(--primary)" : "var(--text-secondary)", 
                      fontWeight: dealsSubTab === "completed" ? "600" : "400", cursor: "pointer", 
                      borderBottom: dealsSubTab === "completed" ? "2px solid var(--primary)" : "none", paddingBottom: "0.25rem",
                      fontSize: "0.95rem"
                    }}
                  >
                    Closed Deals (Sold)
                  </button>
                  <button 
                    onClick={() => setDealsSubTab("commissions")} 
                    style={{ 
                      background: "none", border: "none", color: dealsSubTab === "commissions" ? "var(--primary)" : "var(--text-secondary)", 
                      fontWeight: dealsSubTab === "commissions" ? "600" : "400", cursor: "pointer", 
                      borderBottom: dealsSubTab === "commissions" ? "2px solid var(--primary)" : "none", paddingBottom: "0.25rem",
                      fontSize: "0.95rem"
                    }}
                  >
                    My Commissions
                  </button>
                  <button 
                    onClick={() => setDealsSubTab("performance")} 
                    style={{ 
                      background: "none", border: "none", color: dealsSubTab === "performance" ? "var(--primary)" : "var(--text-secondary)", 
                      fontWeight: dealsSubTab === "performance" ? "600" : "400", cursor: "pointer", 
                      borderBottom: dealsSubTab === "performance" ? "2px solid var(--primary)" : "none", paddingBottom: "0.25rem",
                      fontSize: "0.95rem"
                    }}
                  >
                    Sales Performance
                  </button>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: dealsSubTab !== "performance" ? "1.3fr 1fr" : "1fr", gap: "2rem" }}>
                  {/* Left Column: Lists */}
                  {dealsSubTab !== "performance" && (
                    <div>
                      {dealsSubTab === "all" && (
                        <div>
                          <h3 style={{ marginBottom: "1rem" }}>Active Transactions</h3>
                          {deals.filter(d => d.deal_status !== "Completed" && d.deal_status !== "Cancelled").length === 0 ? (
                            <p style={{ color: "var(--text-muted)", fontStyle: "italic" }}>No active deals logged yet.</p>
                          ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                              {deals.filter(d => d.deal_status !== "Completed" && d.deal_status !== "Cancelled").map(deal => (
                                <div key={deal.id} style={{ padding: "1.25rem", backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                                    <span style={{ fontWeight: "600" }}>{deal.property_title}</span>
                                    <span className="card-badge badge-warning" style={{ position: "static" }}>{deal.deal_status}</span>
                                  </div>
                                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem", fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.75rem" }}>
                                    <div><strong>Buyer:</strong> {deal.buyer_name}</div>
                                    <div><strong>Phone:</strong> {deal.buyer_phone}</div>
                                    <div><strong>Sale Price:</strong> ₹{deal.sale_price.toLocaleString("en-IN")}</div>
                                    <div><strong>Booking:</strong> ₹{deal.booking_amount.toLocaleString("en-IN")}</div>
                                  </div>
                                  <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                                    <select
                                      value={deal.deal_status}
                                      onChange={(e) => handleUpdateDealStatus(deal.id, e.target.value)}
                                      className="form-control"
                                      style={{ fontSize: "0.8rem", height: "30px", width: "160px", padding: "0.25rem" }}
                                    >
                                      <option value="Lead">Lead</option>
                                      <option value="Interested">Interested</option>
                                      <option value="Visit Scheduled">Visit Scheduled</option>
                                      <option value="Negotiation">Negotiation</option>
                                      <option value="Offer Sent">Offer Sent</option>
                                      <option value="Offer Accepted">Offer Accepted</option>
                                      <option value="Booking Amount Received">Booking Amount Received</option>
                                      <option value="Documentation Pending">Documentation Pending</option>
                                      <option value="Loan Processing">Loan Processing</option>
                                      <option value="Payment Pending">Payment Pending</option>
                                      <option value="Completed">Completed (Sold)</option>
                                      <option value="Cancelled">Cancelled</option>
                                    </select>
                                    <button 
                                      onClick={() => setSelectedDealBuyer(deal)} 
                                      className="btn btn-secondary btn-sm"
                                      style={{ fontSize: "0.75rem", padding: "0.25rem 0.5rem" }}
                                    >
                                      Buyer Info
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {dealsSubTab === "completed" && (
                        <div>
                          <h3 style={{ marginBottom: "1rem" }}>Closed Transactions (Sold History)</h3>
                          {deals.filter(d => d.deal_status === "Completed").length === 0 ? (
                            <p style={{ color: "var(--text-muted)", fontStyle: "italic" }}>No closed transactions recorded yet.</p>
                          ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                              {deals.filter(d => d.deal_status === "Completed").map(deal => (
                                <div key={deal.id} style={{ padding: "1.25rem", backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)", borderLeft: "4px solid var(--success)" }}>
                                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                                    <span style={{ fontWeight: "600" }}>{deal.property_title}</span>
                                    <span className="card-badge badge-success" style={{ position: "static" }}>SOLD</span>
                                  </div>
                                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem", fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.75rem" }}>
                                    <div><strong>Buyer:</strong> {deal.buyer_name}</div>
                                    <div><strong>Sale Price:</strong> ₹{deal.sale_price.toLocaleString("en-IN")}</div>
                                    <div><strong>Commission Type:</strong> {deal.commission_type}</div>
                                    <div><strong>Closing Date:</strong> {deal.closing_date ? new Date(deal.closing_date).toLocaleDateString() : "N/A"}</div>
                                  </div>
                                  <button 
                                    onClick={() => setSelectedDealBuyer(deal)} 
                                    className="btn btn-secondary btn-sm"
                                    style={{ fontSize: "0.75rem", padding: "0.25rem 0.5rem" }}
                                  >
                                    View Complete Buyer Details
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {dealsSubTab === "commissions" && (
                        <div>
                          <h3 style={{ marginBottom: "1rem" }}>Commission Splits & Earnings</h3>
                          {deals.filter(d => d.deal_status === "Completed").length === 0 ? (
                            <p style={{ color: "var(--text-muted)", fontStyle: "italic" }}>No commission details available. Close a deal to generate revenue.</p>
                          ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                              {deals.filter(d => d.deal_status === "Completed").map(deal => (
                                <div key={deal.id} style={{ padding: "1.25rem", backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                                  <div style={{ fontWeight: "600", marginBottom: "0.75rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.25rem" }}>
                                    {deal.property_title}
                                  </div>
                                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", fontSize: "0.95rem" }}>
                                    <div>
                                      <div style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>Total Sale Price</div>
                                      <div style={{ fontWeight: "600" }}>₹{deal.sale_price.toLocaleString("en-IN")}</div>
                                    </div>
                                    <div>
                                      <div style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>Total Commission</div>
                                      <div style={{ fontWeight: "600", color: "var(--primary)" }}>₹{deal.commission_amount.toLocaleString("en-IN")} {deal.commission_percentage ? `(${deal.commission_percentage}%)` : "(Fixed)"}</div>
                                    </div>
                                    <div style={{ background: "rgba(59, 130, 246, 0.08)", padding: "0.5rem", borderRadius: "var(--radius-sm)" }}>
                                      <div style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>Agency Share ({deal.agency_share_percentage}%)</div>
                                      <div style={{ fontWeight: "700" }}>₹{deal.agency_share.toLocaleString("en-IN")}</div>
                                    </div>
                                    <div style={{ background: "rgba(16, 185, 129, 0.08)", padding: "0.5rem", borderRadius: "var(--radius-sm)" }}>
                                      <div style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>My Agent Share ({deal.agent_share_percentage}%)</div>
                                      <div style={{ fontWeight: "700", color: "var(--success)" }}>₹{deal.agent_share.toLocaleString("en-IN")}</div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {dealsSubTab === "performance" && (
                    <div>
                      <h3 style={{ marginBottom: "0.5rem" }}>Agent Performance Analytics</h3>
                      <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "1.5rem" }}>Click any card to view details.</p>
                      <div className="stats-grid" style={{ marginBottom: "2rem" }}>
                        <StatCard value={stats.properties_sold || 0} label="Properties Sold"
                          onClick={() => setModal({ type: "closed_deals", title: "Closed Deals", icon: DollarSign })} />
                        <StatCard value={`₹${(stats.total_sales_value || 0).toLocaleString("en-IN")}`} label="Total Sales Value" color="var(--primary)"
                          onClick={() => setModal({ type: "closed_deals", title: "Closed Deals", icon: DollarSign })} />
                        <StatCard value={`₹${(stats.commission_earned || 0).toLocaleString("en-IN")}`} label="Commission Earned" color="var(--success)"
                          onClick={() => setModal({ type: "commissions", title: "Commission Earnings", icon: DollarSign })} />
                        <StatCard value={`${stats.conversion_rate || 0}%`} label="Sales Conversion Rate" color="var(--accent)"
                          onClick={() => setModal({ type: "closed_deals", title: "Closed Deals", icon: DollarSign })} />
                      </div>

                      <div style={{ background: "var(--bg-secondary)", padding: "1.5rem", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                        <h4>Performance Status</h4>
                        <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem" }}>
                          You have closed <strong>{stats.properties_sold}</strong> transactions generating a total property sales value of <strong>₹{stats.total_sales_value?.toLocaleString("en-IN")}</strong>. Keep pushing to close more active negotiations!
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Right Column: Log Deal Form */}
                  {dealsSubTab !== "performance" && (
                    <div style={{ backgroundColor: "var(--bg-secondary)", padding: "1.5rem", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)", height: "fit-content" }}>
                      <h4 style={{ fontWeight: "600", marginBottom: "1.25rem" }}>Log New Deal</h4>
                      <form onSubmit={handleCreateDeal}>
                        <div className="form-group">
                          <label className="form-label">Select Assigned Property</label>
                          <select
                            className="form-control"
                            value={dealForm.property_id}
                            onChange={(e) => setDealForm({ ...dealForm, property_id: e.target.value })}
                            required
                          >
                            <option value="">-- Choose Property --</option>
                            {properties.filter(p => p.is_available).map(p => (
                              <option key={p.id} value={p.id}>{p.title} (ID: {p.id})</option>
                            ))}
                          </select>
                        </div>

                        <div className="form-group">
                          <label className="form-label">Buyer Full Name</label>
                          <input
                            type="text"
                            className="form-control"
                            placeholder="e.g. Robert Downy"
                            value={dealForm.buyer_name}
                            onChange={(e) => setDealForm({ ...dealForm, buyer_name: e.target.value })}
                            required
                          />
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                          <div className="form-group">
                            <label className="form-label">Email</label>
                            <input
                              type="email"
                              className="form-control"
                              placeholder="buyer@gmail.com"
                              value={dealForm.buyer_email}
                              onChange={(e) => setDealForm({ ...dealForm, buyer_email: e.target.value })}
                              required
                            />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Phone</label>
                            <input
                              type="text"
                              className="form-control"
                              placeholder="9876543210"
                              value={dealForm.buyer_phone}
                              onChange={(e) => setDealForm({ ...dealForm, buyer_phone: e.target.value })}
                              required
                            />
                          </div>
                        </div>

                        <div className="form-group">
                          <label className="form-label">Buyer Address</label>
                          <input
                            type="text"
                            className="form-control"
                            placeholder="e.g. Sector-A, Flat 402, Indore"
                            value={dealForm.buyer_address}
                            onChange={(e) => setDealForm({ ...dealForm, buyer_address: e.target.value })}
                          />
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                          <div className="form-group">
                            <label className="form-label">Agreed Price (₹)</label>
                            <input
                              type="number"
                              className="form-control"
                              placeholder="e.g. 5200000"
                              value={dealForm.agreed_price}
                              onChange={(e) => setDealForm({ ...dealForm, agreed_price: e.target.value })}
                            />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Actual Sale Price (₹)</label>
                            <input
                              type="number"
                              className="form-control"
                              placeholder="e.g. 5000000"
                              value={dealForm.sale_price}
                              onChange={(e) => setDealForm({ ...dealForm, sale_price: e.target.value })}
                              required
                            />
                          </div>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "0.5rem" }}>
                          <div className="form-group">
                            <label className="form-label">Commission Type</label>
                            <select
                              className="form-control"
                              value={dealForm.commission_type}
                              onChange={(e) => setDealForm({ ...dealForm, commission_type: e.target.value })}
                            >
                              <option value="Percentage">Percentage (%)</option>
                              <option value="Fixed">Fixed Amount (₹)</option>
                            </select>
                          </div>

                          {dealForm.commission_type === "Percentage" ? (
                            <div className="form-group">
                              <label className="form-label">Percentage (%)</label>
                              <input
                                type="number"
                                step="0.1"
                                className="form-control"
                                value={dealForm.commission_percentage}
                                onChange={(e) => setDealForm({ ...dealForm, commission_percentage: e.target.value })}
                              />
                            </div>
                          ) : (
                            <div className="form-group">
                              <label className="form-label">Fixed Amount (₹)</label>
                              <input
                                type="number"
                                className="form-control"
                                placeholder="50000"
                                value={dealForm.commission_amount}
                                onChange={(e) => setDealForm({ ...dealForm, commission_amount: e.target.value })}
                              />
                            </div>
                          )}
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                          <div className="form-group">
                            <label className="form-label">Agency Share %</label>
                            <input
                              type="number"
                              className="form-control"
                              value={dealForm.agency_share_percentage}
                              onChange={(e) => setDealForm({ ...dealForm, agency_share_percentage: e.target.value, agent_share_percentage: (100 - parseFloat(e.target.value || 0)).toString() })}
                            />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Agent Share %</label>
                            <input
                              type="number"
                              className="form-control"
                              value={dealForm.agent_share_percentage}
                              onChange={(e) => setDealForm({ ...dealForm, agent_share_percentage: e.target.value, agency_share_percentage: (100 - parseFloat(e.target.value || 0)).toString() })}
                            />
                          </div>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                          <div className="form-group">
                            <label className="form-label">Booking Amount (₹)</label>
                            <input
                              type="number"
                              className="form-control"
                              value={dealForm.booking_amount}
                              onChange={(e) => setDealForm({ ...dealForm, booking_amount: e.target.value })}
                            />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Deal Status</label>
                            <select
                              className="form-control"
                              value={dealForm.deal_status}
                              onChange={(e) => setDealForm({ ...dealForm, deal_status: e.target.value })}
                            >
                              <option value="Lead">Lead</option>
                              <option value="Negotiation">Negotiation</option>
                              <option value="Completed">Completed (Sold)</option>
                            </select>
                          </div>
                        </div>

                        <div className="form-group">
                          <label className="form-label">Notes</label>
                          <textarea
                            rows="2"
                            className="form-control"
                            placeholder="Negotiation terms, timeline..."
                            value={dealForm.notes}
                            onChange={(e) => setDealForm({ ...dealForm, notes: e.target.value })}
                          />
                        </div>

                        <button type="submit" className="btn btn-primary" style={{ width: "100%", height: "40px" }}>
                          Submit Deal Log
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </div>

              {/* Buyer Details Modal */}
              {selectedDealBuyer && (
                <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1000 }}>
                  <div style={{ backgroundColor: "var(--bg-secondary)", padding: "2rem", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)", width: "90%", maxWidth: "500px", textAlign: "left" }}>
                    <h3 style={{ borderBottom: "1px solid var(--border-color)", paddingBottom: "0.5rem", marginBottom: "1rem" }}>Buyer Information</h3>
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", fontSize: "0.95rem" }}>
                      <div><strong>Full Name:</strong> {selectedDealBuyer.buyer_name}</div>
                      <div><strong>Email Address:</strong> {selectedDealBuyer.buyer_email}</div>
                      <div><strong>Phone Number:</strong> {selectedDealBuyer.buyer_phone}</div>
                      <div><strong>Address:</strong> {selectedDealBuyer.buyer_address || "N/A"}</div>
                    </div>
                    <button 
                      onClick={() => setSelectedDealBuyer(null)} 
                      className="btn btn-primary" 
                      style={{ marginTop: "1.5rem", width: "100%" }}
                    >
                      Close Details
                    </button>
                  </div>
                </div>
              )}

              {/* Stat Detail Modal */}
              {modal && (
                <DetailModal title={modal.title} icon={modal.icon} onClose={() => setModal(null)}>
                  {modal.type === "properties" && (
                    <div className="table-container"><table className="table">
                      <thead><tr><th>#</th><th>Title</th><th>Location</th><th>Price</th><th>Availability</th></tr></thead>
                      <tbody>{properties.length === 0
                        ? <tr><td colSpan="5" style={{ textAlign: "center", color: "var(--text-muted)" }}>No properties assigned.</td></tr>
                        : properties.map(p => <tr key={p.id}>
                          <td style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>{p.id}</td>
                          <td style={{ fontWeight: "600" }}>{p.title}</td>
                          <td style={{ color: "var(--text-secondary)", fontSize: "0.82rem" }}>{p.locality}, {p.city}</td>
                          <td style={{ fontWeight: "600", color: "var(--accent)" }}>₹{p.price?.toLocaleString("en-IN")}</td>
                          <td><span className={`card-badge ${p.is_available ? "badge-success" : "badge-danger"}`} style={{ position: "static" }}>{p.is_available ? "Available" : "Sold"}</span></td>
                        </tr>)}
                      </tbody>
                    </table></div>
                  )}
                  {modal.type === "active_leads" && (
                    <div className="table-container"><table className="table">
                      <thead><tr><th>Buyer</th><th>Property</th><th>Message</th><th>Stage</th></tr></thead>
                      <tbody>{leads.filter(l => l.stage !== "Won" && l.stage !== "Lost").length === 0
                        ? <tr><td colSpan="4" style={{ textAlign: "center", color: "var(--text-muted)" }}>No active leads.</td></tr>
                        : leads.filter(l => l.stage !== "Won" && l.stage !== "Lost").map(l => <tr key={l.id}>
                          <td style={{ fontWeight: "600" }}>{l.buyer_name}<div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{l.buyer_email}</div></td>
                          <td style={{ fontSize: "0.82rem" }}>{l.property_title}</td>
                          <td style={{ color: "var(--text-secondary)", fontSize: "0.82rem", fontStyle: "italic" }}>"{l.message}"</td>
                          <td><span className="card-badge badge-warning" style={{ position: "static" }}>{l.stage}</span></td>
                        </tr>)}
                      </tbody>
                    </table></div>
                  )}
                  {modal.type === "visits" && (
                    <div className="table-container"><table className="table">
                      <thead><tr><th>Property</th><th>Buyer</th><th>Date &amp; Time</th><th>Status</th></tr></thead>
                      <tbody>{visits.filter(v => v.status === "Scheduled").length === 0
                        ? <tr><td colSpan="4" style={{ textAlign: "center", color: "var(--text-muted)" }}>No scheduled visits.</td></tr>
                        : visits.filter(v => v.status === "Scheduled").map(v => <tr key={v.id}>
                          <td style={{ fontWeight: "600" }}>{v.property_title}</td>
                          <td>{v.buyer_name}</td>
                          <td style={{ fontSize: "0.82rem" }}>{new Date(v.visit_date).toLocaleString()}</td>
                          <td><span className="card-badge badge-warning" style={{ position: "static" }}>{v.status}</span></td>
                        </tr>)}
                      </tbody>
                    </table></div>
                  )}
                  {modal.type === "closed_deals" && (
                    <div className="table-container"><table className="table">
                      <thead><tr><th>Property</th><th>Buyer</th><th>Sale Price</th><th>Closing Date</th></tr></thead>
                      <tbody>{deals.filter(d => d.deal_status === "Completed").length === 0
                        ? <tr><td colSpan="4" style={{ textAlign: "center", color: "var(--text-muted)" }}>No closed deals yet.</td></tr>
                        : deals.filter(d => d.deal_status === "Completed").map(d => <tr key={d.id}>
                          <td style={{ fontWeight: "600" }}>{d.property_title}</td>
                          <td>{d.buyer_name}</td>
                          <td style={{ fontWeight: "600", color: "var(--success)" }}>₹{d.sale_price?.toLocaleString("en-IN")}</td>
                          <td style={{ fontSize: "0.82rem" }}>{d.closing_date ? new Date(d.closing_date).toLocaleDateString() : "N/A"}</td>
                        </tr>)}
                      </tbody>
                    </table></div>
                  )}
                  {modal.type === "commissions" && (
                    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                      {deals.filter(d => d.deal_status === "Completed").length === 0
                        ? <p style={{ color: "var(--text-muted)", textAlign: "center", padding: "2rem" }}>No commission data yet.</p>
                        : deals.filter(d => d.deal_status === "Completed").map(d => (
                          <div key={d.id} style={{ padding: "1.25rem", background: "var(--bg-tertiary, var(--bg-secondary))", borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)" }}>
                            <div style={{ fontWeight: "600", marginBottom: "0.75rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.4rem" }}>{d.property_title}</div>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", fontSize: "0.9rem" }}>
                              <div><div style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>Sale Price</div><div style={{ fontWeight: "600" }}>₹{d.sale_price?.toLocaleString("en-IN")}</div></div>
                              <div><div style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>Total Commission</div><div style={{ fontWeight: "600", color: "var(--primary)" }}>₹{d.commission_amount?.toLocaleString("en-IN")}</div></div>
                              <div style={{ background: "rgba(59,130,246,0.08)", padding: "0.5rem", borderRadius: "var(--radius-sm)" }}><div style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>Agency ({d.agency_share_percentage}%)</div><div style={{ fontWeight: "700" }}>₹{d.agency_share?.toLocaleString("en-IN")}</div></div>
                              <div style={{ background: "rgba(16,185,129,0.08)", padding: "0.5rem", borderRadius: "var(--radius-sm)" }}><div style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>My Share ({d.agent_share_percentage}%)</div><div style={{ fontWeight: "700", color: "var(--success)" }}>₹{d.agent_share?.toLocaleString("en-IN")}</div></div>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </DetailModal>
              )}
            </>
          )}
        </div>
      </div>
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default AgentDashboard;
