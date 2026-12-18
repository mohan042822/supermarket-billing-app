
import { useEffect, useState } from "react";
import api from "../lib/api";

interface Summary {
  total_orders: number;
  total_revenue: number;
  average_order_value: number;
}

interface Trend {
  period: string;
  orders: number;
  revenue: number;
}

interface TopProduct {
  product_id: number;
  product_name: string;
  units_sold: number;
  revenue: number;
}

interface Category {
  category: string;
  units_sold: number;
  revenue: number;
}

interface DailyForecast {
  date: string;
  predicted_units: number;
}

interface Forecast {
  product_id: number;
  product_name: string;
  current_stock: number;
  historical_units: number;
  average_daily_demand: number;
  forecast_units: number;
  forecast_days: number;
  method: string;
  confidence: string;
  daily_forecast: DailyForecast[];
}

interface MLProductForecast {
  product_id: number;
  product_name: string;
  forecast_units: number;
  daily_forecast: DailyForecast[];
}

interface MLForecastResponse {
  dataset_type: string;
  model: string;
  model_version: number;
  model_status: string;
  evaluation: {
    mae: number;
    rmse: number;
    split?: string;
    training_rows?: number;
    testing_rows?: number;
  };
  forecasts: MLProductForecast[];
}

interface SegmentedCustomer {
  customer_id: number;
  customer_name: string;
  recency: number;
  frequency: number;
  monetary: number;
  cluster: number;
  segment: string;
}

interface SegmentationResponse {
  status: string;
  message?: string;
  eligible_customers: number;
  required_customers?: number;
  number_of_clusters?: number;
  customers?: SegmentedCustomer[];
  segment_summary?: Record<
    string,
    {
      customer_count: number;
      total_revenue: number;
    }
  >;
}

