import { useState } from "react";
import { Search, SlidersHorizontal, RefreshCw } from "lucide-react";

function SearchFilter({ onFilterChange }) {
  const [city, setCity] = useState("");
  const [locality, setLocality] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState("");

  const handleApply = (e) => {
    e.preventDefault();
    onFilterChange({
      city: city || undefined,
      locality: locality || undefined,
      property_type: propertyType || undefined,
      min_price: minPrice ? parseFloat(minPrice) : undefined,
      max_price: maxPrice ? parseFloat(maxPrice) : undefined,
      sort_by: sortBy || undefined,
    });
  };

  const handleReset = () => {
    setCity("");
    setLocality("");
    setPropertyType("");
    setMinPrice("");
    setMaxPrice("");
    setSortBy("");
    onFilterChange({});
  };

  return (
    <form className="search-filter-section" onSubmit={handleApply}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
        <SlidersHorizontal size={18} className="text-secondary" />
        <h3 style={{ fontSize: "1.1rem", fontWeight: "600" }}>Search and Filters</h3>
      </div>
      
      <div className="search-filter-grid">
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">City</label>
          <input
            type="text"
            className="form-control"
            placeholder="e.g. Mumbai"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Locality</label>
          <input
            type="text"
            className="form-control"
            placeholder="e.g. Bandra"
            value={locality}
            onChange={(e) => setLocality(e.target.value)}
          />
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Property Type</label>
          <select
            className="form-control"
            value={propertyType}
            onChange={(e) => setPropertyType(e.target.value)}
          >
            <option value="">Any Type</option>
            <option value="apartment">Apartment</option>
            <option value="house">House</option>
            <option value="villa">Villa</option>
            <option value="condo">Condo</option>
            <option value="office">Office</option>
          </select>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Min Price (₹)</label>
          <input
            type="number"
            className="form-control"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
          />
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Max Price (₹)</label>
          <input
            type="number"
            className="form-control"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
          />
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Sort By</label>
          <select
            className="form-control"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="">Default</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: "1rem", marginTop: "1.5rem" }}>
        <button
          type="button"
          onClick={handleReset}
          className="btn btn-secondary"
          style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}
        >
          <RefreshCw size={15} />
          <span>Reset</span>
        </button>
        <button
          type="submit"
          className="btn btn-primary"
          style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}
        >
          <Search size={15} />
          <span>Apply Filters</span>
        </button>
      </div>
    </form>
  );
}

export default SearchFilter;