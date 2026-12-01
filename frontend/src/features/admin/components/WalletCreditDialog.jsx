import { useState } from "react";
import { PlusCircle, X } from "lucide-react";
import { money } from "../../../shared/utils/format";

export default function WalletCreditDialog({
  customer,
  busy,
  onConfirm,
  onCancel,
}) {
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  function submit(event) {
    event.preventDefault();
    onConfirm({ amount, memo });
  }

  return (
    <div className="dialog-backdrop" role="presentation">
      <section
        className="confirm-dialog wallet-credit-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wallet-credit-title"
      >
        <button
          className="dialog-close icon-button"
          type="button"
          onClick={onCancel}
          disabled={busy}
          aria-label="Close"
        >
          <X size={18} />
        </button>
        <span className="dialog-icon">
          <PlusCircle size={21} />
        </span>
        <h2 id="wallet-credit-title">Add wallet balance</h2>
        <p>
          Add simulated funds to {customer.name}'s wallet. Current balance:{" "}
          {money(customer.wallet?.balanceMinor || 0, customer.wallet?.currency)}
          . This credit is recorded in the ledger and cannot be reversed.
        </p>
        <form className="wallet-credit-form" onSubmit={submit}>
          <label className="field-label">
            Amount in LRD
            <input
              type="number"
              name="amount"
              min="0.01"
              step="0.01"
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              required
            />
          </label>
          <label className="field-label">
            Note (optional)
            <input
              name="memo"
              maxLength="160"
              value={memo}
              onChange={(event) => setMemo(event.target.value)}
              placeholder="Reason for this simulated credit"
            />
          </label>
          <label className="confirm-check">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
            />
            I confirm this simulated wallet credit
          </label>
          <div className="dialog-actions">
            <button
              className="button-secondary"
              type="button"
              onClick={onCancel}
              disabled={busy}
            >
              Cancel
            </button>
            <button
              className="button-primary"
              type="submit"
              disabled={!confirmed || busy || !amount}
            >
              {busy ? "Adding funds…" : "Add funds"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
