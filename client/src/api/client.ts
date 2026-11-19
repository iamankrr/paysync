import axios from "axios";

export const TOKEN_KEY = "paysync_token";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Har request ke saath token apne aap jayega
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

interface ErrorBody {
  message?: string;
  errors?: { field: string; message: string }[];
}

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ErrorBody | undefined;
    if (data?.errors?.length) {
      return data.errors.map((e) => e.message).join(". ");
    }
    if (data?.message) {
      return data.message;
    }
    if (error.code === "ERR_NETWORK") {
      return "Cannot reach the server. Is the backend running?";
    }
  }
  return "Something went wrong. Please try again.";
}