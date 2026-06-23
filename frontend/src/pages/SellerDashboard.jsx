import { useEffect, useState } from "react";
import { propertyAPI, dashboardAPI, imageAPI, inquiryAPI } from "../services/api";
import { PlusCircle, Building, FileImage, MessageSquare, Trash2, Edit3, Check, X, ShieldAlert, BarChart3, CheckCircle2, Clock } from "lucide-react";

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

function SellerDashboard({ user }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);

  // States
  const [stats, setStats] = useState({ total_properties: 0, approved_properties: 0, pending_properties: 0 });
  const [myProperties, setMyProperties] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  
  // Add property form state
  const [addForm, setAddForm] = useState({
    title: "",
    description: "",
    price: "",
    city: "",
    locality: "",
    property_type: "apartment"
  });

  // Edit property form state
  const [editingPropId, setEditingPropId] = useState(null);
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    price: "",
    city: "",
    locality: "",
    property_type: "apartment"
  });

  // Image upload state
  const [selectedPropId, setSelectedPropId] = useState("");
  const [uploadFile, setUploadFile] = useState(null);
  const [currentImages, setCurrentImages] = useState([]);
  const [uploading, setUploading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      // Load stats
      const statsRes = await dashboardAPI.getSeller();
      setStats(statsRes.data);

      // Load my properties
      const propsRes = await propertyAPI.getMy();
      setMyProperties(propsRes.data);
      if (propsRes.data.length > 0 && !selectedPropId) {
        setSelectedPropId(propsRes.data[0].id.toString());
      }

      // Load inquiries
      const inqRes = await inquiryAPI.getAll();
      // Filter inquiries matching seller's properties
      const myPropIds = propsRes.data.map(p => p.id);
      const filteredInquiries = inqRes.data.filter(inq => myPropIds.includes(inq.property_id));
      setInquiries(filteredInquiries);

    } catch (err) {
      console.error("Error loading seller dashboard data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  // Load images for the selected property in the image upload tab
  const fetchPropertyImages = async (propId) => {
    if (!propId) return;
    try {
      const res = await imageAPI.getByProperty(parseInt(propId));
      setCurrentImages(res.data);
    } catch (err) {
      console.error("Error loading images:", err);
    }
  };

  useEffect(() => {
    if (selectedPropId) {
      fetchPropertyImages(selectedPropId);
    }
  }, [selectedPropId]);

  // Handlers
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    try {
      const newProp = await propertyAPI.create({
        ...addForm,
        price: parseFloat(addForm.price)
      });
      alert("Property submitted for admin approval!");
      setAddForm({
        title: "",
        description: "",
        price: "",
        city: "",
        locality: "",
        property_type: "apartment"
      });
      loadData();
      setActiveTab("overview");
    } catch (err) {
      console.error(err);
      alert("Failed to submit property.");
    }
  };

  const handleEditClick = (prop) => {
    setEditingPropId(prop.id);
    setEditForm({
      title: prop.title,
      description: prop.description,
      price: prop.price,
      city: prop.city,
      locality: prop.locality,
      property_type: prop.property_type
    });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      await propertyAPI.update(editingPropId, {
        ...editForm,
        price: parseFloat(editForm.price)
      });
      alert("Property updated!");
      setEditingPropId(null);
      loadData();
    } catch (err) {
      console.error(err);
      alert("Failed to update property.");
    }
  };

  const handleDeleteProperty = async (id) => {
    if (!window.confirm("Are you sure you want to delete this property listing?")) return;
    try {
      await propertyAPI.delete(id);
      alert("Property listing deleted.");
      loadData();
    } catch (err) {
      console.error(err);
      alert("Failed to delete property.");
    }
  };

  const handleImageUpload = async (e) => {
    e.preventDefault();
    if (!uploadFile || !selectedPropId) return;
    setUploading(true);
    try {
      await imageAPI.upload(parseInt(selectedPropId), uploadFile);
      alert("Image uploaded!");
      setUploadFile(null);
      // Reset input
      document.getElementById("property-image-file-input").value = "";
      fetchPropertyImages(selectedPropId);
    } catch (err) {
      console.error(err);
      alert("Failed to upload image.");
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteImage = async (imgId) => {
    try {
      await imageAPI.delete(imgId);
      alert("Image deleted.");
      fetchPropertyImages(selectedPropId);
    } catch (err) {
      console.error(err);
      alert("Failed to delete image.");
    }
  };

  const handleUpdateInquiryStatus = async (inqId, status) => {
    try {
      await inquiryAPI.updateStatus(inqId, status);
      alert(`Inquiry marked as ${status}`);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  // Helper: map property_id to title
  const getPropTitle = (id) => {
    const prop = myProperties.find(p => p.id === id);
    return prop ? prop.title : `Property #${id}`;
  };

  return (
    <div className="container">
      <h2>Seller Dashboard</h2>

      <div className="dashboard-grid">
        {/* Sidebar Menu */}
        <div className="dashboard-sidebar">
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.5rem 1rem 1rem 1rem", borderBottom: "1px solid var(--border-color)", marginBottom: "1rem" }}>
            <Building size={20} className="text-secondary" />
            <div>
              <div style={{ fontWeight: "600", fontSize: "0.95rem" }}>{user.name}</div>
              <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Seller Portal</div>
            </div>
          </div>

          <button 
            className={`dashboard-menu-item ${activeTab === "overview" ? "active" : ""}`}
            onClick={() => setActiveTab("overview")}
          >
            <BarChart3 size={16} />
            <span>Overview & Listings</span>
          </button>
          
          <button 
            className={`dashboard-menu-item ${activeTab === "add" ? "active" : ""}`}
            onClick={() => setActiveTab("add")}
          >
            <PlusCircle size={16} />
            <span>Add Property</span>
          </button>

          <button 
            className={`dashboard-menu-item ${activeTab === "images" ? "active" : ""}`}
            onClick={() => setActiveTab("images")}
          >
            <FileImage size={16} />
            <span>Upload Images</span>
          </button>

          <button 
            className={`dashboard-menu-item ${activeTab === "inquiries" ? "active" : ""}`}
            onClick={() => {
              setActiveTab("inquiries");
              loadData(); // Reload to get fresh inquiries
            }}
          >
            <MessageSquare size={16} />
            <span>Customer Inquiries ({inquiries.length})</span>
          </button>
        </div>

        {/* Content Section */}
        <div className="dashboard-content">
          {loading && activeTab === "overview" ? (
            <div style={{ display: "flex", justifyContent: "center", padding: "4rem" }}>
              <div style={{ border: '4px solid var(--border-color)', borderTop: '4px solid var(--primary)', borderRadius: '50%', width: '32px', height: '32px', animation: 'spin 1s linear infinite' }} />
            </div>
          ) : (
            <>
              {/* Tab: Overview & Listings */}
              {activeTab === "overview" && (
                <div>
                  {/* Stats Summary */}
                  <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "0.75rem", marginTop: "-0.25rem" }}>Click any card to view your properties.</p>
                  <div className="stats-grid" style={{ marginBottom: "2rem" }}>
                    <StatCard value={stats.total_properties} label="Total Listings"
                      onClick={() => setModal({ type: "all", title: "All My Listings", icon: Building })} />
                    <StatCard value={stats.approved_properties} label="Approved" color="var(--accent)"
                      onClick={() => setModal({ type: "approved", title: "Approved Properties", icon: CheckCircle2 })} />
                    <StatCard value={stats.pending_properties} label="Pending Approval" color="var(--warning)"
                      onClick={() => setModal({ type: "pending", title: "Pending Approval", icon: Clock })} />
                  </div>

                  <h3 style={{ marginBottom: "1.5rem" }}>My Properties</h3>

                  {editingPropId ? (
                    /* Edit Form overlay */
                    <div style={{ padding: "1.5rem", border: "1px solid var(--border-color)", borderRadius: "var(--radius-lg)", backgroundColor: "var(--bg-secondary)" }}>
                      <h4 style={{ marginBottom: "1rem", fontWeight: "600" }}>Edit Property Details</h4>
                      <form onSubmit={handleEditSubmit}>
                        <div className="form-group">
                          <label className="form-label">Title</label>
                          <input type="text" className="form-control" value={editForm.title} onChange={e => setEditForm({...editForm, title: e.target.value})} required />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Description</label>
                          <textarea className="form-control" rows="3" value={editForm.description} onChange={e => setEditForm({...editForm, description: e.target.value})} required />
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                          <div className="form-group">
                            <label className="form-label">Price (₹)</label>
                            <input type="number" className="form-control" value={editForm.price} onChange={e => setEditForm({...editForm, price: e.target.value})} required />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Property Type</label>
                            <select className="form-control" value={editForm.property_type} onChange={e => setEditForm({...editForm, property_type: e.target.value})} required>
                              <option value="apartment">Apartment</option>
                              <option value="house">House</option>
                              <option value="villa">Villa</option>
                              <option value="condo">Condo</option>
                              <option value="office">Office</option>
                            </select>
                          </div>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                          <div className="form-group">
                            <label className="form-label">City</label>
                            <input type="text" className="form-control" value={editForm.city} onChange={e => setEditForm({...editForm, city: e.target.value})} required />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Locality</label>
                            <input type="text" className="form-control" value={editForm.locality} onChange={e => setEditForm({...editForm, locality: e.target.value})} required />
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: "1rem", marginTop: "1rem" }}>
                          <button type="submit" className="btn btn-primary btn-sm">Save Changes</button>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditingPropId(null)}>Cancel</button>
                        </div>
                      </form>
                    </div>
                  ) : myProperties.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "3rem", backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                      <p style={{ color: "var(--text-secondary)" }}>You have not created any listings yet.</p>
                      <button onClick={() => setActiveTab("add")} className="btn btn-primary btn-sm" style={{ marginTop: "1rem" }}>Add Your First Property</button>
                    </div>
                  ) : (
                    <div className="table-container">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Property</th>
                            <th>Location</th>
                            <th>Price</th>
                            <th>Status</th>
                            <th>Verified</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {myProperties.map(prop => (
                            <tr key={prop.id}>
                              <td style={{ fontWeight: "500" }}>{prop.title}</td>
                              <td style={{ color: "var(--text-secondary)" }}>{prop.locality}, {prop.city}</td>
                              <td>₹ {prop.price.toLocaleString("en-IN")}</td>
                              <td>
                                <span className={`card-badge ${(!prop.status || prop.status.toLowerCase() === "available") ? "badge-success" : "badge-warning"}`} style={{ position: "static", textTransform: "capitalize" }}>
                                  {prop.status || "available"}
                                </span>
                              </td>
                              <td>
                                <span className={`card-badge ${prop.is_approved ? "badge-success" : "badge-warning"}`} style={{ position: "static" }}>
                                  {prop.is_approved ? "Approved" : "Pending"}
                                </span>
                              </td>
                              <td>
                                <div style={{ display: "flex", gap: "0.5rem" }}>
                                  <button onClick={() => handleEditClick(prop)} className="btn btn-secondary btn-sm" style={{ padding: "0.25rem 0.5rem" }} title="Edit">
                                    <Edit3 size={14} />
                                  </button>
                                  <button onClick={() => handleDeleteProperty(prop.id)} className="btn btn-danger btn-sm" style={{ padding: "0.25rem 0.5rem" }} title="Delete">
                                    <Trash2 size={14} />
                                  </button>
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

              {/* Tab: Add Property */}
              {activeTab === "add" && (
                <div style={{ backgroundColor: "var(--bg-secondary)", padding: "2rem", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                  <h3 style={{ marginBottom: "1.5rem" }}>List New Property</h3>
                  
                  <form onSubmit={handleAddSubmit}>
                    <div className="form-group">
                      <label className="form-label">Property Title</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Spacious 3 BHK Sea View Apartment"
                        value={addForm.title}
                        onChange={(e) => setAddForm({ ...addForm, title: e.target.value })}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Detailed Description</label>
                      <textarea
                        rows="4"
                        className="form-control"
                        placeholder="Detail the highlights, layout, amenities, transport availability, etc..."
                        value={addForm.description}
                        onChange={(e) => setAddForm({ ...addForm, description: e.target.value })}
                        required
                      />
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                      <div className="form-group">
                        <label className="form-label">Price (INR ₹)</label>
                        <input
                          type="number"
                          className="form-control"
                          placeholder="e.g. 7500000"
                          value={addForm.price}
                          onChange={(e) => setAddForm({ ...addForm, price: e.target.value })}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Property Type</label>
                        <select
                          className="form-control"
                          value={addForm.property_type}
                          onChange={(e) => setAddForm({ ...addForm, property_type: e.target.value })}
                          required
                        >
                          <option value="apartment">Apartment</option>
                          <option value="house">House</option>
                          <option value="villa">Villa</option>
                          <option value="condo">Condo</option>
                          <option value="office">Office</option>
                        </select>
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                      <div className="form-group">
                        <label className="form-label">City</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. Mumbai"
                          value={addForm.city}
                          onChange={(e) => setAddForm({ ...addForm, city: e.target.value })}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Locality</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. Bandra West"
                          value={addForm.locality}
                          onChange={(e) => setAddForm({ ...addForm, locality: e.target.value })}
                          required
                        />
                      </div>
                    </div>

                    <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "1rem", height: "45px" }}>
                      Post Property Listing
                    </button>
                  </form>
                </div>
              )}

              {/* Tab: Upload Images */}
              {activeTab === "images" && (
                <div style={{ backgroundColor: "var(--bg-secondary)", padding: "2rem", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                  <h3 style={{ marginBottom: "1.5rem" }}>Upload Property Images</h3>

                  {myProperties.length === 0 ? (
                    <div style={{ textAlign: "center", color: "var(--text-secondary)" }}>
                      You need to add a property listing first before uploading images.
                    </div>
                  ) : (
                    <div>
                      <form onSubmit={handleImageUpload} style={{ display: "flex", gap: "1rem", alignItems: "flex-end", flexWrap: "wrap", marginBottom: "2rem" }}>
                        <div className="form-group" style={{ flexGrow: 1, minWidth: "200px", marginBottom: 0 }}>
                          <label className="form-label">Select Property Listing</label>
                          <select 
                            className="form-control"
                            value={selectedPropId}
                            onChange={(e) => setSelectedPropId(e.target.value)}
                            required
                          >
                            {myProperties.map(p => (
                              <option key={p.id} value={p.id}>{p.title}</option>
                            ))}
                          </select>
                        </div>
                        <div className="form-group" style={{ flexGrow: 1, minWidth: "200px", marginBottom: 0 }}>
                          <label className="form-label">Image File</label>
                          <input 
                            id="property-image-file-input"
                            type="file" 
                            accept="image/*"
                            className="form-control"
                            onChange={(e) => setUploadFile(e.target.files[0])}
                            required
                          />
                        </div>
                        <button type="submit" className="btn btn-primary" style={{ height: "45px" }} disabled={uploading}>
                          {uploading ? "Uploading..." : "Upload File"}
                        </button>
                      </form>

                      {/* Display current image list */}
                      <h4 style={{ marginBottom: "1rem", fontWeight: "600" }}>Current Gallery Images ({currentImages.length})</h4>
                      {currentImages.length === 0 ? (
                        <p style={{ color: "var(--text-muted)" }}>No custom images uploaded for this listing yet. Showing default placeholder fallback on listings.</p>
                      ) : (
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: "1rem" }}>
                          {currentImages.map((img) => {
                            const url = img.image_url.startsWith("uploads/") ? `http://127.0.0.1:8000/${img.image_url}` : img.image_url;
                            return (
                              <div key={img.id} style={{ position: "relative", height: "90px", borderRadius: "var(--radius-sm)", overflow: "hidden", border: "1px solid var(--border-color)" }}>
                                <img src={url} alt="Listing Visual" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                <button 
                                  onClick={() => handleDeleteImage(img.id)}
                                  className="btn btn-danger btn-sm"
                                  style={{ position: "absolute", top: "4px", right: "4px", padding: "0.2rem", borderRadius: "50%" }}
                                  title="Delete Image"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Tab: Customer Inquiries */}
              {activeTab === "inquiries" && (
                <div>
                  <h3 style={{ marginBottom: "1.5rem" }}>Customer Inquiries</h3>

                  {inquiries.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "3rem", backgroundColor: "var(--bg-secondary)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-color)" }}>
                      <p style={{ color: "var(--text-secondary)" }}>No inquiries received yet on your listings.</p>
                    </div>
                  ) : (
                    <div className="table-container">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Listing Title</th>
                            <th>Buyer ID</th>
                            <th>Inquiry Message</th>
                            <th>Status</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {inquiries.map((inq) => (
                            <tr key={inq.id}>
                              <td style={{ fontWeight: "500" }}>{getPropTitle(inq.property_id)}</td>
                              <td>User #{inq.buyer_id}</td>
                              <td style={{ color: "var(--text-secondary)" }}>{inq.message}</td>
                              <td>
                                <span className={`card-badge ${
                                  inq.status === "pending" ? "badge-warning" : 
                                  inq.status === "contacted" ? "badge-info" : "badge-success"
                                }`} style={{ position: "static", textTransform: "capitalize" }}>
                                  {inq.status}
                                </span>
                              </td>
                              <td>
                                <div style={{ display: "flex", gap: "0.5rem" }}>
                                  <button 
                                    onClick={() => handleUpdateInquiryStatus(inq.id, "contacted")} 
                                    className="btn btn-secondary btn-sm" 
                                    style={{ padding: "0.25rem 0.5rem", display: "flex", alignItems: "center", gap: "0.2rem" }}
                                    title="Mark Contacted"
                                  >
                                    <span>Contacted</span>
                                  </button>
                                  <button 
                                    onClick={() => handleUpdateInquiryStatus(inq.id, "completed")} 
                                    className="btn btn-accent btn-sm" 
                                    style={{ padding: "0.25rem 0.5rem", display: "flex", alignItems: "center", gap: "0.2rem" }}
                                    title="Mark Completed"
                                  >
                                    <Check size={12} />
                                    <span>Done</span>
                                  </button>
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

export default SellerDashboard;
