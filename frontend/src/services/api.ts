import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";

const fallbackApiBaseUrl = "http://localhost:3000/api";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? fallbackApiBaseUrl,
  timeout: 5_000,
  withCredentials: true,
});

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

function canRefreshSession(error: AxiosError): error is AxiosError & { config: RetriableRequestConfig } {
  const config = error.config as RetriableRequestConfig | undefined;
  const url = config?.url ?? "";

  return (
    error.response?.status === 401 &&
    Boolean(config) &&
    !config?._retry &&
    !url.includes("/auth/login") &&
    !url.includes("/auth/refresh")
  );
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (!canRefreshSession(error)) {
      return Promise.reject(error);
    }

    error.config._retry = true;
    await api.post("/auth/refresh");

    return api(error.config);
  },
);
