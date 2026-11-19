import api from "./axiosInstance.js";

export const getNotifications = (page = 1, limit = 20) =>
  api.get(`/notifications?page=${page}&limit=${limit}`).then((r) => r.data);

export const getUnreadCount = () =>
  api.get("/notifications/unread").then((r) => r.data);

export const markAsRead = (id) =>
  api.put(`/notifications/${id}/read`).then((r) => r.data);

export const markAllAsRead = () =>
  api.put("/notifications/read-all").then((r) => r.data);
