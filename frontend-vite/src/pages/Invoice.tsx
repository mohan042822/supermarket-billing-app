
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../lib/api";

export default function Invoice() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadInvoice = async () => {
      try {
        const [o, p, c, pay] = await Promise.all([
          api.get(`/api/orders/${orderId}`),
          api.get("/api/products/"),
          api.get("/api/customers/"),
          api.get("/api/payments/"),
        ]);

        setOrder(o.data);
        setProducts(p.data);
        setCustomers(c.data);
        setPayments(pay.data);
      } catch (err) {
        console.error(err);
        setError("Unable to load invoice.");
      }
    };

    loadInvoice();
  }, [orderId]);

  const money = (value: number) =>
    `₹${Number(value).toFixed(2)}`;

  if (error) return <div className="dashboard-content">{error}</div>;
  if (!order) return <div className="dashboard-content">Loading invoice...</div>;

  const customer = customers.find(
    (c) => c.id === order.customer_id
  );

  const payment = payments.find(
    (p) => p.order_id === order.order_id && p.status === "Success"
  );

  return (
    <div className="dashboard-content invoice-page">
      <div className="invoice-actions no-print">
        <button onClick={() => navigate("/orders")}>
          Back to Orders
        </button>
        <button onClick={() => window.print()}>
          Print / Save as PDF
        </button>
      </div>

      <div className="invoice-paper">
        <header className="invoice-header">
          <div>
            <h1>SUPERMARKET</h1>
            <p>Retail Billing & Management</p>
          </div>
          <div>
            <h2>INVOICE</h2>
            <p>Invoice #{order.order_id}</p>
          </div>
        </header>

        <hr />

        <div className="invoice-info">
          <div>
            <h3>Bill To</h3>
            <p>{customer?.name || "Walk-in Customer"}</p>
            <p>{customer?.phone || ""}</p>
            <p>{customer?.email || ""}</p>
          </div>

          <div>
            <h3>Invoice Details</h3>
            <p>Order ID: #{order.order_id}</p>
            <p>
              Date: {new Date(order.created_at).toLocaleString("en-IN")}
            </p>
            <p>Payment: {payment?.status || "Pending"}</p>
            <p>Method: {payment?.method || "Not paid"}</p>
          </div>
        </div>

        <table className="invoice-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Qty</th>
              <th>Unit Price</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item: any, index: number) => {
              const product = products.find(
                (p) => p.id === item.product_id
              );

              return (
                <tr key={index}>
                  <td>{product?.name || `Product #${item.product_id}`}</td>
                  <td>{item.quantity}</td>
                  <td>{money(item.unit_price)}</td>
                  <td>{money(item.line_total)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="invoice-total">
          <p>Subtotal: {money(order.subtotal)}</p>
          <p>GST: {money(order.gst_amount)}</p>
          <h2>Total: {money(order.total)}</h2>
        </div>

        <div className="invoice-footer">
          <h3>Thank you for shopping with us!</h3>
          <p>This is a computer-generated invoice.</p>
        </div>
      </div>
    </div>
  );
}
