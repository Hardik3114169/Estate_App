import { useEffect, useState } from "react";
import { propertyAPI } from "../services/api";
import PropertyCard from "../components/PropertyCard";
import SearchFilter from "../components/SearchFilter";
import { Home } from "lucide-react";

function Properties() {
  const [properties, setProperties] = useState([]);
  const [filters, setFilters] = useState({});
  const [loading, setLoading] = useState(true);

  const fetchProperties = async (currentFilters) => {
    setLoading(true);
    try {
      const res = await propertyAPI.getAll(currentFilters);
      setProperties(res.data);
    } catch (err) {
      console.error("Failed to load properties:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProperties(filters);
  }, [filters]);

  return (
    <div className="container">
      {/* Hero section */}
      <div 
        style={{
          background: "linear-gradient(135deg, var(--primary) 0%, #1e293b 100%)",
          color: "white",
          padding: "3.5rem 2rem",
          borderRadius: "var(--radius-lg)",
          marginBottom: "2.5rem",
          textAlign: "center",
          boxShadow: "var(--shadow-md)"
        }}
      >
        <h1 style={{ color: "white", marginBottom: "1rem" }}>Find Your Dream Home</h1>
        <p style={{ color: "rgba(255, 255, 255, 0.8)", fontSize: "1.1rem", maxWidth: "600px", margin: "0 auto" }}>
          Discover and inspect premium, verified properties, schedule immediate visits, and submit direct inquiries.
        </p>
      </div>

      {/* Advanced Filter Component */}
      <SearchFilter onFilterChange={(newFilters) => setFilters(newFilters)} />

      {/* Main Grid Section */}
      <div style={{ marginTop: "2rem" }}>
        <h2 style={{ textAlign: "left", display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "1.4rem" }}>
          <Home size={22} className="text-secondary" />
          <span>Available Listings ({properties.length})</span>
        </h2>

        {loading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: "4rem" }}>
            <div style={{ border: '4px solid var(--border-color)', borderTop: '4px solid var(--primary)', borderRadius: '50%', width: '40px', height: '40px', animation: 'spin 1s linear infinite' }} />
          </div>
        ) : properties.length === 0 ? (
          <div 
            style={{
              padding: "4rem 2rem",
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-color)",
              borderRadius: "var(--radius-lg)",
              textAlign: "center",
              color: "var(--text-secondary)"
            }}
          >
            <p style={{ fontSize: "1.1rem", fontWeight: "500" }}>No approved properties found matching your search criteria.</p>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", marginTop: "0.5rem" }}>Try adjusting or resetting your search filters.</p>
          </div>
        ) : (
          <div className="grid">
            {properties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
              />
            ))}
          </div>
        )}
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

export default Properties;