import { useEffect, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  RefreshCw,
  Search,
  X,
} from "lucide-react";

export function SearchInput({
  value,
  onChange,
  placeholder = "Search records",
}) {
  return (
    <label className="table-search">
      <Search size={15} aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </label>
  );
}

export function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="page-header">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatCard({
  label,
  value,
  helper,
  icon: Icon,
  tone = "purple",
}) {
  return (
    <article className="stat-card">
      <div className="stat-meta">
        <span>{label}</span>
        <span className={"stat-icon stat-icon-" + tone}>
          <Icon size={17} />
        </span>
      </div>
      <div className="stat-value">{value}</div>
      {helper && <div className="stat-helper">{helper}</div>}
    </article>
  );
}

export function StatusBadge({ value }) {
  const status = String(value || "UNKNOWN");
  const tone =
    status.includes("FAILED") || status === "MISMATCHED"
      ? "danger"
      : status.includes("POSTED") ||
          status.includes("SIMULATED") ||
          status === "MATCHED" ||
          status === "ACTIVE" ||
          status === "ONLINE"
        ? "success"
        : "pending";
  return (
    <span className={"status-badge status-" + tone}>
      <i />
      {status.replaceAll("_", " ").toLowerCase()}
    </span>
  );
}

export function Feedback({ error, success, onDismiss }) {
  const message = error || success;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!message) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 4500);
    return () => window.clearTimeout(timer);
  }, [message]);

  if (!message || !visible) return null;
  return (
    <div
      className={"toast " + (error ? "toast-error" : "toast-success")}
      role={error ? "alert" : "status"}
      aria-live={error ? "assertive" : "polite"}
    >
      <span>{error ? <X size={15} /> : <Check size={15} />}</span>
      <p>{message}</p>
      {onDismiss && (
        <button
          className="icon-button"
          onClick={() => {
            setVisible(false);
            onDismiss();
          }}
          aria-label="Dismiss"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}

export function Loading({ label = "Loading your data…" }) {
  return (
    <div className="loading-state">
      <LoaderCircle className="spin" size={21} />
      {label}
    </div>
  );
}

export function EmptyState({
  title = "Nothing here yet",
  description = "New activity will appear here.",
}) {
  return (
    <div className="empty-state">
      <span>
        <RefreshCw size={20} />
      </span>
      <b>{title}</b>
      <p>{description}</p>
    </div>
  );
}

export function Pagination({ page = 1, totalPages = 1, onChange }) {
  if (totalPages <= 1) return null;
  return (
    <div className="pagination">
      <span>
        Page {page} of {totalPages}
      </span>
      <div>
        <button
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} />
        </button>
        <button
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          aria-label="Next page"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel = "Confirm payment",
  confirmationText = "I confirm this simulated transaction",
  busy,
  onConfirm,
  onCancel,
}) {
  const [confirmed, setConfirmed] = useState(false);
  return (
    <div
      className="dialog-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <section
        className="confirm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
      >
        <button
          className="dialog-close icon-button"
          onClick={onCancel}
          aria-label="Close"
        >
          <X size={18} />
        </button>
        <span className="dialog-icon">
          <Check size={21} />
        </span>
        <h2 id="confirm-title">{title}</h2>
        <p>{description}</p>
        <label className="confirm-check">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
          />{" "}
          {confirmationText}
        </label>
        <div className="dialog-actions">
          <button className="button-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button
            className="button-primary"
            disabled={!confirmed || busy}
            onClick={onConfirm}
          >
            {busy ? "Processing…" : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
