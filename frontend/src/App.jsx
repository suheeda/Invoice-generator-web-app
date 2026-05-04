import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Navbar    from "./components/Navbar";
import Dashboard from "./pages/Dashboard";
import Items     from "./pages/Items";
import NewInvoice from "./pages/NewInvoice";
import HelpBot   from "./components/HelpBot";

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "#1a1a1a",
            color: "#fff",
            borderRadius: "12px",
            fontFamily: "Plus Jakarta Sans, sans-serif",
            fontSize: "0.875rem",
            fontWeight: 500,
          },
          success: { iconTheme: { primary: "#4caf50", secondary: "#fff" } },
          error:   { iconTheme: { primary: "#ef5350", secondary: "#fff" } },
        }}
      />
      <div className="app-shell">
        <Navbar />
        <main className="main-content">
          <Routes>
            <Route path="/"              element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard"     element={<Dashboard />} />
            <Route path="/items"         element={<Items />} />
            <Route path="/invoices/new"  element={<NewInvoice />} />
          </Routes>
        </main>
      </div>
      <HelpBot />
    </BrowserRouter>
  );
}
