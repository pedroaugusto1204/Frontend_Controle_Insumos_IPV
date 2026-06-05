import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

// Custom configurations for automatic retries
const MAX_RETRIES = 2;

// Extending config to keep track of retries
interface CustomRequestConfig extends InternalAxiosRequestConfig {
  _retryCount?: number;
}

const api = axios.create({
  baseURL: "http://127.0.0.1:3001/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000, // 15s timeout
});

// Request Interceptor: Inject JWT Token
api.interceptors.request.use(
  (config: CustomRequestConfig) => {
    const token = localStorage.getItem("token");
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Handles automatic token refresh, API error translations, and network retries
api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as CustomRequestConfig;
    
    // 1. Network Failure/Timeout Retry Logic
    if (!error.response && originalRequest) {
      originalRequest._retryCount = originalRequest._retryCount || 0;
      
      if (originalRequest._retryCount < MAX_RETRIES) {
        originalRequest._retryCount += 1;
        console.warn(`Erro de rede. Tentando requisição novamente... (${originalRequest._retryCount}/${MAX_RETRIES})`);
        
        // Delay before retry
        await new Promise((resolve) => setTimeout(resolve, 1000 * originalRequest._retryCount!));
        return api(originalRequest);
      }
    }

    // 2. JWT Expired/Unauthorized
    if (error.response?.status === 401) {
      // Simulate refreshing token or direct redirect/clean state
      const token = localStorage.getItem("token");
      if (token) {
        console.log("Sessão expirada. Efetuando logout e limpando credenciais...");
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        
        // Dispatches event to trigger state shifts in context
        window.dispatchEvent(new Event("auth-expired"));
      }
    }

    // Format error message to be handled consistently by ui layers
    let errorMessage = "Ocorreu um erro inesperado de comunicação.";
    if (error.response?.data && typeof error.response.data === "object") {
      const data = error.response.data as { error?: string; message?: string };
      errorMessage = data.error || data.message || errorMessage;
    } else if (error.message) {
      errorMessage = error.message;
    }

    return Promise.reject({
      originalError: error,
      message: errorMessage,
      status: error.response?.status
    });
  }
);

export default api;
