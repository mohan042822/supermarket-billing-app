
import { useEffect, useState } from "react";
import api from "../lib/api";

interface Customer {
  id: number;
  name: string;
  phone: string;
  email: string;
}

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<number | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  async function loadCustomers() {
    const res = await api.get("/api/customers/");

    if (!Array.isArray(res.data)) {
      throw new Error("Invalid customer response.");
    }

    setCustomers(res.data);
  }

  useEffect(() => {
    loadCustomers()
      .catch(err => {
        console.error("Customer loading error:", err);
        setError("Unable to load customers. Check the backend.");
      })
      .finally(() => setLoading(false));
  }, []);

  function resetForm() {
    setEditing(null);
    setName("");
    setPhone("");
    setEmail("");
    setError("");
  }

  function validateForm() {
    if (!name.trim() || !phone.trim() || !email.trim()) {
      return "All fields are required.";
    }

    if (!/^\d{7,15}$/.test(phone.trim())) {
      return "Phone number must contain 7–15 digits.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return "Enter a valid email address.";
    }

    return "";
  }

  async function saveCustomer() {
    if (busy) return;

    setError("");
    setMessage("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    setBusy(true);

    try {
      const data = {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim()
      };

      if (editing !== null) {
        await api.put(`/api/customers/${editing}`, data);
        setMessage("Customer updated successfully.");
      } else {
        await api.post("/api/customers/", data);
        setMessage("Customer added successfully.");
      }

      resetForm();

      try {
        await loadCustomers();
      } catch (refreshError) {
        console.error(refreshError);
        setError("Saved successfully, but customer list could not refresh.");
      }
    } catch (err: any) {
      console.error("Customer save error:", err);
      setError(
        err.response?.data?.error || "Unable to save customer."
      );
    } finally {
      setBusy(false);
    }
  }

  function editCustomer(customer: Customer) {
    setEditing(customer.id);
    setName(customer.name);
    setPhone(customer.phone);
    setEmail(customer.email);
    setError("");
    setMessage("");
  }

  async function deleteCustomer(id: number) {
    if (busy) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this customer?"
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      await api.delete(`/api/customers/${id}`);

      if (editing === id) {
        resetForm();
      }

      setMessage("Customer deleted successfully.");

      try {
        await loadCustomers();
      } catch (refreshError) {
        console.error(refreshError);
        setError("Deleted successfully, but list refresh failed.");
      }
    } catch (err: any) {
      console.error("Customer delete error:", err);
      setError(
        err.response?.data?.error || "Unable to delete customer."
      );
    } finally {
      setBusy(false);
    }
  }

  const filtered = customers.filter(customer =>
    `${customer.name} ${customer.phone} ${customer.email}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  if (loading) {
    return <div className="customers-page"><p>Loading customers...</p></div>;
  }

  return (
    <div className="customers-page">
      <h1>Customer Management</h1>

      {error && (
        <p className="error-banner" role="alert">{error}</p>
      )}

      {message && (
        <p role="status">{message}</p>
      )}

      <section className="panel">
        <h2>{editing !== null ? "Edit Customer" : "Add Customer"}</h2>

        <form
          onSubmit={e => {
            e.preventDefault();
            saveCustomer();
          }}
        >
          <input
            placeholder="Full Name"
            value={name}
            onChange={e => setName(e.target.value)}
            disabled={busy}
            maxLength={100}
            required
          />

          <input
            placeholder="Phone Number"
            type="tel"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            disabled={busy}
            maxLength={15}
            required
          />

          <input
            placeholder="Email Address"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            disabled={busy}
            required
          />

          <button type="submit" disabled={busy}>
            {busy
              ? "Processing..."
              : editing !== null
                ? "Update Customer"
                : "Add Customer"}
          </button>

          {editing !== null && (
            <button
              type="button"
              onClick={resetForm}
              disabled={busy}
            >
              Cancel
            </button>
          )}
        </form>
      </section>

      <section className="panel">
        <h2>Customer List ({customers.length})</h2>

        <input
          placeholder="Search by name, phone or email..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map(customer => (
                <tr key={customer.id}>
                  <td>{customer.name}</td>
                  <td>{customer.phone}</td>
                  <td>{customer.email}</td>
                  <td>
                    <div className="order-actions">
                      <button
                        className="view-button"
                        onClick={() => editCustomer(customer)}
                        disabled={busy}
                      >
                        Edit
                      </button>

                      <button
                        className="invoice-button"
                        onClick={() => deleteCustomer(customer.id)}
                        disabled={busy}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <p className="empty-state">
            {search
              ? "No matching customers found."
              : "No customers available. Add your first customer."}
          </p>
        )}
      </section>
    </div>
  );
}
