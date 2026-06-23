import { useState, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import { authAPI, notificationAPI } from "./services/api";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Properties from "./pages/Properties";
import PropertyDetails from "./pages/PropertyDetails";
import BuyerDashboard from "./pages/BuyerDashboard";
import SellerDashboard from "./pages/SellerDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import AgencyDashboard from "./pages/AgencyDashboard";
import AgentDashboard from "./pages/AgentDashboard";
import Navbar from "./components/Navbar";

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);

  const checkAuth = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await authAPI.me();
      setUser(res.data);
      // Fetch notifications if logged in
      fetchNotificationsCount();
    } catch (err) {
      console.error("Auth check failed:", err);
      localStorage.removeItem("token");
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchNotificationsCount = async () => {
    try {
      const res = await notificationAPI.getMy();
      const unread = res.data.filter(n => n.status === "unread").length;
      setUnreadNotificationsCount(unread);
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  // Poll for notifications every 30 seconds if user is logged in
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(fetchNotificationsCount, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    setUser(null);
    setUnreadNotificationsCount(0);
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ border: '4px solid var(--border-color)', borderTop: '4px solid var(--primary)', borderRadius: '50%', width: '40px', height: '40px', animation: 'spin 1s linear infinite' }} />
        <p>Loading application...</p>
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Navbar user={user} onLogout={handleLogout} unreadCount={unreadNotificationsCount} fetchNotificationsCount={fetchNotificationsCount} />
      <main style={{ flexGrow: 1 }}>
        <Routes>
          <Route path="/" element={<Properties />} />
          <Route path="/properties/:id" element={<PropertyDetails user={user} />} />
          <Route
            path="/login"
            element={user ? <Navigate to={user.role === "admin" ? "/admin-dashboard" : user.role === "seller" ? "/seller-dashboard" : user.role === "agency" ? "/agency-dashboard" : user.role === "agent" ? "/agent-dashboard" : "/buyer-dashboard"} /> : <Login onLoginSuccess={checkAuth} />}
          />
          <Route
            path="/register"
            element={user ? <Navigate to="/" /> : <Register />}
          />
          <Route
            path="/buyer-dashboard"
            element={user && user.role === "buyer" ? <BuyerDashboard user={user} /> : <Navigate to="/login" />}
          />
          <Route
            path="/seller-dashboard"
            element={user && user.role === "seller" ? <SellerDashboard user={user} /> : <Navigate to="/login" />}
          />
          <Route
            path="/admin-dashboard"
            element={user && user.role === "admin" ? <AdminDashboard user={user} /> : <Navigate to="/login" />}
          />
          <Route
            path="/agency-dashboard"
            element={user && user.role === "agency" ? <AgencyDashboard user={user} /> : <Navigate to="/login" />}
          />
          <Route
            path="/agent-dashboard"
            element={user && user.role === "agent" ? <AgentDashboard user={user} /> : <Navigate to="/login" />}
          />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}

export default App;