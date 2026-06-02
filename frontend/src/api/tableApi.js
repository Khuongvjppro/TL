import api from "./axiosConfig";

export const getAllTables = () => api.get("/tables");

export const updateTableStatus = (id, status) =>
  api.patch(`/tables/${id}/status`, { status });
