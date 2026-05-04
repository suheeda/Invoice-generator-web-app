import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  timeout: 15000,
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    // Log clearly for debugging
    console.error(
      "API Error →",
      err.config?.method?.toUpperCase(),
      err.config?.url,
      "→",
      err.response?.status,
      err.response?.data?.message || err.message
    );
    return Promise.reject(err);
  }
);

export default api;