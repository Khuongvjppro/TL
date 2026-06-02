import api from "./axiosConfig";

export const getAllOrders = () => api.get("/orders");
export const getMyOrders = () => api.get("/orders/my");
export const getOrderById = (id) => api.get(`/orders/${id}`);
export const createOrder = (data) => api.post("/orders", data);
export const updateStatus = (id, value) =>
  api.patch(`/orders/${id}/status?value=${value}`);

export const addOrderItem = (orderId, data) =>
  api.post(`/orders/${orderId}/items`, data);

export const updateOrderItem = (orderId, itemId, data) =>
  api.patch(`/orders/${orderId}/items/${itemId}`, data);

export const cancelOrderItem = (orderId, itemId, data) =>
  api.patch(`/orders/${orderId}/items/${itemId}/cancel`, data || {});
