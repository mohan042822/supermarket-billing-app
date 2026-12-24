
import { useEffect, useState, type FormEvent } from "react";
import api from "../lib/api";

interface Product {
  product_id: number;
  name: string;
  category: string;
  price: number;
  quantity: number;
}

interface Movement {
  movement_id: number;
  movement_type: "IN" | "OUT";
  quantity: number;
  note: string | null;
  created_at: string;
}

interface NewProduct {
  name: string;
  category: string;
  price: string;
  quantity: string;
}

const initialProduct: NewProduct = {
  name: "",
  category: "",
  price: "",
  quantity: "0"
};

export default function Inventory() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const [threshold, setThreshold] = useState(10);
  const [lowStock, setLowStock] = useState<Product[]>([]);

  const [selected, setSelected] = useState<number | null>(null);
  const [movements, setMovements] = useState<Movement[]>([]);

  const [movementType, setMovementType] = useState<"IN" | "OUT">("IN");
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");

  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProduct, setNewProduct] = useState<NewProduct>(initialProduct);
  const [addProductLoading, setAddProductLoading] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [loading, setLoading] = useState(true);
  const [movementLoading, setMovementLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  async function loadInventory() {
    const [inventoryRes, lowStockRes] = await Promise.all([
      api.get("/api/inventory/"),
      api.get(`/api/inventory/low-stock?threshold=${threshold}`)
    ]);

    if (
      !Array.isArray(inventoryRes.data) ||
      !Array.isArray(lowStockRes.data)
    ) {
      throw new Error("Invalid inventory response.");
    }

    setProducts(inventoryRes.data);
    setLowStock(lowStockRes.data);
  }

  async function loadMovements(productId: number) {
    setMovementLoading(true);
    setMovements([]);

    try {
      const response = await api.get(
        `/api/inventory/${productId}/movements`
      );

      if (!Array.isArray(response.data)) {
        throw new Error("Invalid movement history response.");
      }

      setMovements(response.data);
    } catch (err) {
      console.error("Movement history error:", err);
      setError("Unable to load stock movement history.");
    } finally {
      setMovementLoading(false);
    }
  }

  useEffect(() => {
    let active = true;

    async function fetchInventory() {
      setLoading(true);
      setError("");

      try {
        const [inventoryRes, lowStockRes] = await Promise.all([
          api.get("/api/inventory/"),
          api.get(`/api/inventory/low-stock?threshold=${threshold}`)
        ]);

        if (
          !Array.isArray(inventoryRes.data) ||
          !Array.isArray(lowStockRes.data)
        ) {
          throw new Error("Invalid inventory response.");
        }

        if (active) {
          setProducts(inventoryRes.data);
          setLowStock(lowStockRes.data);
        }
      } catch (err) {
        console.error("Inventory loading error:", err);

        if (active) {
          setError("Unable to load inventory. Check the backend.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchInventory();

    return () => {
      active = false;
    };
  }, [threshold]);

  // Create a new product using the existing Flask API.
  async function handleAddProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (addProductLoading) return;

    setError("");
    setMessage("");

    const name = newProduct.name.trim();
    const productCategory = newProduct.category.trim();
    const price = Number(newProduct.price);
    const initialQuantity = Number(newProduct.quantity);

    if (!name || !productCategory) {
      setError("Product name and category are required.");
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      setError("Enter a valid price greater than zero.");
      return;
    }

    if (
      !Number.isInteger(initialQuantity) ||
      initialQuantity < 0
    ) {
      setError("Initial stock must be a non-negative whole number.");
      return;
    }

    setAddProductLoading(true);

    try {
      await api.post("/api/products/", {
        name,
        category: productCategory,
        price,
        quantity: initialQuantity
      });

      setMessage("Product created successfully.");
      setNewProduct(initialProduct);
      setShowAddProduct(false);

      try {
        await loadInventory();
      } catch (refreshError) {
        console.error("Inventory refresh error:", refreshError);
        setError(
          "Product was created, but inventory refresh failed. Please reload the page."
        );
      }
    } catch (err: any) {
      console.error("Product creation error:", err);

      setError(
        err.response?.data?.error ||
        "Unable to create product. Please try again."
      );
    } finally {
      setAddProductLoading(false);
    }
  }

  async function handleMovement() {
    if (busy) return;

    setError("");
    setMessage("");

    if (selected === null) {
      setError("Select a product first.");
      return;
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      setError("Enter a valid positive whole number.");
      return;
    }

    const selectedProduct = products.find(
      product => product.product_id === selected
    );

    if (!selectedProduct) {
      setError("Selected product could not be found.");
      return;
    }

    if (
      movementType === "OUT" &&
      quantity > selectedProduct.quantity
    ) {
      setError(
        `Only ${selectedProduct.quantity} units are available.`
      );
      return;
    }

    setBusy(true);

    try {
      await api.post(`/api/inventory/${selected}/movement`, {
        movement_type: movementType,
        quantity,
        note: note.trim()
      });

      setMessage("Stock updated successfully.");
      setQuantity(1);
      setNote("");

      try {
        await loadInventory();
      } catch (refreshError) {
        console.error("Inventory refresh error:", refreshError);
        setError("Stock updated, but inventory refresh failed.");
      }

      await loadMovements(selected);
    } catch (err: any) {
      console.error("Stock movement error:", err);

      setError(
        err.response?.data?.error || "Stock update failed."
      );
    } finally {
      setBusy(false);
    }
  }

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      category === "All" || product.category === category;

    return matchesSearch && matchesCategory;
  });

  const categories = [
    "All",
    ...new Set(products.map(product => product.category))
  ];

  const totalUnits = products.reduce(
    (sum, product) => sum + product.quantity,
    0
  );

  if (loading) {
    return <p>Loading inventory...</p>;
  }

  return (
    <div className="inventory-page">
      <h1>Inventory Management</h1>
      <p>Manage products and monitor stock levels.</p>

      {error && (
        <p className="error-banner" role="alert">
          {error}
        </p>
      )}

      {message && (
        <p role="status">{message}</p>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Products</h3>
          <h2>{products.length}</h2>
        </div>

        <div className="stat-card">
          <h3>Low Stock Items</h3>
          <h2>{lowStock.length}</h2>
        </div>

        <div className="stat-card">
          <h3>Total Units</h3>
          <h2>{totalUnits}</h2>
        </div>
      </div>

      <section className="panel">
        <div className="inventory-header">
          <div>
            <h2>Product Inventory</h2>
            <p>Add and manage your supermarket products.</p>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowAddProduct(value => !value);
              setError("");
              setMessage("");
            }}
          >
            {showAddProduct ? "Cancel" : "+ Add Product"}
          </button>
        </div>

        {showAddProduct && (
          <form onSubmit={handleAddProduct} className="add-product-form">
            <h3>Add New Product</h3>

            <label htmlFor="product-name">Product Name</label>
            <input
              id="product-name"
              type="text"
              placeholder="Enter product name"
              value={newProduct.name}
              onChange={e =>
                setNewProduct({
                  ...newProduct,
                  name: e.target.value
                })
              }
              maxLength={100}
              required
              disabled={addProductLoading}
            />

            <label htmlFor="product-category">Category</label>
            <input
              id="product-category"
              type="text"
              placeholder="Example: Fruits, Dairy, Grocery"
              value={newProduct.category}
              onChange={e =>
                setNewProduct({
                  ...newProduct,
                  category: e.target.value
                })
              }
              maxLength={100}
              required
              disabled={addProductLoading}
            />

            <label htmlFor="product-price">Selling Price (₹)</label>
            <input
              id="product-price"
              type="number"
              placeholder="Enter selling price"
              min="0.01"
              step="0.01"
              value={newProduct.price}
              onChange={e =>
                setNewProduct({
                  ...newProduct,
                  price: e.target.value
                })
              }
              required
              disabled={addProductLoading}
            />

            <label htmlFor="product-quantity">Initial Stock</label>
            <input
              id="product-quantity"
              type="number"
              placeholder="Enter initial stock"
              min="0"
              step="1"
              value={newProduct.quantity}
              onChange={e =>
                setNewProduct({
                  ...newProduct,
                  quantity: e.target.value
                })
              }
              required
              disabled={addProductLoading}
            />

            <button
              type="submit"
              disabled={addProductLoading}
            >
              {addProductLoading ? "Saving Product..." : "Save Product"}
            </button>
          </form>
        )}

        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <select
          value={category}
          onChange={e => setCategory(e.target.value)}
        >
          {categories.map(item => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Available Stock</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredProducts.map(product => (
                <tr key={product.product_id}>
                  <td>{product.name}</td>
                  <td>{product.category}</td>
                  <td>₹{Number(product.price).toFixed(2)}</td>
                  <td>{product.quantity}</td>
                  <td>
                    <button
                      onClick={() => {
                        setSelected(product.product_id);
                        setError("");
                        setMessage("");
                        loadMovements(product.product_id);
                      }}
                    >
                      Manage Stock
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredProducts.length === 0 && (
          <p className="empty-state">
            No matching products found.
          </p>
        )}
      </section>

      <section className="panel">
        <h2>Low Stock Alerts</h2>

        <label>
          Alert threshold:
          <input
            type="number"
            min="0"
            step="1"
            value={threshold}
            onChange={e => {
              const value = e.target.value;

              if (value === "") return;

              const parsed = Number(value);

              if (Number.isInteger(parsed) && parsed >= 0) {
                setThreshold(parsed);
              }
            }}
          />
        </label>

        {lowStock.length > 0 ? (
          <ul>
            {lowStock.map(item => (
              <li key={item.product_id}>
                {item.name} — {item.quantity} remaining
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty-state">
            No low-stock products.
          </p>
        )}
      </section>

      {selected !== null && (
        <section className="panel">
          <h2>Update Stock</h2>

          <p>
            Selected product:{" "}
            <strong>
              {products.find(
                product => product.product_id === selected
              )?.name}
            </strong>
          </p>

          <p>
            Available stock:{" "}
            {products.find(
              product => product.product_id === selected
            )?.quantity ?? 0}
          </p>

          <label>Movement Type</label>

          <select
            value={movementType}
            onChange={e =>
              setMovementType(e.target.value as "IN" | "OUT")
            }
            disabled={busy}
          >
            <option value="IN">Stock In</option>
            <option value="OUT">Stock Out</option>
          </select>

          <label>Quantity</label>

          <input
            type="number"
            min="1"
            step="1"
            value={quantity}
            onChange={e => setQuantity(Number(e.target.value))}
            disabled={busy}
            placeholder="Quantity"
          />

          <label>Note</label>

          <input
            type="text"
            value={note}
            onChange={e => setNote(e.target.value)}
            disabled={busy}
            maxLength={250}
            placeholder="Note (optional)"
          />

          <button
            onClick={handleMovement}
            disabled={busy}
          >
            {busy ? "Updating..." : "Update Stock"}
          </button>

          <h3>Stock Movement History</h3>

          {movementLoading ? (
            <p>Loading movement history...</p>
          ) : movements.length > 0 ? (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Quantity</th>
                    <th>Note</th>
                    <th>Date</th>
                  </tr>
                </thead>

                <tbody>
                  {movements.map(item => (
                    <tr key={item.movement_id}>
                      <td>{item.movement_type}</td>
                      <td>{item.quantity}</td>
                      <td>{item.note || "-"}</td>
                      <td>
                        {new Date(
                          item.created_at
                        ).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty-state">
              No movement history available.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
