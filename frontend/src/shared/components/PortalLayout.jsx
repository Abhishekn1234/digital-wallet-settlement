import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  ArrowLeftRight,
  Building2,
  ChevronRight,
  CircleHelp,
  ClipboardCheck,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  ScrollText,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useAuth } from "../../features/auth/state/useAuth";

const sections = {
  CUSTOMER: [
    { label: "Overview", to: "/customer/dashboard", icon: LayoutDashboard },
    { label: "Make a payment", to: "/customer/payments", icon: CreditCard },
    {
      label: "Transactions",
      to: "/customer/transactions",
      icon: ArrowLeftRight,
    },
  ],
  MERCHANT: [
    { label: "Overview", to: "/merchant/dashboard", icon: LayoutDashboard },
    {
      label: "Incoming payments",
      to: "/merchant/payments",
      icon: ArrowLeftRight,
    },
    { label: "Settlements", to: "/merchant/settlements", icon: ScrollText },
  ],
  ADMIN: [
    { label: "Overview", to: "/admin/dashboard", icon: LayoutDashboard },
    { label: "Customers", to: "/admin/customers", icon: Users },
    { label: "Merchants", to: "/admin/merchants", icon: Building2 },
    { label: "Transactions", to: "/admin/transactions", icon: ArrowLeftRight },
    { label: "Ledger", to: "/admin/ledger", icon: ScrollText },
    { label: "Settlements", to: "/admin/settlements", icon: CreditCard },
    {
      label: "Reconciliation",
      to: "/admin/reconciliation",
      icon: ClipboardCheck,
    },
  ],
};
const roleNames = {
  CUSTOMER: "Customer portal",
  MERCHANT: "Merchant portal",
  ADMIN: "Operations portal",
};

export default function PortalLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const accountName = user?.email || user?.identifier || "Account";
  const name = user?.displayName || accountName;
  const nav = sections[user?.role] || [];
  const signOut = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="portal-shell">
      <aside className={"sidebar " + (menuOpen ? "sidebar-open" : "")}>
        <NavLink
          to={"/" + user.role.toLowerCase() + "/dashboard"}
          className="brand"
          onClick={() => setMenuOpen(false)}
        >
          <span className="brand-icon">
            <Wallet size={19} />
          </span>
          <span>
            Pocket<span>Pay</span>
          </span>
        </NavLink>
        <div className="portal-tag">
          <ShieldCheck size={14} />
          {roleNames[user.role]}
        </div>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="side-nav">
          {nav.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                "nav-link" + (isActive ? " nav-link-active" : "")
              }
            >
              <Icon size={17} />
              <span>{label}</span>
              <ChevronRight className="nav-chevron" size={14} />
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="support-card">
            <span className="support-icon">
              <CircleHelp size={17} />
            </span>
            <b>Need a hand?</b>
            <small>Explore the demo guide</small>
            <a href="/" onClick={(e) => e.preventDefault()}>
              Help center <span>↗</span>
            </a>
          </div>
          <div className="signed-user">
            <div className="avatar">{name.slice(0, 1).toUpperCase()}</div>
            <div className="signed-user-info">
              <b>{name}</b>
              <small>{accountName}</small>
            </div>
            <button
              className="icon-button"
              onClick={signOut}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      {menuOpen && (
        <button
          className="mobile-scrim"
          onClick={() => setMenuOpen(false)}
          aria-label="Close navigation"
        />
      )}
      <div className="workspace">
        <header className="topbar">
          <button
            className="icon-button mobile-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle navigation"
          >
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
          <div className="breadcrumbs">
            <span>PocketPay</span>
            <b>/</b>
            <strong>{roleNames[user.role]}</strong>
          </div>
          <div className="topbar-right">
            <span className="secure-indicator">
              <i /> Demo environment
            </span>
            <div className="top-divider" />
            <div className="avatar avatar-small">
              {name.slice(0, 1).toUpperCase()}
            </div>
            <div className="top-user">
              <b>{name}</b>
              <small>{roleNames[user.role]}</small>
            </div>
            <button
              className="icon-button top-logout"
              onClick={signOut}
              aria-label="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>
        <main className="page-content">
          <Outlet />
        </main>
        <footer className="app-footer">
          <span>© 2026 PocketPay Demo</span>
          <span>
            <i /> Simulation only · No real money movement
          </span>
        </footer>
      </div>
    </div>
  );
}
