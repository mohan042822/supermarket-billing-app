
import { useEffect, useState } from "react";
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

export default function AdminDashboard() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [trend, setTrend] = useState<SalesTrend[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [lowStock, setLowStock] = useState<LowStock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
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

        if (results.every((r) => r.status === "rejected")) {
          setError("All dashboard API requests failed. Check Flask.");
        }
      } catch (err) {
        console.error("DASHBOARD ERROR:", err);
        setError("Unable to load dashboard data.");
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  if (loading) return <p>Loading dashboard...</p>;

  return (
    <div className="dashboard">
      <h1>Admin Dashboard</h1>

      {error && <p className="error">{error}</p>}

      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Orders</h3>
          <h2>{summary?.total_orders ?? 0}</h2>
        </div>

        <div className="stat-card">
          <h3>Total Revenue</h3>
          <h2>₹{summary?.total_revenue ?? 0}</h2>
        </div>

        <div className="stat-card">
          <h3>Average Order Value</h3>
          <h2>₹{summary?.average_order_value ?? 0}</h2>
        </div>

        <div className="stat-card">
          <h3>Low Stock Items</h3>
          <h2>{lowStock.length}</h2>
        </div>
      </div>

      <section className="dashboard-section">
        <h2>Sales Trend</h2>
        {trend.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="period" />
              <YAxis />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#10b981"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <p>No sales trend data available.</p>
        )}
      </section>

      <section className="dashboard-section">
        <h2>Top Selling Products</h2>
        {products.length > 0 ? (
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Units Sold</th>
                <th>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.product_id}>
                  <td>{product.product_name}</td>
                  <td>{product.units_sold}</td>
                  <td>₹{product.revenue}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No product data available.</p>
        )}
      </section>

      <section className="dashboard-section">
        <h2>Low Stock Products</h2>
        {lowStock.length > 0 ? (
          <ul>
            {lowStock.map((item) => (
              <li key={item.product_id}>
                {item.name} — {item.quantity} remaining
              </li>
            ))}
          </ul>
        ) : (
          <p>No low-stock products.</p>
        )}
      </section>
    </div>
  );
}
