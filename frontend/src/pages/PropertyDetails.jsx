import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { propertyAPI, imageAPI, inquiryAPI, visitAPI, favoriteAPI, documentAPI } from "../services/api";
import { MapPin, Calendar, MessageSquare, Heart, ArrowLeft, Info, CheckCircle, FileText, Trash2, Upload, Clock, ChevronRight } from "lucide-react";

function PropertyDetails({ user }) {
  const { id } = useParams();
  const propertyId = parseInt(id);

  const [property, setProperty] = useState(null);
  const [images, setImages] = useState([]);
  const [activeImage, setActiveImage] = useState("/property_placeholder.png");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Buyer interaction state
  const [message, setMessage] = useState("");
  const [visitDate, setVisitDate] = useState("");
  const [isFavorited, setIsFavorited] = useState(false);
  const [inquiryStatus, setInquiryStatus] = useState(""); // status if inquiry sent
  const [visitScheduled, setVisitScheduled] = useState(false);

  // New features state
  const [documents, setDocuments] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [recommendations, setRecommendations] = useState({ similar_properties: [], recommended_properties: [] });

  // Document upload state
  const [uploadDocType, setUploadDocType] = useState("Sale Deed");
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const loadDetails = async () => {
    setLoading(true);
    try {
      // Get property
      const propRes = await propertyAPI.getById(propertyId);
      setProperty(propRes.data);

      // Get images
      const imgRes = await imageAPI.getByProperty(propertyId);
      if (imgRes.data && imgRes.data.length > 0) {
        const list = imgRes.data.map(img => {
          const url = img.image_url;
          return url.startsWith("uploads/") ? `http://127.0.0.1:8000/${url}` : url;
        });
        setImages(list);
        setActiveImage(list[0]);
      } else {
        setImages(["/property_placeholder.png"]);
        setActiveImage("/property_placeholder.png");
      }

      // Check if favorited and previous inquiries/visits if user is a buyer
      if (user && user.role === "buyer") {
        try {
          const favs = await favoriteAPI.getMy();
          const isFav = favs.data.some(f => f.property_id === propertyId);
          setIsFavorited(isFav);

          const inqs = await inquiryAPI.getMy();
          const existingInq = inqs.data.find(i => i.property_id === propertyId);
          if (existingInq) {
            setInquiryStatus(existingInq.status);
          }

          const visits = await visitAPI.getMy();
          const existingVisit = visits.data.some(v => v.property_id === propertyId);
          setVisitScheduled(existingVisit);
        } catch (err) {
          console.error("Failed to load buyer details:", err);
        }
      }

      // Load documents
      try {
        const docsRes = await documentAPI.getByProperty(propertyId);
        setDocuments(docsRes.data || []);
      } catch (err) {
        console.error("Failed to load documents:", err);
        setDocuments([]);
      }

      // Load timeline
      try {
        const timelineRes = await propertyAPI.getTimeline(propertyId);
        setTimeline(timelineRes.data || []);
      } catch (err) {
        console.error("Failed to load timeline:", err);
        setTimeline([]);
      }

      // Load recommendations
      try {
        const recRes = await propertyAPI.getRecommendations(propertyId);
        setRecommendations(recRes.data || { similar_properties: [], recommended_properties: [] });
      } catch (err) {
        console.error("Failed to load recommendations:", err);
        setRecommendations({ similar_properties: [], recommended_properties: [] });
      }

    } catch (err) {
      console.error(err);
      setError("Property not found or connection lost.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [propertyId, user]);

  const handleFavorite = async () => {
    if (!user) {
      alert("Please log in as a Buyer to favorite properties.");
      return;
    }
    try {
      await favoriteAPI.add(propertyId);
      setIsFavorited(true);
      alert("Added to favorites!");
    } catch (err) {
      console.error(err);
    }
  };

  const handleInquiry = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    try {
      const res = await inquiryAPI.create(propertyId, message);
      setInquiryStatus(res.data.status || "pending");
      setMessage("");
      alert("Inquiry submitted successfully!");
    } catch (err) {
      console.error(err);
      alert("Could not submit inquiry.");
    }
  };

  const handleScheduleVisit = async (e) => {
    e.preventDefault();
    if (!visitDate) return;
    try {
      await visitAPI.schedule(propertyId, new Date(visitDate).toISOString());
      setVisitScheduled(true);
      alert("Visit scheduled successfully!");
    } catch (err) {
      console.error(err);
      alert("Could not schedule visit.");
    }
  };

  const handleUploadDocument = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      alert("Please select a file to upload.");
      return;
    }
    setUploading(true);
    try {
      await documentAPI.upload(propertyId, selectedFile, uploadDocType);
      alert("Document uploaded successfully!");
      setSelectedFile(null);
      
      // Reload documents and timeline
      const docsRes = await documentAPI.getByProperty(propertyId);
      setDocuments(docsRes.data);
      const timelineRes = await propertyAPI.getTimeline(propertyId);
      setTimeline(timelineRes.data);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.detail || "Could not upload document.");
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDocument = async (docId) => {
    if (!window.confirm("Are you sure you want to delete this document?")) return;
    try {
      await documentAPI.delete(docId);
      alert("Document deleted successfully!");
      
      // Reload documents and timeline
      const docsRes = await documentAPI.getByProperty(propertyId);
      setDocuments(docsRes.data);
      const timelineRes = await propertyAPI.getTimeline(propertyId);
      setTimeline(timelineRes.data);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.detail || "Could not delete document.");
    }
  };

  const canManageDocs = user && (
    user.role === "admin" || 
    (property && property.owner_id === user.id && (user.role === "seller" || user.role === "agency"))
  );

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: "8rem" }}>
        <div style={{ border: '4px solid var(--border-color)', borderTop: '4px solid var(--primary)', borderRadius: '50%', width: '40px', height: '40px', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="container" style={{ textAlign: "center", padding: "4rem 2rem" }}>
        <p style={{ color: "var(--danger)", fontSize: "1.2rem", fontWeight: "600" }}>{error || "Property not found."}</p>
        <Link to="/" className="btn btn-primary" style={{ marginTop: "1.5rem" }}>
          Back to Listings
        </Link>
      </div>
    );
  }

  return (
    <div className="container">
      <Link to="/" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", color: "var(--text-secondary)", marginBottom: "1.5rem", fontWeight: "500" }}>
        <ArrowLeft size={16} />
        <span>Back to listings</span>
      </Link>

      <div className="details-container">
        {/* Left Side: Images, Specs & Description */}
        <div>
          <div className="details-gallery">
            <img src={activeImage} alt={property.title} className="details-main-img" />
            {images.length > 1 && (
              <div className="details-thumbnails">
                {images.map((img, i) => (
                  <img
                    key={i}
                    src={img}
                    alt={`Thumbnail ${i}`}
                    className={`details-thumb ${activeImage === img ? "active" : ""}`}
                    onClick={() => setActiveImage(img)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* New detailed specs panel */}
          <div style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-lg)", padding: "1.5rem", marginBottom: "1.5rem", boxShadow: "var(--shadow-sm)" }}>
            <h3 style={{ marginBottom: "1rem" }}>Specifications</h3>
            
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem", marginBottom: "1.25rem" }}>
              <div style={{ padding: "0.75rem", backgroundColor: "var(--bg-tertiary)", borderRadius: "var(--radius-md)", textAlign: "center" }}>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: "600" }}>Area</div>
                <div style={{ fontSize: "1.1rem", fontWeight: "700", color: "var(--text-primary)" }}>{property.area || "--"} sqft</div>
              </div>
              <div style={{ padding: "0.75rem", backgroundColor: "var(--bg-tertiary)", borderRadius: "var(--radius-md)", textAlign: "center" }}>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: "600" }}>Bedrooms</div>
                <div style={{ fontSize: "1.1rem", fontWeight: "700", color: "var(--text-primary)" }}>{property.bedrooms || "--"} BHK</div>
              </div>
              <div style={{ padding: "0.75rem", backgroundColor: "var(--bg-tertiary)", borderRadius: "var(--radius-md)", textAlign: "center" }}>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: "600" }}>Bathrooms</div>
                <div style={{ fontSize: "1.1rem", fontWeight: "700", color: "var(--text-primary)" }}>{property.bathrooms || "--"}</div>
              </div>
            </div>

            {property.location && (
              <div style={{ padding: "1rem", backgroundColor: "var(--bg-tertiary)", borderRadius: "var(--radius-md)", marginBottom: "1.25rem" }}>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: "600", marginBottom: "0.25rem" }}>Address</div>
                <div style={{ fontSize: "0.95rem", fontWeight: "500", color: "var(--text-primary)" }}>{property.location}</div>
              </div>
            )}

            {property.amenities && (
              <div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: "600", marginBottom: "0.5rem" }}>Amenities</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                  {(typeof property.amenities === "string" 
                      ? property.amenities.split(",") 
                      : Array.isArray(property.amenities) 
                        ? property.amenities 
                        : []
                  ).map((amenity, idx) => (
                    <span 
                      key={idx} 
                      className="badge-info" 
                      style={{ 
                        display: "inline-block", 
                        padding: "0.25rem 0.75rem", 
                        borderRadius: "var(--radius-full)", 
                        fontSize: "0.75rem", 
                        fontWeight: "600",
                        backgroundColor: "rgba(59, 130, 246, 0.1)",
                        color: "var(--primary)"
                      }}
                    >
                      {amenity.trim()}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-lg)", padding: "2rem", boxShadow: "var(--shadow-sm)", marginBottom: "2rem" }}>
            <h2 style={{ marginBottom: "1rem" }}>Description</h2>
            <p style={{ whiteSpace: "pre-line", color: "var(--text-secondary)", lineHeight: "1.7" }}>
              {property.description}
            </p>
          </div>
        </div>

        {/* Right Side: Price, Specifications, Actions & Document List */}
        <div>
          <div className="details-info" style={{ marginBottom: "1.5rem" }}>
            <span className="card-badge badge-success" style={{ position: "static", display: "inline-block", marginBottom: "0.75rem" }}>
              {property.property_type}
            </span>
            <h1 style={{ fontSize: "1.85rem", margin: "0.5rem 0" }}>{property.title}</h1>
            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", color: "var(--text-secondary)", marginBottom: "1.5rem" }}>
              <MapPin size={16} className="text-secondary" />
              <span>{property.locality}, {property.city}</span>
            </div>
            
            <div className="details-price">
              ₹ {property.price ? property.price.toLocaleString("en-IN") : "0"}
            </div>

            <div className="details-meta-row">
              <div className="details-meta-item">
                <span className="details-meta-label">Status:</span>
                <span className="details-meta-val" style={{ textTransform: "capitalize", color: (!property.status || property.status.toLowerCase() === "available") ? "var(--accent)" : "var(--danger)" }}>
                  {property.status || "available"}
                </span>
              </div>
              <div className="details-meta-item">
                <span className="details-meta-label">Verified:</span>
                <span className="details-meta-val" style={{ color: property.is_approved ? "var(--accent)" : "var(--warning)" }}>
                  {property.is_approved ? "Yes" : "Pending Approval"}
                </span>
              </div>
            </div>

            {/* Buyer Specific Interactions */}
            {user && user.role === "buyer" ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem", marginTop: "2rem" }}>
                <button
                  onClick={handleFavorite}
                  disabled={isFavorited}
                  className={`btn ${isFavorited ? "btn-secondary" : "btn-accent"}`}
                  style={{ width: "100%", height: "45px" }}
                >
                  <Heart size={18} fill={isFavorited ? "var(--danger)" : "none"} color={isFavorited ? "var(--danger)" : "white"} />
                  <span>{isFavorited ? "Added to Favorites" : "Add to Favorites"}</span>
                </button>

                {/* Inquiry box */}
                <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: "1.5rem" }}>
                  <h3 style={{ fontSize: "1.1rem", display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
                    <MessageSquare size={18} />
                    <span>Inquire About Property</span>
                  </h3>
                  
                  {inquiryStatus ? (
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--accent)", backgroundColor: "rgba(16, 185, 129, 0.1)", padding: "0.75rem 1rem", borderRadius: "var(--radius-md)", fontSize: "0.9rem" }}>
                      <CheckCircle size={16} />
                      <span>Inquiry Sent (Status: <strong style={{ textTransform: "capitalize" }}>{inquiryStatus}</strong>)</span>
                    </div>
                  ) : (
                    <form onSubmit={handleInquiry}>
                      <div className="form-group">
                        <textarea
                          rows="3"
                          className="form-control"
                          placeholder="Type your message to the owner..."
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          required
                        />
                      </div>
                      <button type="submit" className="btn btn-primary btn-sm" style={{ width: "100%" }}>
                        Submit Inquiry
                      </button>
                    </form>
                  )}
                </div>

                {/* Visit schedule box */}
                <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: "1.5rem" }}>
                  <h3 style={{ fontSize: "1.1rem", display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
                    <Calendar size={18} />
                    <span>Schedule Physical Visit</span>
                  </h3>

                  {visitScheduled ? (
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--accent)", backgroundColor: "rgba(16, 185, 129, 0.1)", padding: "0.75rem 1rem", borderRadius: "var(--radius-md)", fontSize: "0.9rem" }}>
                      <CheckCircle size={16} />
                      <span>Visit has been scheduled! Check your dashboard.</span>
                    </div>
                  ) : (
                    <form onSubmit={handleScheduleVisit}>
                      <div className="form-group">
                        <input
                          type="datetime-local"
                          className="form-control"
                          value={visitDate}
                          onChange={(e) => setVisitDate(e.target.value)}
                          required
                        />
                      </div>
                      <button type="submit" className="btn btn-primary btn-sm" style={{ width: "100%" }}>
                        Book Appointment
                      </button>
                    </form>
                  )}
                </div>
              </div>
            ) : user ? (
              <div 
                style={{
                  marginTop: "2rem",
                  padding: "1rem",
                  backgroundColor: "var(--bg-tertiary)",
                  borderRadius: "var(--radius-md)",
                  fontSize: "0.85rem",
                  color: "var(--text-secondary)",
                  display: "flex",
                  gap: "0.5rem",
                  alignItems: "flex-start"
                }}
              >
                <Info size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
                <span>You are currently logged in as a <strong>{user.role}</strong>. Property booking, favorites, and inquiries are only available to <strong>buyers</strong>.</span>
              </div>
            ) : (
              <div style={{ marginTop: "2rem", textAlign: "center" }}>
                <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
                  Sign in as a Buyer to schedule a visit, favorite, or inquire about this property.
                </p>
                <Link to="/login" className="btn btn-primary" style={{ width: "100%" }}>
                  Sign In to Inquire
                </Link>
              </div>
            )}
          </div>

          {/* Legal Documents Section */}
          <div style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-lg)", padding: "1.5rem", boxShadow: "var(--shadow-sm)", marginBottom: "1.5rem" }}>
            <h3 style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
              <FileText size={18} />
              <span>Legal Documents</span>
            </h3>

            {documents.length === 0 ? (
              <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>No legal documents uploaded yet.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1.5rem" }}>
                {documents.map((doc) => (
                  <div 
                    key={doc.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "0.75rem",
                      backgroundColor: "var(--bg-tertiary)",
                      borderRadius: "var(--radius-md)",
                      border: "1px solid var(--border-color)"
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", overflow: "hidden" }}>
                      <FileText size={16} className="text-secondary" style={{ flexShrink: 0 }} />
                      <div style={{ overflow: "hidden" }}>
                        <a 
                          href={`http://127.0.0.1:8000/${doc.file_url}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          style={{ fontSize: "0.9rem", fontWeight: "600", color: "var(--primary)", textDecoration: "underline", display: "block", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}
                        >
                          {doc.document_type}
                        </a>
                        <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", display: "block" }}>
                          Uploaded {new Date(doc.uploaded_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    {(user && (user.role === "admin" || doc.uploaded_by === user.id)) && (
                      <button 
                        onClick={() => handleDeleteDocument(doc.id)} 
                        style={{ background: "none", border: "none", color: "var(--danger)", cursor: "pointer", padding: "0.25rem" }}
                        title="Delete Document"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {canManageDocs && (
              <form onSubmit={handleUploadDocument} style={{ borderTop: "1px solid var(--border-color)", paddingTop: "1rem", marginTop: "1rem" }}>
                <div style={{ fontSize: "0.85rem", fontWeight: "600", marginBottom: "0.5rem" }}>Upload New Document</div>
                
                <div className="form-group" style={{ marginBottom: "0.75rem" }}>
                  <select 
                    className="form-control"
                    style={{ padding: "0.5rem" }}
                    value={uploadDocType}
                    onChange={(e) => setUploadDocType(e.target.value)}
                  >
                    <option value="Sale Deed">Sale Deed</option>
                    <option value="Registry">Registry</option>
                    <option value="Floor Plan">Floor Plan</option>
                    <option value="Property Tax Receipt">Property Tax Receipt</option>
                    <option value="Ownership Proof">Ownership Proof</option>
                    <option value="RERA Certificate">RERA Certificate</option>
                    <option value="NOC">NOC</option>
                    <option value="Building Approval">Building Approval</option>
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: "0.75rem" }}>
                  <input 
                    type="file" 
                    className="form-control"
                    style={{ padding: "0.5rem", fontSize: "0.8rem" }}
                    onChange={(e) => setSelectedFile(e.target.files[0])}
                    required
                  />
                </div>

                <button 
                  type="submit" 
                  className="btn btn-accent btn-sm" 
                  style={{ width: "100%" }}
                  disabled={uploading}
                >
                  <Upload size={14} />
                  <span>{uploading ? "Uploading..." : "Upload Document"}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Property Timeline Section */}
      <div style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-lg)", padding: "2rem", boxShadow: "var(--shadow-sm)", marginTop: "2rem", marginBottom: "2rem" }}>
        <h3 style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.5rem" }}>
          <Clock size={18} />
          <span>Property Audit Timeline & History</span>
        </h3>

        {timeline.length === 0 ? (
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>No events logged for this property.</p>
        ) : (
          <div style={{ position: "relative", paddingLeft: "1.5rem", borderLeft: "2px solid var(--border-color)", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            {timeline.map((event) => (
              <div key={event.id} style={{ position: "relative" }}>
                {/* Timeline node dot */}
                <div 
                  style={{
                    position: "absolute",
                    left: "-1.9rem",
                    top: "0.25rem",
                    width: "10px",
                    height: "10px",
                    borderRadius: "50%",
                    backgroundColor: "var(--primary)",
                    border: "2px solid var(--bg-secondary)"
                  }}
                />
                
                <div style={{ fontSize: "0.9rem", fontWeight: "600", color: "var(--text-primary)" }}>{event.action}</div>
                <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.15rem" }}>{event.details}</div>
                <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
                  By {event.user_name} • {new Date(event.timestamp).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {((recommendations?.recommended_properties?.length || 0) > 0 || (recommendations?.similar_properties?.length || 0) > 0) && (
        <div style={{ marginTop: "3rem", borderTop: "1px solid var(--border-color)", paddingTop: "2rem" }}>
          <h2 style={{ fontSize: "1.5rem", marginBottom: "1.5rem" }}>Recommended Properties</h2>
          
          <div className="grid">
            {((recommendations?.recommended_properties?.length || 0) > 0 
              ? recommendations.recommended_properties 
              : recommendations.similar_properties || []
            ).slice(0, 3).map((rec) => (
              <Link 
                to={`/properties/${rec.id}`} 
                key={rec.id} 
                className="card" 
                style={{ textDecoration: "none" }}
              >
                <div className="card-img-container">
                  <img src="/property_placeholder.png" alt={rec.title} className="card-img" />
                  <span className="card-badge badge-success" style={{ textTransform: "capitalize" }}>
                    {rec.property_type}
                  </span>
                </div>
                <div className="card-body">
                  <div className="card-price">₹ {rec.price ? rec.price.toLocaleString("en-IN") : "0"}</div>
                  <div className="card-title">{rec.title}</div>
                  <p className="card-text" style={{ fontSize: "0.85rem", overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                    {rec.description}
                  </p>
                </div>
                <div className="card-footer">
                  <div className="card-meta">
                    <MapPin size={14} />
                    <span>{rec.locality}, {rec.city}</span>
                  </div>
                  <ChevronRight size={16} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default PropertyDetails;
