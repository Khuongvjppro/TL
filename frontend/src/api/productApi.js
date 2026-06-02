import api from "./axiosConfig";

export const getAllProducts = () => api.get("/products");
export const getAvailableProducts = () => api.get("/products/available");
export const getProductsByCategory = (id) =>
  api.get(`/products/category/${id}`);
export const createProduct = (data) => api.post("/products", data);
export const updateProduct = (id, data) => api.put(`/products/${id}`, data);
export const deleteProduct = (id) => api.delete(`/products/${id}`);