export default function Analytics() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [trend, setTrend] = useState<Trend[]>([]);
  const [products, setProducts] = useState<TopProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [forecasts, setForecasts] = useState<Forecast[]>([]);

  const [mlForecast, setMLForecast] =
    useState<MLForecastResponse | null>(null);

  const [segmentation, setSegmentation] =
    useState<SegmentationResponse | null>(null);

  const [period, setPeriod] = useState("daily");
  const [days, setDays] = useState(30);
  const [forecastDays, setForecastDays] = useState(7);

  const [loading, setLoading] = useState(true);
  const [mlLoading, setMLLoading] = useState(true);
  const [segmentLoading, setSegmentLoading] = useState(true);

  const [error, setError] = useState("");
  const [mlForecastError, setMLForecastError] = useState("");
  const [segmentError, setSegmentError] = useState("");

  const loadSegmentation = async () => {
    setSegmentLoading(true);
    setSegmentError("");

    try {
      const response = await api.get(
        "/api/analytics/customer-segmentation"
      );

      setSegmentation(response.data);
    } catch (err) {
      console.error("Segmentation error:", err);
      setSegmentError(
        "Unable to load customer segmentation."
      );
      setSegmentation(null);
    } finally {
      setSegmentLoading(false);
    }
  };

  const loadAnalytics = async () => {
    setLoading(true);
    setError("");

    try {
      const [s, t, p, c, f] = await Promise.all([
        api.get("/api/analytics/summary"),

        api.get("/api/analytics/sales-trend", {
          params: { period, days },
        }),

        api.get("/api/analytics/top-products", {
          params: { limit: 10 },
        }),

        api.get("/api/analytics/category-sales"),

        api.get("/api/analytics/forecast", {
          params: {
            history_days: 7,
            forecast_days: forecastDays,
          },
        }),
      ]);

      setSummary(s.data);
      setTrend(t.data);
      setProducts(p.data);
      setCategories(c.data);
      setForecasts(f.data);
    } catch (err) {
      console.error("Analytics error:", err);
      setError(
        "Unable to load analytics. Check the backend server and API."
      );
    } finally {
      setLoading(false);
    }

    // Random Forest demo forecast
    setMLLoading(true);
    setMLForecastError("");

    try {
      const ml = await api.get(
        "/api/analytics/forecast/ml-demo",
        {
          params: { forecast_days: forecastDays },
        }
      );

      setMLForecast(ml.data);
    } catch (err) {
      console.error("ML forecast error:", err);
      setMLForecastError(
        "Unable to load Random Forest demo forecast."
      );
      setMLForecast(null);
    } finally {
      setMLLoading(false);
    }

    // Customer segmentation
    await loadSegmentation();
  };

  useEffect(() => {
    loadAnalytics();
  }, [period, days, forecastDays]);

  const money = (value: number) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const maxRevenue = Math.max(
    ...trend.map((item) => item.revenue),
    1
  );

  const maxProductRevenue = Math.max(
    ...products.map((item) => item.revenue),
    1
  );

  const maxCategoryRevenue = Math.max(
    ...categories.map((item) => item.revenue),
    1
  );

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-500">
        Loading analytics...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">

      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Analytics Dashboard
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Monitor sales, products and business performance.
          </p>
        </div>

        <button
          onClick={loadAnalytics}
          className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-5 rounded-lg bg-red-100 p-4 text-red-700">
          {error}
        </div>
      )}

      {/* Summary cards */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <SummaryCard
          title="Total Revenue"
          value={money(summary?.total_revenue || 0)}
          color="text-green-600"
        />

        <SummaryCard
          title="Total Orders"
          value={String(summary?.total_orders || 0)}
          color="text-blue-600"
        />

        <SummaryCard
          title="Average Order Value"
          value={money(summary?.average_order_value || 0)}
          color="text-purple-600"
        />
      </div>

      {/* Sales trend */}
      <section className="mb-8 rounded-xl bg-white p-5 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Sales Trend
            </h2>
            <p className="text-sm text-gray-500">
              Revenue over time
            </p>
          </div>

          <div className="flex gap-2">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="rounded-lg border p-2 text-sm"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>

            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="rounded-lg border p-2 text-sm"
            >
              <option value={7}>7 days</option>
              <option value={30}>30 days</option>
              <option value={90}>90 days</option>
              <option value={180}>180 days</option>
              <option value={365}>365 days</option>
            </select>
          </div>
        </div>

        {trend.length === 0 ? (
          <p className="py-12 text-center text-gray-400">
            No sales data available for this period.
          </p>
        ) : (
          <div className="flex h-64 items-end gap-2 overflow-x-auto border-b border-gray-200 pb-2">
            {trend.map((item) => (
              <div
                key={item.period}
                className="flex h-full min-w-12 flex-1 flex-col items-center justify-end gap-2"
                title={`${new Date(item.period).toLocaleDateString()} | ${money(item.revenue)} | ${item.orders} orders`}
              >
                <span className="text-xs text-gray-500">
                  {money(item.revenue)}
                </span>

                <div
                  className="w-full max-w-12 rounded-t-md bg-blue-500 hover:bg-blue-700"
                  style={{
                    height: `${Math.max(
                      (item.revenue / maxRevenue) * 75,
                      2
                    )}%`,
                  }}
                />

                <span className="text-xs text-gray-500">
                  {new Date(item.period).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                  })}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Existing real-data forecast */}
      <section className="mb-8 rounded-xl bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Product Demand Forecast
            </h2>
            <p className="text-sm text-gray-500">
              Estimates based on actual store sales history.
            </p>
          </div>

          <select
            value={forecastDays}
            onChange={(e) => setForecastDays(Number(e.target.value))}
            className="rounded-lg border p-2 text-sm"
          >
            <option value={7}>Next 7 days</option>
            <option value={14}>Next 14 days</option>
            <option value={30}>Next 30 days</option>
          </select>
        </div>

        <div className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Preliminary estimates only. The current dataset is limited.
          This section uses a simple moving-average baseline, not ML.
        </div>

        {forecasts.length === 0 ? (
          <p className="py-8 text-center text-gray-400">
            No products available for forecasting.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead>
                <tr className="border-b text-gray-500">
                  <th className="p-3">Product</th>
                  <th className="p-3">Current Stock</th>
                  <th className="p-3">Units Sold</th>
                  <th className="p-3">Daily Average</th>
                  <th className="p-3">Estimated Demand</th>
                  <th className="p-3">Confidence</th>
                </tr>
              </thead>

              <tbody>
                {forecasts.map((item) => (
                  <tr
                    key={item.product_id}
                    className="border-b last:border-0"
                  >
                    <td className="p-3 font-medium text-gray-800">
                      {item.product_name}
                    </td>

                    <td className="p-3">{item.current_stock}</td>
                    <td className="p-3">{item.historical_units}</td>

                    <td className="p-3">
                      {item.average_daily_demand.toFixed(2)}
                    </td>

                    <td className="p-3 font-semibold text-blue-600">
                      {item.forecast_units.toFixed(2)} units
                    </td>

                    <td className="p-3">
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-800">
                        {item.confidence}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="mt-4 text-xs text-gray-400">
          Method: 7-day moving average. Missing sales dates are
          treated as zero. Not a stock-replenishment order.
        </p>
      </section>

      {/* Random Forest ML demo forecast */}
      <section className="mb-8 rounded-xl border border-purple-200 bg-white p-5 shadow-sm">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-gray-800">
            Random Forest Demand Forecast — ML Demo
          </h2>

          <p className="text-sm text-gray-500">
            Product-wise predictions generated by a trained
            Random Forest regression model.
          </p>
        </div>

        <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Important: Synthetic demo data.</strong>
          <p className="mt-1">
            This model uses generated sample sales data. Its
            predictions and evaluation metrics do not represent
            actual supermarket performance or real-world accuracy.
          </p>
        </div>

        {mlLoading ? (
          <p className="py-8 text-center text-gray-500">
            Loading ML forecast...
          </p>
        ) : mlForecastError ? (
          <div className="rounded-lg bg-red-50 p-4 text-red-700">
            {mlForecastError}
          </div>
        ) : mlForecast ? (
          <>
            <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <MetricCard
                title="Model"
                value={mlForecast.model}
              />

              <MetricCard
                title="Model Version"
                value={String(mlForecast.model_version)}
              />

              <MetricCard
                title="MAE"
                value={Number(
                  mlForecast.evaluation.mae
                ).toFixed(3)}
              />

              <MetricCard
                title="RMSE"
                value={Number(
                  mlForecast.evaluation.rmse
                ).toFixed(3)}
              />
            </div>

            <div className="mb-5 rounded-lg bg-green-50 p-3 text-sm text-green-800">
              <strong>Model status:</strong>{" "}
              {mlForecast.model_status}
            </div>

            <p className="mb-4 text-xs text-gray-500">
              Evaluation: {mlForecast.evaluation.split || "Not specified"}.
              MAE and RMSE are measured on the synthetic test data.
              Lower values indicate smaller prediction errors.
            </p>

            <h3 className="mb-3 font-semibold text-gray-800">
              Product-wise Forecast
            </h3>

            <div className="mb-6 overflow-x-auto">
              <table className="w-full min-w-[450px] text-left text-sm">
                <thead>
                  <tr className="border-b text-gray-500">
                    <th className="p-3">Product</th>
                    <th className="p-3">Forecast Period</th>
                    <th className="p-3">Predicted Units</th>
                  </tr>
                </thead>

                <tbody>
                  {mlForecast.forecasts.map((item) => (
                    <tr
                      key={item.product_id}
                      className="border-b last:border-0"
                    >
                      <td className="p-3 font-medium text-gray-800">
                        {item.product_name}
                      </td>

                      <td className="p-3">
                        {forecastDays} days
                      </td>

                      <td className="p-3 font-semibold text-purple-700">
                        {Number(item.forecast_units).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className="mb-3 font-semibold text-gray-800">
              Daily Predictions
            </h3>

            <div className="space-y-5">
              {mlForecast.forecasts.map((product) => (
                <div
                  key={product.product_id}
                  className="rounded-lg border p-4"
                >
                  <h4 className="mb-3 font-medium text-gray-800">
                    {product.product_name}
                  </h4>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[300px] text-left text-sm">
                      <thead>
                        <tr className="border-b text-gray-500">
                          <th className="p-2">Date</th>
                          <th className="p-2">Predicted Units</th>
                        </tr>
                      </thead>

                      <tbody>
                        {product.daily_forecast.map((day) => (
                          <tr
                            key={day.date}
                            className="border-b last:border-0"
                          >
                            <td className="p-2">
                              {new Date(
                                `${day.date}T00:00:00`
                              ).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })}
                            </td>

                            <td className="p-2 font-medium text-purple-700">
                              {Number(
                                day.predicted_units
                              ).toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="py-8 text-center text-gray-400">
            No ML forecast data available.
          </p>
        )}
      </section>

      {/* K-Means Customer Segmentation */}
      <section className="mb-8 rounded-xl border border-indigo-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Customer Segmentation — K-Means
            </h2>

            <p className="text-sm text-gray-500">
              Customer analysis using Recency, Frequency and Monetary values.
            </p>
          </div>

          <button
            onClick={loadSegmentation}
            disabled={segmentLoading}
            className="rounded-lg border border-indigo-300 px-4 py-2 text-sm text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
          >
            {segmentLoading ? "Loading..." : "Refresh Segments"}
          </button>
        </div>

        <div className="mb-5 rounded-lg bg-indigo-50 p-4 text-sm text-indigo-900">
          <strong>RFM analysis</strong>
          <p className="mt-1">
            Recency measures days since the last purchase.
            Frequency measures successful orders.
            Monetary measures total successful purchase value.
          </p>
        </div>

        {segmentLoading ? (
          <p className="py-8 text-center text-gray-500">
            Loading customer segmentation...
          </p>
        ) : segmentError ? (
          <div className="rounded-lg bg-red-50 p-4 text-red-700">
            {segmentError}
          </div>
        ) : segmentation?.status === "insufficient_data" ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-5">
            <h3 className="font-semibold text-amber-900">
              Insufficient Customer Data
            </h3>

            <p className="mt-2 text-sm text-amber-800">
              {segmentation.message}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-4">
              <MetricCard
                title="Eligible Customers"
                value={String(segmentation.eligible_customers)}
              />

              <MetricCard
                title="Minimum Required"
                value={String(segmentation.required_customers ?? 5)}
              />
            </div>

            <p className="mt-4 text-xs text-amber-800">
              K-Means has not been executed because the available
              customer data is insufficient.
            </p>
          </div>
        ) : segmentation?.status === "success" ? (
          <>
            <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <MetricCard
                title="Eligible Customers"
                value={String(segmentation.eligible_customers)}
              />

              <MetricCard
                title="Number of Clusters"
                value={String(segmentation.number_of_clusters ?? 0)}
              />

              <MetricCard
                title="Algorithm"
                value="K-Means"
              />
            </div>

            <h3 className="mb-3 font-semibold text-gray-800">
              Customer Segment Summary
            </h3>

            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {Object.entries(
                segmentation.segment_summary || {}
              ).map(([name, data]) => (
                <div
                  key={name}
                  className="rounded-lg border p-4"
                >
                  <p className="font-semibold text-gray-800">
                    {name}
                  </p>

                  <p className="mt-2 text-sm text-gray-600">
                    {data.customer_count} customers
                  </p>

                  <p className="mt-1 text-lg font-bold text-indigo-700">
                    {money(data.total_revenue)}
                  </p>
                  <p className="text-xs text-gray-400">
                    Total purchase value
                  </p>
                </div>
              ))}
            </div>

            <h3 className="mb-3 font-semibold text-gray-800">
              Customer-wise RFM Analysis
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead>
                  <tr className="border-b text-gray-500">
                    <th className="p-3">Customer</th>
                    <th className="p-3">Recency</th>
                    <th className="p-3">Frequency</th>
                    <th className="p-3">Monetary</th>
                    <th className="p-3">Cluster</th>
                    <th className="p-3">Segment</th>
                  </tr>
                </thead>

                <tbody>
                  {(segmentation.customers || []).map((customer) => (
                    <tr
                      key={customer.customer_id}
                      className="border-b last:border-0"
                    >
                      <td className="p-3 font-medium text-gray-800">
                        {customer.customer_name}
                      </td>

                      <td className="p-3">
                        {customer.recency} days
                      </td>

                      <td className="p-3">
                        {customer.frequency}
                      </td>

                      <td className="p-3">
                        {money(customer.monetary)}
                      </td>

                      <td className="p-3">
                        {customer.cluster}
                      </td>

                      <td className="p-3">
                        <span className="rounded-full bg-indigo-50 px-3 py-1 text-indigo-700">
                          {customer.segment}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="py-8 text-center text-gray-400">
            No customer segmentation data available.
          </p>
        )}
      </section>

      {/* Top products */}
      <section className="mb-8 rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-5 text-lg font-semibold text-gray-800">
          Top Selling Products
        </h2>

        {products.length === 0 ? (
          <p className="text-gray-400">
            No product sales available.
          </p>
        ) : (
          <div className="space-y-5">
            {products.map((product) => (
              <div key={product.product_id}>
                <div className="mb-2 flex justify-between gap-3 text-sm">
                  <span className="font-medium text-gray-700">
                    {product.product_name}
                  </span>

                  <span className="text-gray-500">
                    {product.units_sold} sold · {money(product.revenue)}
                  </span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-blue-500"
                    style={{
                      width: `${(product.revenue / maxProductRevenue) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Category sales */}
      <section className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-5 text-lg font-semibold text-gray-800">
          Category-wise Sales
        </h2>

        {categories.length === 0 ? (
          <p className="text-gray-400">
            No category sales available.
          </p>
        ) : (
          <div className="space-y-5">
            {categories.map((category) => (
              <div key={category.category}>
                <div className="mb-2 flex justify-between gap-3 text-sm">
                  <span className="font-medium text-gray-700">
                    {category.category}
                  </span>

                  <span className="text-gray-500">
                    {category.units_sold} units · {money(category.revenue)}
                  </span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-purple-500"
                    style={{
                      width: `${(category.revenue / maxCategoryRevenue) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function SummaryCard({
  title,
  value,
  color,
}: {
  title: string;
  value: string;
  color: string;
}) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm">
      <p className="text-sm text-gray-500">{title}</p>
      <h2 className={`mt-3 text-2xl font-bold ${color}`}>
        {value}
      </h2>
    </div>
  );
}

function MetricCard({
  title,
  value,
}: {
  title: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border bg-gray-50 p-4">
      <p className="text-sm text-gray-500">{title}</p>
      <p className="mt-2 break-words text-lg font-bold text-gray-800">
        {value}
      </p>
    </div>
  );
}
