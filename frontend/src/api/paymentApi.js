import api from "./axiosConfig";

export const createPayment = (data) => api.post("/payments", data);
export const getPaymentByOrder = (orderId) =>
  api.get(`/payments/order/${orderId}`);
export const getAllPayments = () => api.get("/payments");

export const createVnpayPayment = (orderId) =>
  api.post("/payments/vnpay/create", { orderId });
