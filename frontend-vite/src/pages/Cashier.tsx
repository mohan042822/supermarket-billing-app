
import { useEffect, useMemo, useState } from "react";
import api from "../lib/api";

interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  quantity: number;
}

interface Recommendation {
  product_id: number;
  product_name: string;
  category: string;
  price: number;
  available_stock: number;
  score: number;
  reason: string;
}

interface CartItem extends Product {
  cartQuantity: number;
}

interface Customer {
  id: number;
  name: string;
  phone: string;
  email: string;
}

type PaymentMethod = "Cash" | "Card" | "UPI";

export default function Cashier() {
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [recommendationLoading, setRecommendationLoading] = useState(false);
  const [recommendationError, setRecommendationError] = useState("");
  const [search, setSearch] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("Cash");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadProducts() {
    const res = await api.get("/api/products/");
    if (!Array.isArray(res.data)) throw new Error("Invalid products response");
    setProducts(res.data);
  }

  async function loadCustomers() {
    const res = await api.get("/api/customers/");
    if (!Array.isArray(res.data)) throw new Error("Invalid customers response");
    setCustomers(res.data);
  }

  useEffect(() => {
    Promise.all([loadProducts(), loadCustomers()])
      .catch(err => {
        console.error("Cashier loading error:", err);
        setMessage("Unable to load products or customers. Check the backend.");
      })
      .finally(() => setLoading(false));
  }, []);

  // Fetch recommendations when customer or cart contents change.
  const cartProductIds = useMemo(
    () => cart.map(item => item.id),
    [cart]
  );

  useEffect(() => {
    if (!selectedCustomer) {
      setRecommendations([]);
      setRecommendationError("");
      setRecommendationLoading(false);
      return;
    }

    let active = true;

    async function loadRecommendations() {
      setRecommendationLoading(true);
      setRecommendationError("");

      try {
        const res = await api.get(
          `/api/recommendations/${selectedCustomer}`,
          {
            params: {
              exclude: cartProductIds.join(","),
              limit: 5
            }
          }
        );

        if (active) {
          setRecommendations(
            Array.isArray(res.data) ? res.data : []
          );
        }
      } catch (err) {
        console.error("Recommendation loading error:", err);

        if (active) {
          setRecommendations([]);
          setRecommendationError(
            "Unable to load recommendations. Check the recommendation API."
          );
        }
      } finally {
        if (active) setRecommendationLoading(false);
      }
    }

    loadRecommendations();

    return () => {
      active = false;
    };
  }, [selectedCustomer, cartProductIds]);

  const filtered = products.filter(product =>
    product.name.toLowerCase().includes(search.toLowerCase())
  );

  const subtotal = useMemo(
    () => cart.reduce(
      (sum, item) => sum + Number(item.price) * item.cartQuantity,
      0
    ),
    [cart]
  );

  const gst = subtotal * 0.05;
  const total = subtotal + gst;

  function addProduct(product: Product) {
    setMessage("");

    setCart(current => {
      const existing = current.find(item => item.id === product.id);

      if (existing) {
        if (existing.cartQuantity >= product.quantity) return current;

        return current.map(item =>
          item.id === product.id
            ? { ...item, cartQuantity: item.cartQuantity + 1 }
            : item
        );
      }

      if (product.quantity < 1) return current;

      return [...current, { ...product, cartQuantity: 1 }];
    });
  }

  function addRecommendedProduct(item: Recommendation) {
    const product: Product = {
      id: item.product_id,
      name: item.product_name,
      category: item.category,
      price: Number(item.price),
      quantity: item.available_stock
    };

    addProduct(product);
  }

  function changeQuantity(id: number, amount: number) {
    setCart(current =>
      current
        .map(item =>
          item.id === id
            ? {
                ...item,
                cartQuantity: Math.min(
                  item.quantity,
                  item.cartQuantity + amount
                )
              }
            : item
        )
        .filter(item => item.cartQuantity > 0)
    );
  }

  async function checkout() {
    if (busy || cart.length === 0) return;

    const invalidItem = cart.find(item => {
      const current = products.find(product => product.id === item.id);
      return !current ||
        current.quantity < item.cartQuantity ||
        item.cartQuantity < 1;
    });

    if (invalidItem) {
      setMessage(`Insufficient stock for ${invalidItem.name}.`);
      return;
    }

    setBusy(true);
    setMessage("");

    let orderId: number | null = null;

    try {
      const orderRes = await api.post("/api/orders/", {
        customer_id: selectedCustomer
          ? Number(selectedCustomer)
          : null,
        items: cart.map(item => ({
          product_id: item.id,
          quantity: item.cartQuantity
        }))
      });

      orderId = orderRes.data.order_id;

      if (!orderId) {
        throw new Error("Order created without a valid order ID.");
      }

      try {
        const paymentRes = await api.post("/api/payments/", {
          order_id: orderId,
          method
        });

        setMessage(
          `Payment successful! Order #${orderId}, Payment #${paymentRes.data.payment_id}`
        );
      } catch (paymentError) {
        console.error("Payment error:", paymentError);
        setMessage(
          `Order #${orderId} was created, but payment failed. Check Orders before taking further action.`
        );
      }

      setCart([]);
      setSelectedCustomer("");

      try {
        await loadProducts();
      } catch (refreshError) {
        console.error("Product refresh error:", refreshError);
        setMessage(current =>
          current + " Product stock display could not be refreshed."
        );
      }
    } catch (err: any) {
      console.error("Order creation error:", err.response?.data || err);

      setMessage(
        orderId
          ? `Order #${orderId} was created. Check its status in Orders.`
          : err.response?.data?.error ||
            "Order creation failed. Please check the backend."
      );
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p>Loading cashier...</p>;

  return (
    <main className="cashier-page">
      <h1>Cashier / Point of Sale</h1>

      {message && <p role="status">{message}</p>}

      <div className="pos-layout">
        <section>
          <label htmlFor="customer">Select Customer</label>

          <select
            id="customer"
            value={selectedCustomer}
            onChange={e => setSelectedCustomer(e.target.value)}
            disabled={busy}
          >
            <option value="">Walk-in Customer</option>

            {customers.map(customer => (
              <option key={customer.id} value={customer.id}>
                {customer.name} - {customer.phone}
              </option>
            ))}
          </select>

          <input
            placeholder="Search products..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <div className="product-grid">
            {filtered.map(product => (
              <button
                key={product.id}
                onClick={() => addProduct(product)}
                disabled={product.quantity <= 0 || busy}
                className="product-card"
              >
                <strong>{product.name}</strong>
                <span>{product.category}</span>
                <span>₹{Number(product.price).toFixed(2)}</span>
                <small>Stock: {product.quantity}</small>
              </button>
            ))}
          </div>

          {filtered.length === 0 && <p>No matching products found.</p>}

          {/* Customer purchase-based recommendations */}
          {selectedCustomer && (
            <section className="recommendations-panel">
              <h2>Recommended for You</h2>

              {recommendationLoading && (
                <p>Loading recommendations...</p>
              )}

              {recommendationError && (
                <p role="alert">{recommendationError}</p>
              )}

              {!recommendationLoading &&
                !recommendationError &&
                recommendations.length === 0 && (
                  <p>
                    No purchase-based recommendations available yet.
                  </p>
                )}

              <div className="product-grid">
                {recommendations.map(item => (
                  <div
                    className="product-card"
                    key={item.product_id}
                  >
                    <strong>{item.product_name}</strong>
                    <span>{item.category}</span>
                    <span>₹{Number(item.price).toFixed(2)}</span>
                    <small>Stock: {item.available_stock}</small>
                    <small>{item.reason}</small>

                    <button
                      type="button"
                      onClick={() => addRecommendedProduct(item)}
                      disabled={busy || item.available_stock <= 0}
                    >
                      Add to Cart
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </section>

        <section className="cart-panel">
          <h2>Current Bill</h2>

          {cart.map(item => (
            <div className="cart-item" key={item.id}>
              <div>
                <strong>{item.name}</strong>
                <p>
                  ₹{Number(item.price).toFixed(2)} × {item.cartQuantity}
                </p>
              </div>

              <button
                onClick={() => changeQuantity(item.id, -1)}
                disabled={busy}
              >
                −
              </button>

              <span>{item.cartQuantity}</span>

              <button
                onClick={() => changeQuantity(item.id, 1)}
                disabled={busy || item.cartQuantity >= item.quantity}
              >
                +
              </button>
            </div>
          ))}

          {cart.length === 0 && <p>Your cart is empty.</p>}

          <hr />

          <p>Subtotal: ₹{subtotal.toFixed(2)}</p>
          <p>GST (5%): ₹{gst.toFixed(2)}</p>
          <h2>Total: ₹{total.toFixed(2)}</h2>

          <label>Payment Method</label>

          <select
            value={method}
            onChange={e => setMethod(e.target.value as PaymentMethod)}
            disabled={busy}
          >
            <option value="Cash">Cash</option>
            <option value="Card">Card</option>
            <option value="UPI">UPI</option>
          </select>

          <button onClick={checkout} disabled={!cart.length || busy}>
            {busy ? "Processing..." : "Checkout & Pay"}
          </button>
        </section>
      </div>
    </main>
  );
}
