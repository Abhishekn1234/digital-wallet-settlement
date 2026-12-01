import axios from "axios";
import { store } from "../../app/store";

const defaultApiUrl = import.meta.env.PROD
  ? "https://digital-wallet-settlement.vercel.app/api"
  : "http://localhost:5000/api";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || defaultApiUrl,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const session = store.getState().auth.session;
  if (session?.token) config.headers.Authorization = "Bearer " + session.token;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      window.dispatchEvent(new Event("auth:expired"));
    }
    return Promise.reject(error);
  },
);

export function getData(response) {
  return response.data.data;
}

export function getError(
  error,
  fallback = "Something went wrong. Please try again.",
) {
  return error.response?.data?.message || error.message || fallback;
}
