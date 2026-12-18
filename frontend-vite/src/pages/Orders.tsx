
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../lib/api";

interface Order {
  order_id: number;
  customer_id: number | null;
  total: number;
  created_at: string;
}

interface Payment {
  payment_id: number;
  order_id: number;
  method: string;
  amount: number;
  status: string;
}

interface Customer {
  id: number;
  name: string;
}

interface OrderItem {
  product_id: number;
  quantity: number;
  unit_price: number;
  line_total: number;
}

interface OrderDetails {
  order_id: number;
  customer_id: number | null;
  items: OrderItem[];
  subtotal: number;
  gst_amount: number;
  total: number;
  created_at: string;
}

export default function Orders() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] =
    useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = async () => {
    setLoading(true);
    setError("");

    try {
      const [orderRes, paymentRes, customerRes] = await Promise.all([
        api.get("/api/orders/"),
        api.get("/api/payments/"),
        api.get("/api/customers/"),
      ]);

      setOrders(orderRes.data);
      setPayments(paymentRes.data);
      setCustomers(customerRes.data);
    } catch (err) {
      console.error(err);
      setError("Unable to load orders. Check the backend server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const customerName = (customerId: number | null) => {
    if (customerId === null) return "Walk-in Customer";

    return (
      customers.find((c) => c.id === customerId)?.name ||
      `Customer #${customerId}`
    );
  };

  const getPayment = (orderId: number) =>
    payments.find(
      (p) => p.order_id === orderId && p.status === "Success"
    );

  const filteredOrders = useMemo(() => {
    const query = search.toLowerCase().trim();

    return orders.filter((order) => {
      const name = customerName(order.customer_id).toLowerCase();

      return (
        order.order_id.toString().includes(query) ||
        name.includes(query)
      );
    });
  }, [orders, customers, search]);

  const openDetails = async (orderId: number) => {
    try {
      setError("");
      const response = await api.get(`/api/orders/${orderId}`);
      setSelectedOrder(response.data);
    } catch (err) {
      console.error(err);
      setError("Unable to load order details.");
    }
  };

  const formatDate = (date: string) =>
    new Date(date).toLocaleString("en-IN");

  const currency = (amount: number) =>
    `₹${Number(amount).toFixed(2)}`;

  const paidCount = orders.filter(
    (order) => getPayment(order.order_id)
  ).length;

  const pendingCount = orders.length - paidCount;

  return (
    <div className="dashboard-content">
      <div className="dashboard-header">
        <div>
          <span className="eyebrow">SALES MANAGEMENT</span>
          <h1>Order Management</h1>
          <p className="subtitle">
            View orders, payment status and transaction details.
          </p>
        </div>

        <button className="refresh-button" onClick={loadOrders}>
          ↻ Refresh
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top">Total Orders</div>
          <h2>{orders.length}</h2>
          <small>All recorded orders</small>
        </div>

        <div className="stat-card">
          <div className="stat-top">Paid Orders</div>
          <h2>{paidCount}</h2>
          <small>Successful payments</small>
        </div>

        <div className="stat-card">
          <div className="stat-top">Pending Orders</div>
          <h2>{pendingCount}</h2>
          <small>Awaiting payment</small>
        </div>
      </div>

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Order History</h3>
            <p>{filteredOrders.length} orders found</p>
          </div>
        </div>

        <input
          type="text"
          placeholder="Search by order ID or customer name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: "100%",
            maxWidth: "420px",
            padding: "12px",
            marginBottom: "20px",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
          }}
        />

        {loading ? (
          <p>Loading orders...</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Method</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredOrders.map((order) => {
                  const payment = getPayment(order.order_id);

                  return (
                    <tr key={order.order_id}>
                      <td>#{order.order_id}</td>
                      <td>{customerName(order.customer_id)}</td>
                      <td>{formatDate(order.created_at)}</td>
                      <td>{currency(order.total)}</td>

                      <td>
                        <span
                          style={{
                            color: payment ? "#047857" : "#b45309",
                            background: payment ? "#d1fae5" : "#fef3c7",
                            padding: "6px 10px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: 600,
                          }}
                        >
                          {payment ? "Paid" : "Pending"}
                        </span>
                      </td>

                      <td>{payment?.method || "—"}</td>

                      <td>
                        <div className="order-actions">
                          <button
                            className="view-button"
                            onClick={() => openDetails(order.order_id)}
                          >
                            View
                          </button>

                          <button
                            className="invoice-button"
                            onClick={() =>
                              navigate(`/invoice/${order.order_id}`)
                            }
                          >
                            Invoice
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {filteredOrders.length === 0 && (
              <p className="empty-state">No orders found.</p>
            )}
          </div>
        )}
      </div>

      {selectedOrder && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="panel order-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="panel-heading">
              <h3>Order #{selectedOrder.order_id}</h3>
              <button onClick={() => setSelectedOrder(null)}>
                ✕ Close
              </button>
            </div>

            <p>
              <strong>Customer:</strong>{" "}
              {customerName(selectedOrder.customer_id)}
            </p>

            <p>
              <strong>Date:</strong>{" "}
              {formatDate(selectedOrder.created_at)}
            </p>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Product ID</th>
                    <th>Quantity</th>
                    <th>Unit Price</th>
                    <th>Amount</th>
                  </tr>
                </thead>

                <tbody>
                  {selectedOrder.items.map((item, index) => (
                    <tr key={`${item.product_id}-${index}`}>
                      <td>#{item.product_id}</td>
                      <td>{item.quantity}</td>
                      <td>{currency(item.unit_price)}</td>
                      <td>{currency(item.line_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="order-total">
              <p>Subtotal: {currency(selectedOrder.subtotal)}</p>
              <p>GST: {currency(selectedOrder.gst_amount)}</p>
              <h3>Total: {currency(selectedOrder.total)}</h3>
            </div>

            <button
              className="invoice-button"
              onClick={() =>
                navigate(`/invoice/${selectedOrder.order_id}`)
              }
            >
              Generate Invoice
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
