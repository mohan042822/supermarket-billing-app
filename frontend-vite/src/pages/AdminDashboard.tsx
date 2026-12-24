
import { useCallback, useEffect, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { dashboardAPI } from "../lib/api";

interface Summary {
  total_orders: number;
  total_revenue: number;
  average_order_value: number;
}

interface SalesTrend {
  period: string;
  orders: number;
  revenue: number;
}

interface Product {
  product_id: number;
  product_name: string;
  revenue: number;
  units_sold: number;
}

interface LowStock {
  product_id: number;
  name: string;
  quantity: number;
}

const currency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

export default function AdminDashboard() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [trend, setTrend] = useState<SalesTrend[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [lowStock, setLowStock] = useState<LowStock[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const results = await Promise.allSettled([
        dashboardAPI.getSummary(),
        dashboardAPI.getSalesTrend(),
        dashboardAPI.getTopProducts(),
        dashboardAPI.getLowStock(),
      ]);

      const names = [
        "Summary",
        "Sales Trend",
        "Top Products",
        "Low Stock",
      ];

      results.forEach((result, index) => {
        if (result.status === "rejected") {
          console.error(
            `${names[index]} API ERROR:`,
            result.reason?.response?.status,
            result.reason?.response?.data,
            result.reason?.message
          );
        }
      });

      const [summaryRes, trendRes, productsRes, stockRes] = results;

      if (summaryRes.status === "fulfilled") {
        setSummary(summaryRes.value.data);
      }

      if (trendRes.status === "fulfilled") {
        const data = trendRes.value.data;
        setTrend(
          Array.isArray(data) ? data : data?.items ?? data?.data ?? []
        );
      }

      if (productsRes.status === "fulfilled") {
        const data = productsRes.value.data;
        setProducts(
          Array.isArray(data) ? data : data?.products ?? []
        );
      }

      if (stockRes.status === "fulfilled") {
        const data = stockRes.value.data;
        setLowStock(
          Array.isArray(data) ? data : data?.items ?? []
        );
      }

      if (results.every(result => result.status === "rejected")) {
        setError("Dashboard data could not be loaded. Please check the backend.");
      } else if (results.some(result => result.status === "rejected")) {
        setError("Some dashboard information could not be refreshed.");
      }
    } catch (err) {
      console.error("DASHBOARD ERROR:", err);
      setError("Unable to load dashboard data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <main className="dashboard-page">
        <div className="dashboard-loading">
          <div className="loading-spinner" />
          <p>Loading your dashboard...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <span className="page-eyebrow">OVERVIEW</span>
          <h1>Admin Dashboard</h1>
          <p>Monitor your supermarket performance and daily operations.</p>
        </div>

        <button
          className="dashboard-refresh"
          onClick={() => void loadDashboard(true)}
          disabled={refreshing}
        >
          <span>{refreshing ? "↻" : "⟳"}</span>
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </header>

      {error && (
        <div className="dashboard-alert" role="alert">
          {error}
        </div>
      )}

      <section className="dashboard-stats">
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-top">
            <span className="dashboard-stat-icon orders-icon">▤</span>
            <span className="dashboard-stat-label">ORDERS</span>
          </div>
          <h2>{summary?.total_orders ?? 0}</h2>
          <p>Total Orders</p>
        </article>

        <article className="dashboard-stat-card">
          <div className="dashboard-stat-top">
            <span className="dashboard-stat-icon revenue-icon">₹</span>
            <span className="dashboard-stat-label">REVENUE</span>
          </div>
          <h2>{currency(summary?.total_revenue ?? 0)}</h2>
          <p>Total Revenue</p>
        </article>

        <article className="dashboard-stat-card">
          <div className="dashboard-stat-top">
            <span className="dashboard-stat-icon average-icon">↗</span>
            <span className="dashboard-stat-label">AVERAGE</span>
          </div>
          <h2>{currency(summary?.average_order_value ?? 0)}</h2>
          <p>Average Order Value</p>
        </article>

        <article className="dashboard-stat-card">
          <div className="dashboard-stat-top">
            <span className="dashboard-stat-icon stock-icon">!</span>
            <span className="dashboard-stat-label">INVENTORY</span>
          </div>
          <h2>{lowStock.length}</h2>
          <p>Low Stock Items</p>
        </article>
      </section>

      <section className="dashboard-panel sales-panel">
        <div className="dashboard-panel-header">
          <div>
            <h2>Sales Performance</h2>
            <p>Revenue trend over the selected reporting period.</p>
          </div>
          <span className="panel-indicator">Revenue</span>
        </div>

        {trend.length > 0 ? (
          <div className="dashboard-chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={trend}
                margin={{ top: 15, right: 15, left: 5, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="4 4"
                  vertical={false}
                  stroke="#e9eef3"
                />
                <XAxis
                  dataKey="period"
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickMargin={12}
                />
                <YAxis
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickMargin={10}
                />
                <Tooltip
                  formatter={(value) => currency(Number(value))}
                  contentStyle={{
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 5px 20px rgba(15,23,42,0.08)",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#059669"
                  strokeWidth={3}
                  dot={{ r: 4, fill: "#059669", strokeWidth: 2 }}
                  activeDot={{ r: 7 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="dashboard-empty">
            No sales trend data available yet.
          </div>
        )}
      </section>

      <div className="dashboard-bottom-grid">
        <section className="dashboard-panel">
          <div className="dashboard-panel-header">
            <div>
              <h2>Top Selling Products</h2>
              <p>Products ranked by sales performance.</p>
            </div>
          </div>

          {products.length > 0 ? (
            <div className="dashboard-table-wrapper">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>PRODUCT</th>
                    <th>UNITS SOLD</th>
                    <th>REVENUE</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map(product => (
                    <tr key={product.product_id}>
                      <td className="dashboard-product-name">
                        {product.product_name}
                      </td>
                      <td>{product.units_sold}</td>
                      <td className="dashboard-revenue">
                        {currency(product.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="dashboard-empty">
              No product sales data available.
            </div>
          )}
        </section>

        <section className="dashboard-panel">
          <div className="dashboard-panel-header">
            <div>
              <h2>Low Stock Alerts</h2>
              <p>Products that need inventory attention.</p>
            </div>
            <span className="stock-count">{lowStock.length}</span>
          </div>

          {lowStock.length > 0 ? (
            <div className="low-stock-list">
              {lowStock.map(item => (
                <div className="low-stock-item" key={item.product_id}>
                  <div className="low-stock-product">
                    <span className="low-stock-symbol">!</span>
                    <div>
                      <strong>{item.name}</strong>
                      <small>Product #{item.product_id}</small>
                    </div>
                  </div>
                  <span className="stock-quantity">
                    {item.quantity} left
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="dashboard-empty">
              <span className="stock-clear-icon">✓</span>
              <p>All products have sufficient stock.</p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
