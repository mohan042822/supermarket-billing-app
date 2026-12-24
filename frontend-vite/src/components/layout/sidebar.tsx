
import { NavLink } from "react-router-dom";

const links = [
  { path: "/", label: "Dashboard", icon: "dashboard" },
  { path: "/cashier", label: "Cashier / POS", icon: "cashier" },
  { path: "/inventory", label: "Inventory", icon: "inventory" },
  { path: "/customers", label: "Customers", icon: "customers" },
  { path: "/analytics", label: "Analytics", icon: "analytics" },
  { path: "/orders", label: "Order Management", icon: "orders" },
  { path: "/ai-assistant", label: "AI Assistant", icon: "ai" },
];

const iconPaths: Record<string, string> = {
  dashboard: "M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z",
  cashier: "M3 5h18v14H3z M7 9h.01 M11 9h.01 M15 9h.01 M7 13h.01 M11 13h.01 M15 13h.01 M7 17h10",
  inventory: "M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z M3.3 7l8.7 5 8.7-5 M12 22V12",
  customers: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75",
  analytics: "M3 3v18h18 M18 17V9 M13 17V5 M8 17v-3",
  orders: "M9 11h6 M9 15h6 M9 7h6 M5 3h14v18H5z",
  ai: "M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z M19 14l1.1 3.1L23 18l-2.9 1L19 22l-1.1-3-2.9-1 2.9-.9L19 14z",
};

function MenuIcon({ name }: { name: string }) {
  return (
    <svg
      className="sidebar-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={iconPaths[name]} />
    </svg>
  );
}

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">S</div>
        <div className="sidebar-brand-text">
          <h2>Supermarket</h2>
          <span>BILLING SYSTEM</span>
        </div>
      </div>

      <div className="sidebar-section-label">MAIN MENU</div>

      <nav className="sidebar-nav">
        {links.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            end={link.path === "/"}
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            <MenuIcon name={link.icon} />
            <span>{link.label}</span>
            {link.path === "/ai-assistant" && (
              <span className="sidebar-new-tag">AI</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="sidebar-bottom-icon">✓</div>
        <div>
          <strong>System Online</strong>
          <span>Billing system ready</span>
        </div>
      </div>
    </aside>
  );
}
