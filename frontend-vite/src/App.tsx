
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Sidebar from "./components/layout/sidebar";
import AdminDashboard from "./pages/AdminDashboard";
import Cashier from "./pages/Cashier";
import Inventory from "./pages/Inventory"; 
import Customers from "./pages/Customers";
import Analytics from "./pages/Analytics";
import Orders from "./pages/Orders";
import Invoice from "./pages/Invoice";

function Placeholder({ title }: { title: string }) {
  return <h1>{title} page coming soon</h1>;
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-layout">
        <Sidebar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<AdminDashboard />} />
            <Route path="/cashier" element={<Cashier />} />
            <Route path="/inventory" element={<Inventory/>} />
            <Route path="/customers" element={<Customers/>} />
            <Route path="/analytics" element={<Analytics/>} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/invoice/:orderId" element={<Invoice />} />
            <Route path="/ai-assistant" element={<Placeholder title="AI Assistant" />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
