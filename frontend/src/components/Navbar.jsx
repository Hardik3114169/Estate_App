import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bell, LogOut, User, Home, LayoutDashboard } from "lucide-react";
import { notificationAPI } from "../services/api";

function Navbar({ user, onLogout, unreadCount, fetchNotificationsCount }) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const location = useLocation();

  const fetchNotificationsList = async () => {
    try {
      const res = await notificationAPI.getMy();
      // Show latest first
      setNotifications(res.data.reverse());
    } catch (err) {
      console.error("Failed to load notifications list:", err);
    }
  };

  useEffect(() => {
    if (user && dropdownOpen) {
      fetchNotificationsList();
    }
  }, [user, dropdownOpen]);

  const handleMarkAsRead = async (id, e) => {
    e.stopPropagation();
    try {
      await notificationAPI.markRead(id);
      fetchNotificationsList();
      fetchNotificationsCount();
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
    }
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="navbar">
      <Link to="/" className="nav-brand">
        <Home size={22} className="text-primary" />
        <span>Estates</span>
      </Link>

      <div className="nav-links">
        <Link 
          to="/" 
          className={`nav-link ${isActive("/") ? "nav-link-active" : ""}`}
        >
          Properties
        </Link>

        {user ? (
          <>
            {user.role === "buyer" && (
              <Link 
                to="/buyer-dashboard" 
                className={`nav-link ${isActive("/buyer-dashboard") ? "nav-link-active" : ""}`}
              >
                Buyer Dashboard
              </Link>
            )}
            
            {user.role === "seller" && (
              <Link 
                to="/seller-dashboard" 
                className={`nav-link ${isActive("/seller-dashboard") ? "nav-link-active" : ""}`}
              >
                Seller Dashboard
              </Link>
            )}

            {user.role === "agency" && (
              <Link 
                to="/agency-dashboard" 
                className={`nav-link ${isActive("/agency-dashboard") ? "nav-link-active" : ""}`}
              >
                Agency Dashboard
              </Link>
            )}

            {user.role === "agent" && (
              <Link 
                to="/agent-dashboard" 
                className={`nav-link ${isActive("/agent-dashboard") ? "nav-link-active" : ""}`}
              >
                Agent Dashboard
              </Link>
            )}

            {user.role === "admin" && (
              <Link 
                to="/admin-dashboard" 
                className={`nav-link ${isActive("/admin-dashboard") ? "nav-link-active" : ""}`}
              >
                Admin Dashboard
              </Link>
            )}

            {/* Notification bell */}
            <div className="notification-bell-container">
              <button 
                onClick={() => setDropdownOpen(!dropdownOpen)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', position: 'relative', color: 'var(--text-primary)' }}
                aria-label="Toggle notifications"
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="notification-badge">{unreadCount}</span>
                )}
              </button>

              {dropdownOpen && (
                <div className="notifications-dropdown">
                  <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border-color)', fontWeight: '600', fontSize: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Notifications</span>
                    <button 
                      onClick={() => setDropdownOpen(false)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.8rem', color: 'var(--text-muted)' }}
                    >
                      Close
                    </button>
                  </div>
                  <div style={{ maxHeight: '250px', overflowY: 'auto' }}>
                    {notifications.length === 0 ? (
                      <div style={{ padding: '1.5rem', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        No notifications
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div 
                          key={n.id} 
                          className={`notification-item ${n.status === "unread" ? "unread" : ""}`}
                          onClick={(e) => n.status === "unread" && handleMarkAsRead(n.id, e)}
                        >
                          <span style={{ fontWeight: n.status === "unread" ? '500' : '400' }}>{n.message}</span>
                          {n.status === "unread" && (
                            <button 
                              onClick={(e) => handleMarkAsRead(n.id, e)}
                              style={{ border: 'none', background: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.75rem', alignSelf: 'flex-end', marginTop: '0.25rem', padding: '0' }}
                            >
                              Mark as read
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile indication and logout */}
            <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", fontSize: "0.8rem" }}>
                <span style={{ fontWeight: "600", color: "var(--text-primary)" }}>{user.name}</span>
                <span style={{ textTransform: "capitalize", color: "var(--text-muted)" }}>{user.role}</span>
              </div>
              
              <button 
                onClick={onLogout} 
                className="btn btn-secondary btn-sm"
                style={{ display: "flex", alignItems: "center", gap: "0.25rem", padding: "0.4rem 0.6rem" }}
              >
                <LogOut size={14} />
                <span>Logout</span>
              </button>
            </div>
          </>
        ) : (
          <div style={{ display: "flex", gap: "1rem" }}>
            <Link to="/login" className="btn btn-secondary btn-sm">
              Sign In
            </Link>
            <Link to="/register" className="btn btn-primary btn-sm">
              Register
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}

export default Navbar;