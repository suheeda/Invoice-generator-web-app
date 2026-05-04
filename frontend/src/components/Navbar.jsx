import { NavLink, useNavigate } from "react-router-dom";

export default function Navbar() {
  const navigate = useNavigate();

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <a className="navbar-brand" href="/dashboard" onClick={(e) => { e.preventDefault(); navigate("/dashboard"); }}>
          <div className="navbar-logo-ring">🥗</div>
          <div>
            <div className="navbar-brand-name">HealthyChef</div>
            <span className="navbar-brand-sub">Invoice System</span>
          </div>
        </a>

        <div className="navbar-nav">
          <NavLink to="/dashboard" className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}>
            <span className="nav-link-icon">📊</span>
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/items" className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}>
            <span className="nav-link-icon">🍽️</span>
            <span>Items</span>
          </NavLink>
          <NavLink to="/invoices/new" className="nav-link nav-cta">
            <span>＋ New Invoice</span>
          </NavLink>
        </div>
      </div>
    </nav>
  );
}
