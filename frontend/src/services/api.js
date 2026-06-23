import axios from "axios";

const api = axios.create({
  baseURL: typeof window !== "undefined" && window.location.hostname === "localhost" && window.location.port === "5173"
    ? "http://127.0.0.1:8000"
    : ""
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  login: async (email, password) => {
    const formData = new FormData();
    formData.append("username", email);
    formData.append("password", password);
    return api.post("/auth/login", formData);
  },
  register: (data) => api.post("/auth/register", data),
  me: () => api.get("/auth/me"),
  getUsers: () => api.get("/auth/users"),
};


export const imageAPI = {
  upload: (propertyId, file) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post(`/images/${propertyId}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  getByProperty: (propertyId) => api.get(`/images/${propertyId}`),
  delete: (imageId) => api.delete(`/images/${imageId}`),
};

export const inquiryAPI = {
  getAll: () => api.get("/inquiries/"),
  create: (propertyId, message) => api.post("/inquiries/", { property_id: propertyId, message }),
  getMy: () => api.get("/inquiries/my"),
  updateStatus: (inquiryId, status) => api.put(`/inquiries/${inquiryId}?status=${status}`),
};

export const visitAPI = {
  schedule: (propertyId, visitDate) => api.post("/visits/", { property_id: propertyId, visit_date: visitDate }),
  getMy: () => api.get("/visits/my"),
};

export const favoriteAPI = {
  add: (propertyId) => api.post(`/favorites/${propertyId}`),
  getMy: () => api.get("/favorites/"),
};

export const notificationAPI = {
  getMy: () => api.get("/notifications/"),
  markRead: (id) => api.put(`/notifications/${id}`),
};

export const dashboardAPI = {
  getSeller: () => api.get("/dashboard/seller"),
  getAdmin: () => api.get("/dashboard/admin"),
};

export const agencyAPI = {
  getAgents: () => api.get("/agency/agents"),
  createAgent: (data) => api.post("/agency/agents", data),
  updateAgent: (id, data) => api.put(`/agency/agents/${id}`, data),
  deactivateAgent: (id) => api.delete(`/agency/agents/${id}`),
  getProperties: () => api.get("/agency/properties"),
  assignProperty: (propertyId, agentId) => api.post("/agency/properties/assign", { property_id: propertyId, agent_id: agentId }),
  getDashboard: () => api.get("/agency/dashboard"),
  getTopAgents: () => api.get("/agency/top-agents"),
  getLeads: () => api.get("/agency/leads"),
  getAuditLogs: () => api.get("/agency/audit-logs"),
  getDeals: () => api.get("/agency/deals"),
  updateDeal: (id, data) => api.put(`/agency/deals/${id}`, data),
  updateDealStatus: (id, status) => api.put(`/agency/deals/${id}/status`, { status }),
};

export const agentAPI = {
  getProperties: () => api.get("/agent/properties"),
  getLeads: () => api.get("/agent/leads"),
  updateLeadStatus: (id, status) => api.put(`/agent/leads/${id}/status`, { status }),
  getVisits: () => api.get("/agent/visits"),
  scheduleVisit: (data) => api.post("/agent/visits", data),
  updateVisitStatus: (id, status) => api.put(`/agent/visits/${id}/status`, { status }),
  getDeals: () => api.get("/agent/deals"),
  createDeal: (data) => api.post("/agent/deals", data),
  updateDealStatus: (id, status) => api.put(`/agent/deals/${id}/status`, { status }),
  getDashboard: () => api.get("/agent/dashboard"),
  updateStatus: (status) => api.put("/agents/status", { status }),
};

export const propertyAPI = {
  getAll: (params) => api.get("/properties/", { params }),
  getById: (id) => api.get(`/properties/${id}`),
  create: (data) => api.post("/properties/", data),
  update: (id, data) => api.put(`/properties/${id}`, data),
  delete: (id) => api.delete(`/properties/${id}`),
  getMy: () => api.get("/properties/my/properties"),
  getPending: () => api.get("/properties/pending"),
  approve: (id) => api.put(`/properties/approve/${id}`),
  reject: (id) => api.put(`/properties/reject/${id}`),
  compare: (ids) => api.get(`/properties/compare?${ids.map(id => `id=${id}`).join("&")}`),
  getRecommendations: (propertyId) => api.get("/properties/recommendations", { params: { property_id: propertyId } }),
  getTimeline: (propertyId) => api.get(`/properties/${propertyId}/timeline`),
};

export const adminAPI = {
  getSalesDashboard: () => api.get("/admin/sales-dashboard"),
  getDetailUsers: () => api.get("/admin/details/users"),
  getDetailProperties: () => api.get("/admin/details/properties"),
  getDetailInquiries: () => api.get("/admin/details/inquiries"),
  getDetailVisits: () => api.get("/admin/details/visits"),
  getDetailAgencies: () => api.get("/admin/details/agencies"),
  getDetailAgents: () => api.get("/admin/details/agents"),
};

export const salesAPI = {
  getHistory: () => api.get("/admin/sales/history"),
};

export const analyticsAPI = {
  getOverview: () => api.get("/analytics/overview"),
  getProperties: () => api.get("/analytics/properties"),
  getUsers: () => api.get("/analytics/users"),
  getSellerPerformance: () => api.get("/analytics/seller-performance"),
  getTrendingLocalities: (city) => api.get("/analytics/trending-localities", { params: { city } }),
  getMonthlyRevenue: () => api.get("/analytics/revenue/monthly"),
  getQuarterlyRevenue: () => api.get("/analytics/revenue/quarterly"),
  getYearlyRevenue: () => api.get("/analytics/revenue/yearly"),
  getTopAgentsRankings: () => api.get("/analytics/top-agents"),
  getTopAgenciesRankings: () => api.get("/analytics/top-agencies"),
  getGlobalAuditLogs: () => api.get("/analytics/audit-logs"),
};

export const documentAPI = {
  upload: (propertyId, file, documentType) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("document_type", documentType);
    return api.post(`/properties/${propertyId}/documents`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  getByProperty: (propertyId) => api.get(`/properties/${propertyId}/documents`),
  delete: (id) => api.delete(`/documents/${id}`),
};

export const leadAPI = {
  assign: (leadId, agentId) => api.post("/leads/assign", { lead_id: leadId, agent_id: agentId }),
};

export const attendanceAPI = {
  checkin: (latitude, longitude) => api.post("/attendance/checkin", { latitude, longitude }),
  checkout: (latitude, longitude) => api.post("/attendance/checkout", { latitude, longitude }),
  getHistory: (agentId) => api.get("/attendance/history", { params: { agent_id: agentId } }),
};

export const targetAPI = {
  create: (data) => api.post("/targets", data),
  getProgress: (agentId) => api.get("/targets", { params: { agent_id: agentId } }),
};

export const paymentAPI = {
  create: (data) => api.post("/payments", data),
  createSchedule: (data) => api.post("/payments/schedule", data),
  getSummary: (propertyId, buyerId) => api.get("/payments/summary", { params: { property_id: propertyId, buyer_id: buyerId } }),
  getReminders: () => api.get("/payments/reminders"),
};

export const loanAPI = {
  apply: (data) => api.post("/loans", data),
  updateStatus: (id, status) => api.put(`/loans/${id}/status`, { status }),
  getAll: () => api.get("/loans"),
};

export const noteAPI = {
  create: (leadId, content) => api.post("/notes", { lead_id: leadId, content }),
  getByLead: (leadId) => api.get("/notes", { params: { lead_id: leadId } }),
};

export const taskAPI = {
  create: (data) => api.post("/tasks", data),
  updateStatus: (id, status) => api.put(`/tasks/${id}`, { status }),
  getAll: () => api.get("/tasks"),
};

export default api;