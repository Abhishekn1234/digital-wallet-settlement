import { useState } from "react";
import { ArrowRight, ShieldCheck, Wallet } from "lucide-react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../state/useAuth";
import { getError } from "../../../shared/api/client";
import { Feedback } from "../../../shared/components/UI";
import PasswordInput from "../../../shared/components/PasswordInput";

const demos = {
  CUSTOMER: {
    label: "Customer",
    identifier: "alex.morgan@example.test",
    password: "1234",
    details: "Alex Morgan · ID 231770000001 · Mobile 231770000001",
  },
  MERCHANT: {
    label: "Merchant",
    identifier: "mer_demo_001",
    password: "1234",
    details: "Harbor Market · RETAIL · Phone 231770000002",
  },
  ADMIN: {
    label: "Operations",
    identifier: "admin",
    password: "admin123",
    details: "Operations Admin · ADMIN",
  },
};
const destination = {
  CUSTOMER: "/customer/dashboard",
  MERCHANT: "/merchant/dashboard",
  ADMIN: "/admin/dashboard",
};

export default function LoginPage() {
  const { session, login, registerCustomer } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [credentials, setCredentials] = useState(demos.CUSTOMER);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState("login");
  if (session)
    return <Navigate to={destination[session.user.role] || "/login"} replace />;

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "register") {
        const details = Object.fromEntries(new FormData(event.currentTarget));
        await registerCustomer(details);
        navigate(destination.CUSTOMER, { replace: true });
      } else {
        const next = await login({
          ...(credentials.identifier.includes("@")
            ? { email: credentials.identifier }
            : { identifier: credentials.identifier }),
          password: credentials.password,
        });
        navigate(
          location.state?.from?.pathname || destination[next.user.role],
          { replace: true },
        );
      }
    } catch (requestError) {
      setError(
        getError(
          requestError,
          mode === "register"
            ? "Unable to create your account. Check your details and try again."
            : "Unable to sign in. Check your email or account ID and PIN/password.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  function selectDemo(role) {
    setCredentials(demos[role]);
    setError("");
  }

  return (
    <div className="login-screen">
      <section className="login-art-panel">
        <div className="brand brand-light">
          <span className="brand-icon">
            <Wallet size={19} />
          </span>
          <span>
            Pocket<span>Pay</span>
          </span>
        </div>
        <div className="login-art-content">
          <span className="art-overline">
            <i /> DIGITAL WALLET SIMULATOR
          </span>
          <h1>
            Money moves
            <br />
            better <em>together.</em>
          </h1>
          <p>A clearer view of every payment, payout, and possibility.</p>
          <div className="art-preview">
            <div className="preview-heading">
              <span>DEMO WALLET</span>
              <span>•••</span>
            </div>
            <strong>LRD 25,000.00</strong>
            <div className="preview-trend">
              <i /> Secure simulated payments
            </div>
            <div className="preview-wave">
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>
          <div className="trust-note">
            <span className="trust-icon">
              <ShieldCheck size={17} />
            </span>
            <span>
              <b>Built for clarity</b>
              <small>
                Track every simulated payment from start to settlement.
              </small>
            </span>
          </div>
        </div>
        <div className="login-art-footer">
          ROLE BASED ACCESS <span>•</span> SIMULATION ONLY
        </div>
      </section>
      <section className="login-form-panel">
        <div className="login-card">
          <div className="login-kicker">
            {mode === "register" ? "GET STARTED" : "WELCOME BACK"}
          </div>
          <h2>
            {mode === "register"
              ? "Create a customer account"
              : "Sign in to PocketPay"}
          </h2>
          <p className="login-copy">
            {mode === "register"
              ? "Create your customer profile and wallet to start using PocketPay."
              : "Use your demo account to open the matching portal."}
          </p>
          <Feedback error={error} onDismiss={() => setError("")} />
          <form onSubmit={submit}>
            {mode === "register" && (
              <>
                <label className="field-label">
                  Full name
                  <input name="name" autoComplete="name" required />
                </label>
                <label className="field-label">
                  Mobile number
                  <input
                    name="mobile"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    maxLength="20"
                    pattern="(?=(?:\\D*\\d){7,15}\\D*$)\\+?[0-9][0-9\\s().-]*"
                    title="Enter a phone number with 7 to 15 digits."
                    required
                  />
                </label>
                <label className="field-label">
                  Email address
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength="254"
                    required
                  />
                </label>
                <label className="field-label">
                  Create PIN or password
                  <PasswordInput
                    name="password"
                    autoComplete="new-password"
                    minLength="4"
                    required
                  />
                </label>
                <label className="field-label">
                  Address (optional)
                  <input name="address" autoComplete="street-address" />
                </label>
              </>
            )}
            {mode === "login" && (
              <>
                <label className="field-label">
                  Email or demo account ID
                  <input
                    type={
                      credentials.identifier.includes("@") ? "email" : "text"
                    }
                    autoComplete="username"
                    value={credentials.identifier}
                    onChange={(e) =>
                      setCredentials({
                        ...credentials,
                        identifier: e.target.value,
                      })
                    }
                    placeholder="Email, merchant ID, or admin"
                    required
                  />
                </label>
                <label className="field-label">
                  PIN or password
                  <PasswordInput
                    autoComplete="current-password"
                    value={credentials.password}
                    onChange={(e) =>
                      setCredentials({
                        ...credentials,
                        password: e.target.value,
                      })
                    }
                    placeholder="Enter your PIN or password"
                    required
                  />
                </label>
              </>
            )}
            <button className="button-primary sign-in-button" disabled={busy}>
              {busy
                ? mode === "register"
                  ? "Creating account…"
                  : "Signing in…"
                : mode === "register"
                  ? "Create account"
                  : "Sign in"}{" "}
              <ArrowRight size={16} />
            </button>
          </form>
          {mode === "login" && (
            <div className="demo-access">
              <div className="demo-heading">
                <span>QUICK DEMO ACCESS</span>
                <i />
              </div>
              <p>Select a role to fill in the provided demo credentials.</p>
              <div className="demo-role-list">
                {Object.entries(demos).map(([role, demo]) => (
                  <button
                    key={role}
                    className={
                      "demo-role " +
                      (credentials.identifier === demo.identifier
                        ? "demo-role-active"
                        : "")
                    }
                    onClick={() => selectDemo(role)}
                  >
                    <span>{demo.label}</span>
                    <small>
                      {demo.identifier} · {demo.password}
                    </small>
                    <small>{demo.details}</small>
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="auth-mode-switch">
            {mode === "register"
              ? "Already have an account?"
              : "New to PocketPay?"}{" "}
            <button
              type="button"
              onClick={() => {
                setMode(mode === "register" ? "login" : "register");
                setError("");
              }}
            >
              {mode === "register" ? "Sign in" : "Register as a customer"}
            </button>
          </div>
          <div className="security-note">
            <ShieldCheck size={15} /> Protected with role-based access
          </div>
        </div>
        <footer className="login-footer">
          © 2026 PocketPay Demo <span>Customer · Merchant · Operations</span>
        </footer>
      </section>
    </div>
  );
}
