import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const BASE_URL = "https://alodially-caryatidal-keiko.ngrok-free.dev/api";

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: { 
    "Content-Type": "application/json",
    "ngrok-skip-browser-warning": "true"
  },
});

// Tự động đính kèm token vào mỗi request
axiosInstance.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Xử lý lỗi chung
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message || "Lỗi kết nối máy chủ";
    return Promise.reject(new Error(message));
  },
);

export default axiosInstance;
