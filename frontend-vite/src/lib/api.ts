
import axios from "axios";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL || "http://127.0.0.1:5000",
  headers: {
    "Content-Type": "application/json",
  },
});

// Dashboard and analytics APIs
export const dashboardAPI = {
  getSummary: () =>
    api.get("/api/analytics/summary"),

  getSalesTrend: (period = "daily", days = 30) =>
    api.get("/api/analytics/sales-trend", {
      params: { period, days },
    }),

  getTopProducts: (limit = 5) =>
    api.get("/api/analytics/top-products", {
      params: { limit },
    }),

  getLowStock: (threshold = 10) =>
    api.get("/api/inventory/low-stock", {
      params: { threshold },
    }),

  // Existing real-store forecast
  getForecast: (historyDays = 7, forecastDays = 7) =>
    api.get("/api/analytics/forecast", {
      params: {
        history_days: historyDays,
        forecast_days: forecastDays,
      },
    }),

  // Random Forest synthetic demo forecast
  getMLForecast: (forecastDays = 7) =>
    api.get("/api/analytics/forecast/ml-demo", {
      params: {
        forecast_days: forecastDays,
      },
    }),
};

export default api;
