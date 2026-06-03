import api from "./axiosConfig";

export const login = (username, password) =>
  api.post("/auth/login", { username, password });

export const register = (data) => api.post("/auth/register", data);

export const registerPushToken = (token) => api.post("/auth/push-token", { token });

export const forgotPassword = (data) => api.post("/auth/forgot-password", data);
