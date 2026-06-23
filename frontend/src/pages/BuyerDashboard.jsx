import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { favoriteAPI, inquiryAPI, visitAPI, propertyAPI, paymentAPI, loanAPI } from "../services/api";
import PropertyCard from "../components/PropertyCard";
import { Heart, MessageSquare, Calendar, User, Compass, Shuffle, DollarSign, CreditCard, CheckCircle, AlertCircle, Info, Plus } from "lucide-react";

function BuyerDashboard({ user }) {
  const [activeTab, setActiveTab] = useState("favorites");
  const [loading, setLoading] = useState(true);

  // Raw data from APIs
  const [favorites, setFavorites] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [visits, setVisits] = useState([]);
  const [properties, setProperties] = useState([]);
  
  // New features data
  const [recommendations, setRecommendations] = useState({ similar_properties: [], recommended_properties: [] });
  const [loans, setLoans] = useState([]);
  const [paymentReminders, setPaymentReminders] = useState([]);
  
  // Property comparison state
  const [compareIds, setCompareIds] = useState([]);
  const [compareResults, setCompareResults] = useState([]);
  const [comparing, setComparing] = useState(false);

  // Installments details by property state
  const [selectedPaymentPropertyId, setSelectedPaymentPropertyId] = useState("");
  const [paymentSummary, setPaymentSummary] = useState(null);

  // New Loan Form state
  const [loanPropertyId, setLoanPropertyId] = useState("");
  const [loanBankName, setLoanBankName] = useState("");
  const [loanAmount, setLoanAmount] = useState("");
  const [applyingLoan, setApplyingLoan] = useState(false);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const propRes = await propertyAPI.getAll();
      setProperties(propRes.data);

      const favRes = await favoriteAPI.getMy();
      setFavorites(favRes.data);

      const inqRes = await inquiryAPI.getMy();
      setInquiries(inqRes.data);

      const visitRes = await visitAPI.getMy();
      setVisits(visitRes.data);

      // Recommendations
      const recRes = await propertyAPI.getRecommendations();
      setRecommendations(recRes.data);

      // Loans
      const loanRes = await loanAPI.getAll();
      setLoans(loanRes.data);

      // Payment reminders (schedule)
      const payRemRes = await paymentAPI.getReminders();
      setPaymentReminders(payRemRes.data);

    } catch (err) {
      console.error("Error loading buyer dashboard data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [user]);

  const getPropertyTitle = (propId) => {
    const prop = properties.find(p => p.id === propId);
    return prop ? prop.title : `Property #${propId}`;
  };

  const getFavoritedProperties = () => {
    return properties.filter(p => favorites.some(f => f.property_id === p.id));
  };

  const handleFavoriteRemoved = () => {
    favoriteAPI.getMy()
      .then(res => setFavorites(res.data))
      .catch(err => console.error(err));
  };

  // Compare properties trigger
  const toggleCompareSelect = (propId) => {
    if (compareIds.includes(propId)) {
      setCompareIds(compareIds.filter(id => id !== propId));
    } else {
      if (compareIds.length >= 3) {
        alert("You can compare up to 3 properties side-by-side.");
        return;
      }
      setCompareIds([...compareIds, propId]);
    }
  };

  const executeComparison = async () => {
    if (compareIds.length < 1) return;
    setComparing(true);
    try {
      const res = await propertyAPI.compare(compareIds);
      setCompareResults(res.data);
    } catch (err) {
      console.error("Failed to compare properties:", err);
      alert("Could not load property details for comparison.");
    } finally {
      setComparing(false);
    }
  };

  // Load specific property payment ledger
  const fetchPaymentSummary = async (propId) => {
    if (!propId) {
      setPaymentSummary(null);
      return;
    }
    try {
      const res = await paymentAPI.getSummary(propId, user.id);
      setPaymentSummary(res.data);
    } catch (err) {
      console.error("Failed to fetch payment summary:", err);
      alert("Could not load payment ledger.");
    }
  };

  // Apply for loan
  const handleApplyLoan = async (e) => {
    e.preventDefault();
    if (!loanPropertyId || !loanBankName || !loanAmount) {
      alert("Please fill in all loan query details.");
      return;
    }
    setApplyingLoan(true);
    try {
      await loanAPI.apply({
        property_id: parseInt(loanPropertyId),
        bank_name: loanBankName,
        loan_amount: parseFloat(loanAmount)
      });
      alert("Loan query application submitted successfully!");
      setLoanPropertyId("");
      setLoanBankName("");
      setLoanAmount("");
      
      // Reload loan status list
      const loanRes = await loanAPI.getAll();
      setLoans(loanRes.data);
    } catch (err) {
      console.error(err);
      alert("Could not apply for loan.");
    } finally {
      setApplyingLoan(false);
    }
  };

  return (
    <div className="container">
      <h2 style={{ marginBottom: "1.5rem" }}>Buyer Dashboard</h2>
      
      <div className="dashboard-grid">
        {/* Sidebar Menu */}
        <div className="dashboard-sidebar">
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.5rem 1rem 1rem 1rem", borderBottom: "1px solid var(--border-color)", marginBottom: "1rem" }}>
            <div style={{ width: "36px", height: "36px", borderRadius: "50%", backgroundColor: "var(--bg-tertiary)", display: "flex", alignItems: "center", justifyOrigin: "center", justifyContent: "center" }}>
              <User size={18} className="text-secondary" />
            </div>
            <div>
              <div style={{ fontWeight: "600", fontSize: "0.95rem", color: "var(--text-primary)" }}>{user.name || user.email.split('@')[0]}</div>
              <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Buyer Portal</div>
            </div>
          </div>

          <button 
            className={`dashboard-menu-item ${activeTab === "favorites" ? "active" : ""}`}
            onClick={() => setActiveTab("favorites")}
          >
            <Heart size={16} />
            <span>My Favorites ({favorites.length})</span>
          </button>
          
          <button 
            className={`dashboard-menu-item ${activeTab === "inquiries" ? "active" : ""}`}
            onClick={() => setActiveTab("inquiries")}
          >
            <MessageSquare size={16} />
            <span>Submitted Inquiries ({inquiries.length})</span>
          </button>

          <button 
            className={`dashboard-menu-item ${activeTab === "visits" ? "active" : ""}`}
            onClick={() => setActiveTab("visits")}
          >
            <Calendar size={16} />
            <span>Scheduled Visits ({visits.length})</span>
          </button>

          <button 
            className={`dashboard-menu-item ${activeTab === "compare" ? "active" : ""}`}
            onClick={() => {
              setActiveTab("compare");
              executeComparison();
            }}
          >
            <Shuffle size={16} />
            <span>Compare Properties ({compareIds.length})</span>
          </button>

          <button 
            className={`dashboard-menu-item ${activeTab === "recommendations" ? "active" : ""}`}
            onClick={() => setActiveTab("recommendations")}
          >
            <Compass size={16} />
            <span>Recommendations</span>
          </button>

          <button 
            className={`dashboard-menu-item ${activeTab === "payments" ? "active" : ""}`}
            onClick={() => setActiveTab("payments")}
          >
            <DollarSign size={16} />
            <span>Payments & Ledgers</span>
          </button>

          <button 
            className={`dashboard-menu-item ${activeTab === "loans" ? "active" : ""}`}
            onClick={() => setActiveTab("loans")}
          >
            <CreditCard size={16} />
            <span>Loans & Financing</span>
          </button>
        </div>

        {/* Dashboard Content Panel */}
        <div className="dashboard-content">
          {loading ? (
            <div style={{ display: "flex", justifyContent: "center", padding: "4rem" }}>
              <div style={{ border: '4px solid var(--border-color)', borderTop: '4px solid var(--primary)', borderRadius: '50%', width: '32px', height: '32px', animation: 'spin 1s linear infinite' }} />
            </div>
          ) : (
            <>
              {activeTab === "favorites" && (
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
                    <h3>My Favorites</h3>
                    {compareIds.length > 0 && (
                      <button 
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          setActiveTab("compare");
                          executeComparison();
                        }}
                      >
                        <Shuffle size={14} />
                        <span>Compare Selected ({compareIds.length})</span>
                      </button>
                    )}
                  </div>

                  {getFavoritedProperties().length === 0 ? (
                    <div style={{ 
                      textAlign: "center", 
                      padding: "4rem 2rem", 
                      backgroundColor: "var(--bg-secondary)", 
                      borderRadius: "var(--radius-lg)", 
                      border: "1px solid var(--border-color)",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "0.5rem"
                    }}>
                      <Heart size={44} style={{ color: "var(--text-muted)", opacity: 0.7, marginBottom: "0.5rem" }} />
                      <h4 style={{ fontWeight: "600", fontSize: "1.1rem", color: "var(--text-primary)" }}>No Favorites Saved</h4>
                      <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", maxWidth: "360px", margin: "0 auto 1.5rem auto", lineHeight: "1.6" }}>
                        Start exploring properties! Click the heart icon on any listing to keep track of the homes you love.
                      </p>
                      <Link to="/" className="btn btn-primary btn-sm" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
                        <Compass size={15} />
                        <span>Browse Properties</span>
                      </Link>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                      <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                        Select checkboxes on property cards to add them to your comparison tray (up to 3).
                      </p>
                      <div className="grid">
                        {getFavoritedProperties().map(prop => (
                          <div key={prop.id} style={{ position: "relative" }}>
                            <div style={{ position: "absolute", zIndex: 10, top: "1rem", left: "1rem", backgroundColor: "rgba(15, 23, 42, 0.85)", padding: "0.35rem 0.65rem", borderRadius: "var(--radius-sm)", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                              <input 
                                type="checkbox"
                                checked={compareIds.includes(prop.id)}
                                onChange={() => toggleCompareSelect(prop.id)}
                                id={`compare-check-${prop.id}`}
                                style={{ width: "14px", height: "14px", cursor: "pointer" }}
                              />
                              <label htmlFor={`compare-check-${prop.id}`} style={{ color: "white", fontSize: "0.75rem", cursor: "pointer", fontWeight: "600" }}>Compare</label>
                            </div>
                            <PropertyCard 
                              property={prop} 
                              isFavoritedInitial={true}
                              onFavoriteStatusChanged={handleFavoriteRemoved} 
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "inquiries" && (
                <div>
                  <h3 style={{ marginBottom: "1.5rem" }}>Submitted Inquiries</h3>
                  {inquiries.length === 0 ? (
                    <div style={{ 
                      textAlign: "center", 
                      padding: "4rem 2rem", 
                      backgroundColor: "var(--bg-secondary)", 
                      borderRadius: "var(--radius-lg)", 
                      border: "1px solid var(--border-color)",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "0.5rem"
                    }}>
                      <MessageSquare size={44} style={{ color: "var(--text-muted)", opacity: 0.7, marginBottom: "0.5rem" }} />
                      <h4 style={{ fontWeight: "600", fontSize: "1.1rem", color: "var(--text-primary)" }}>No Inquiries Submitted</h4>
                      <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", maxWidth: "360px", margin: "0 auto 1.5rem auto", lineHeight: "1.6" }}>
                        Interested in a property? Send an inquiry message to the owner directly from the listing's details page.
                      </p>
                      <Link to="/" className="btn btn-primary btn-sm" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
                        <Compass size={15} />
                        <span>Explore Listings</span>
                      </Link>
                    </div>
                  ) : (
                    <div className="table-container">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Property</th>
                            <th>Inquiry Message</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {inquiries.map((inq) => (
                            <tr key={inq.id}>
                              <td style={{ fontWeight: "500" }}>{getPropertyTitle(inq.property_id)}</td>
                              <td style={{ color: "var(--text-secondary)" }}>{inq.message}</td>
                              <td>
                                <span className={`card-badge ${
                                  inq.status === "pending" ? "badge-warning" : 
                                  inq.status === "contacted" ? "badge-info" : "badge-success"
                                }`} style={{ position: "static" }}>
                                  {inq.status}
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

              {activeTab === "visits" && (
                <div>
                  <h3 style={{ marginBottom: "1.5rem" }}>Scheduled Visits</h3>
                  {visits.length === 0 ? (
                    <div style={{ 
                      textAlign: "center", 
                      padding: "4rem 2rem", 
                      backgroundColor: "var(--bg-secondary)", 
                      borderRadius: "var(--radius-lg)", 
                      border: "1px solid var(--border-color)",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "0.5rem"
                    }}>
                      <Calendar size={44} style={{ color: "var(--text-muted)", opacity: 0.7, marginBottom: "0.5rem" }} />
                      <h4 style={{ fontWeight: "600", fontSize: "1.1rem", color: "var(--text-primary)" }}>No Visits Scheduled</h4>
                      <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", maxWidth: "360px", margin: "0 auto 1.5rem auto", lineHeight: "1.6" }}>
                        Want to tour a house or apartment? Choose a date and schedule a physical walkthrough from the details page.
                      </p>
                      <Link to="/" className="btn btn-primary btn-sm" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
                        <Compass size={15} />
                        <span>Schedule a Visit</span>
                      </Link>
                    </div>
                  ) : (
                    <div className="table-container">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Property</th>
                            <th>Scheduled Date & Time</th>
                          </tr>
                        </thead>
                        <tbody>
                          {visits.map((v) => (
                            <tr key={v.id}>
                              <td style={{ fontWeight: "500" }}>{getPropertyTitle(v.property_id)}</td>
                              <td style={{ color: "var(--text-secondary)" }}>
                                {new Date(v.visit_date).toLocaleString("en-IN", {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "compare" && (
                <div>
                  <h3 style={{ marginBottom: "1.5rem" }}>Property Comparison side-by-side</h3>
                  
                  {compareIds.length === 0 ? (
                    <p style={{ color: "var(--text-muted)" }}>Please select favorited properties to compare.</p>
                  ) : comparing ? (
                    <div style={{ display: "flex", justifyContent: "center", padding: "2rem" }}>
                      <div style={{ border: '3px solid var(--border-color)', borderTop: '3px solid var(--primary)', borderRadius: '50%', width: '24px', height: '24px', animation: 'spin 1s linear infinite' }} />
                    </div>
                  ) : (
                    <div className="table-container" style={{ marginBottom: "2rem" }}>
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Feature</th>
                            {compareResults.map(p => (
                              <th key={p.id}>{p.title}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td style={{ fontWeight: "600" }}>Price</td>
                            {compareResults.map(p => (
                              <td key={p.id} style={{ color: "var(--accent)", fontWeight: "700" }}>₹ {p.price.toLocaleString("en-IN")}</td>
                            ))}
                          </tr>
                          <tr>
                            <td style={{ fontWeight: "600" }}>Location</td>
                            {compareResults.map(p => (
                              <td key={p.id}>{p.location || "N/A"} ({p.locality}, {p.city})</td>
                            ))}
                          </tr>
                          <tr>
                            <td style={{ fontWeight: "600" }}>Area</td>
                            {compareResults.map(p => (
                              <td key={p.id} style={{ fontWeight: "500" }}>{p.area ? `${p.area} sqft` : "N/A"}</td>
                            ))}
                          </tr>
                          <tr>
                            <td style={{ fontWeight: "600" }}>Configuration</td>
                            {compareResults.map(p => (
                              <td key={p.id} style={{ fontWeight: "500" }}>{p.bedrooms || "--"} BHK • {p.bathrooms || "--"} Bath</td>
                            ))}
                          </tr>
                          <tr>
                            <td style={{ fontWeight: "600" }}>Amenities</td>
                            {compareResults.map(p => (
                              <td key={p.id}>
                                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.25rem" }}>
                                  {p.amenities 
                                    ? (Array.isArray(p.amenities) ? p.amenities : p.amenities.split(",")).map((a, idx) => (
                                        <span key={idx} style={{ fontSize: "0.7rem", backgroundColor: "var(--bg-tertiary)", padding: "0.15rem 0.4rem", borderRadius: "3px" }}>{a.trim()}</span>
                                      ))
                                    : "None"
                                  }
                                </div>
                              </td>
                            ))}
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "recommendations" && (
                <div>
                  <h3 style={{ marginBottom: "1.5rem" }}>Personalized Recommendations</h3>
                  <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1.5rem" }}>
                    Tailored listings dynamically recommended based on your recent searches and favorited properties.
                  </p>

                  {(recommendations.recommended_properties && recommendations.recommended_properties.length > 0) ? (
                    <div className="grid">
                      {recommendations.recommended_properties.map(prop => (
                        <PropertyCard key={prop.id} property={prop} />
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: "var(--text-muted)" }}>No recommendations available at this time. Start favoriting properties to build your profile demand score!</p>
                  )}
                </div>
              )}

              {activeTab === "payments" && (
                <div>
                  <h3 style={{ marginBottom: "1.5rem" }}>Installment Ledgers & Schedules</h3>

                  {/* Payment schedule alert reminders */}
                  {paymentReminders.length > 0 && (
                    <div style={{ backgroundColor: "rgba(245, 158, 11, 0.1)", border: "1px solid var(--warning)", padding: "1rem", borderRadius: "var(--radius-md)", marginBottom: "1.5rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--warning)", fontWeight: "600", marginBottom: "0.5rem" }}>
                        <AlertCircle size={18} />
                        <span>Upcoming Payments Reminders</span>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                        {paymentReminders.map(rem => (
                          <div key={rem.id} style={{ fontSize: "0.85rem", color: "var(--text-primary)" }}>
                            • <strong>{rem.installment_name}</strong> for property <em>{getPropertyTitle(rem.property_id)}</em>: <strong>₹ {rem.amount.toLocaleString("en-IN")}</strong> due on {new Date(rem.due_date).toLocaleDateString()}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div style={{ display: "flex", gap: "1rem", alignItems: "center", marginBottom: "1.5rem" }}>
                    <div style={{ flex: 1 }}>
                      <label className="form-label" style={{ fontWeight: "600" }}>Select Property to view complete Ledger:</label>
                      <select 
                        className="form-control" 
                        value={selectedPaymentPropertyId} 
                        onChange={(e) => {
                          setSelectedPaymentPropertyId(e.target.value);
                          fetchPaymentSummary(e.target.value);
                        }}
                      >
                        <option value="">-- Choose Purchased Property --</option>
                        {properties.map(p => (
                          <option key={p.id} value={p.id}>{p.title}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {paymentSummary ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                      {/* Financial summary blocks */}
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem" }}>
                        <div style={{ backgroundColor: "var(--bg-secondary)", border: "1px solid var(--border-color)", padding: "1rem", borderRadius: "var(--radius-md)", textAlign: "center" }}>
                          <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase" }}>Total Paid</div>
                          <div style={{ fontSize: "1.25rem", fontWeight: "700", color: "var(--accent)" }}>₹ {paymentSummary.total_paid.toLocaleString("en-IN")}</div>
                        </div>
                        <div style={{ backgroundColor: "var(--bg-secondary)", border: "1px solid var(--border-color)", padding: "1rem", borderRadius: "var(--radius-md)", textAlign: "center" }}>
                          <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase" }}>Outstanding Balance</div>
                          <div style={{ fontSize: "1.25rem", fontWeight: "700", color: "var(--danger)" }}>₹ {paymentSummary.outstanding_balance.toLocaleString("en-IN")}</div>
                        </div>
                        <div style={{ backgroundColor: "var(--bg-secondary)", border: "1px solid var(--border-color)", padding: "1rem", borderRadius: "var(--radius-md)", textAlign: "center" }}>
                          <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase" }}>Installment Progress</div>
                          <div style={{ fontSize: "1.25rem", fontWeight: "700" }}>{paymentSummary.installments.filter(i => i.status === "Paid").length} / {paymentSummary.installments.length} Paid</div>
                        </div>
                      </div>

                      {/* Installments table */}
                      <div className="table-container">
                        <table className="table">
                          <thead>
                            <tr>
                              <th>Installment</th>
                              <th>Due Date</th>
                              <th>Amount</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {paymentSummary.installments.map(inst => (
                              <tr key={inst.id}>
                                <td style={{ fontWeight: "600" }}>{inst.installment_name}</td>
                                <td>{new Date(inst.due_date).toLocaleDateString()}</td>
                                <td>₹ {inst.amount.toLocaleString("en-IN")}</td>
                                <td>
                                  <span className={`card-badge ${inst.status === "Paid" ? "badge-success" : "badge-warning"}`} style={{ position: "static" }}>
                                    {inst.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <div style={{ padding: "2rem", textAlign: "center", backgroundColor: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-md)", color: "var(--text-muted)" }}>
                      <Info size={24} style={{ display: "block", margin: "0 auto 0.5rem auto" }} />
                      <span>Select a property from the dropdown to load outstanding balances, installment ledgers, and transaction metrics.</span>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "loans" && (
                <div>
                  <h3 style={{ marginBottom: "1.5rem" }}>Loans & Financing Queries</h3>

                  {/* Loan submit form */}
                  <div style={{ backgroundColor: "var(--bg-secondary)", border: "1px solid var(--border-color)", padding: "1.5rem", borderRadius: "var(--radius-lg)", marginBottom: "2rem", boxShadow: "var(--shadow-sm)" }}>
                    <h4 style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
                      <Plus size={16} />
                      <span>Request Bank Financing Approval</span>
                    </h4>

                    <form onSubmit={handleApplyLoan} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem", alignItems: "flex-end" }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Property</label>
                        <select 
                          className="form-control" 
                          value={loanPropertyId} 
                          onChange={(e) => setLoanPropertyId(e.target.value)} 
                          required
                        >
                          <option value="">-- Choose Property --</option>
                          {properties.map(p => (
                            <option key={p.id} value={p.id}>{p.title}</option>
                          ))}
                        </select>
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Bank Name</label>
                        <input 
                          type="text" 
                          className="form-control" 
                          placeholder="e.g. HDFC Bank, SBI" 
                          value={loanBankName} 
                          onChange={(e) => setLoanBankName(e.target.value)} 
                          required 
                        />
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Loan Amount (₹)</label>
                        <input 
                          type="number" 
                          className="form-control" 
                          placeholder="Amount in Rupees" 
                          value={loanAmount} 
                          onChange={(e) => setLoanAmount(e.target.value)} 
                          required 
                        />
                      </div>

                      <button 
                        type="submit" 
                        className="btn btn-primary"
                        disabled={applyingLoan}
                      >
                        {applyingLoan ? "Submitting..." : "Apply Query"}
                      </button>
                    </form>
                  </div>

                  {/* Loan applications checklist */}
                  <h4 style={{ marginBottom: "1rem" }}>Submitted Financing Checklist</h4>
                  
                  {loans.length === 0 ? (
                    <p style={{ color: "var(--text-muted)" }}>No loan queries submitted yet.</p>
                  ) : (
                    <div className="table-container">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Property</th>
                            <th>Bank Name</th>
                            <th>Requested Amount</th>
                            <th>Approval Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {loans.map(loan => (
                            <tr key={loan.id}>
                              <td style={{ fontWeight: "600" }}>{getPropertyTitle(loan.property_id)}</td>
                              <td>{loan.bank_name}</td>
                              <td>₹ {loan.loan_amount.toLocaleString("en-IN")}</td>
                              <td>
                                <span className={`card-badge ${
                                  loan.loan_status === "Approved" ? "badge-success" : 
                                  loan.loan_status === "Rejected" ? "badge-danger" : "badge-warning"
                                }`} style={{ position: "static" }}>
                                  {loan.loan_status}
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

export default BuyerDashboard;
