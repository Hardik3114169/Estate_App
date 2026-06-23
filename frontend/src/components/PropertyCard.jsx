import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Heart } from "lucide-react";
import { imageAPI, favoriteAPI } from "../services/api";

function PropertyCard({ property, onFavoriteStatusChanged, isFavoritedInitial = false }) {
  const [image, setImage] = useState("/property_placeholder.png");
  const [isFav, setIsFav] = useState(isFavoritedInitial);

  useEffect(() => {
    imageAPI.getByProperty(property.id)
      .then(res => {
        if (res.data && res.data.length > 0) {
          const url = res.data[0].image_url;
          if (url.startsWith("uploads/")) {
            setImage(`http://127.0.0.1:8000/${url}`);
          } else {
            setImage(url);
          }
        }
      })
      .catch(err => console.error("Error fetching images for card:", err));
  }, [property.id]);

  const handleFavorite = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await favoriteAPI.add(property.id);
      setIsFav(true);
      if (onFavoriteStatusChanged) onFavoriteStatusChanged();
    } catch (err) {
      console.error(err);
      alert("Could not add to favorites (Make sure you are logged in as a Buyer)");
    }
  };

  return (
    <div className="card" style={{ textAlign: "left" }}>
      <div className="card-img-container">
        <img src={image} alt={property.title} className="card-img" />
        <span className="card-badge badge-success">
          {property.property_type}
        </span>
        <button 
          onClick={handleFavorite}
          disabled={isFav}
          style={{
            position: "absolute",
            bottom: "1rem",
            right: "1rem",
            background: "var(--bg-secondary)",
            border: "none",
            borderRadius: "50%",
            width: "36px",
            height: "36px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            boxShadow: "var(--shadow-md)",
            transition: "all 0.2s"
          }}
          title={isFav ? "Favorited" : "Add to Favorites"}
        >
          <Heart size={18} fill={isFav ? "var(--danger)" : "none"} color={isFav ? "var(--danger)" : "var(--text-secondary)"} />
        </button>
      </div>
      
      <div className="card-body">
        <div className="card-price">₹ {property.price.toLocaleString("en-IN")}</div>
        <h3 className="card-title" style={{ margin: "0.25rem 0 0.5rem 0" }}>{property.title}</h3>
        <p className="card-text" style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
          {property.description.length > 90 ? `${property.description.slice(0, 90)}...` : property.description}
        </p>
      </div>

      <div className="card-footer">
        <div className="card-meta">
          <MapPin size={14} />
          <span>{property.locality}, {property.city}</span>
        </div>
        <Link to={`/properties/${property.id}`} className="btn btn-primary btn-sm">
          Details
        </Link>
      </div>
    </div>
  );
}

export default PropertyCard;