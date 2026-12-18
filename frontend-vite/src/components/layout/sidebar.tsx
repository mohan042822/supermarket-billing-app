
import { NavLink } from "react-router-dom";

const links = [
  { path: "/", label: "Dashboard" },
  { path: "/cashier", label: "Cashier / POS" },
  { path: "/inventory", label: "Inventory" },
  { path: "/customers", label: "Customers" },
  { path: "/analytics", label: "Analytics" },
  { path: "/orders", label: "Order Management" },
  { path: "/ai-assistant", label: "AI Assistant" },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <h2>Supermarket Billing</h2>
      <nav>
        {links.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            end={link.path === "/"}
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            {link.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
