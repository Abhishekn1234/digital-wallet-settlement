import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Info, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import { getError } from "../../../shared/api/client";
import {
  createCustomerPayment,
  getCustomerPaymentOptions,
} from "../../../shared/api/customerApi";
import {
  ConfirmDialog,
  Feedback,
  Loading,
  PageHeader,
} from "../../../shared/components/UI";
import { money } from "../../../shared/utils/format";

export default function PaymentsPage() {
  const [merchants, setMerchants] = useState([]);
  const [wallet, setWallet] = useState(null);
  const [form, setForm] = useState({
    merchant: "",
    amount: "",
    purpose: "FOOD",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadPaymentOptions() {
      try {
        const { merchants: merchantList, wallet: walletData } =
          await getCustomerPaymentOptions();
        if (!active) return;
        setMerchants(merchantList);
        setWallet(walletData);
        setError("");
      } catch (requestError) {
        if (active)
          setError(getError(requestError, "Could not load payment details."));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadPaymentOptions();
    const timer = window.setInterval(loadPaymentOptions, 10000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const selectedMerchant = merchants.find(
    (merchant) => merchant._id === form.merchant,
  );
  const amountNumber = Number(form.amount);
  const validAmount = Number.isFinite(amountNumber) && amountNumber >= 0.01;

  async function confirmPayment() {
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const result = await createCustomerPayment({
        merchant: form.merchant,
        amount: amountNumber,
        purpose: form.purpose,
      });
      setSuccess(
        "Payment " +
          result.transactionId +
          " was submitted and is awaiting Operations review.",
      );
      setForm({ merchant: "", amount: "", purpose: "FOOD" });
      setConfirming(false);
    } catch (requestError) {
      setError(getError(requestError, "Payment could not be submitted."));
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Loading label="Loading payment details…" />;
  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="CUSTOMER · PAYMENTS"
        title="Make a payment"
        description="Choose a registered merchant and confirm a simulated wallet payment."
      />
      <Feedback
        error={error}
        success={success}
        onDismiss={() => {
          setError("");
          setSuccess("");
        }}
      />
      <div className="payment-layout">
        <section className="surface payment-form-card">
          <div className="surface-heading">
            <div>
              <h2>Payment details</h2>
              <p>Categories available: Food and Water</p>
            </div>
            <span className="stat-icon stat-icon-purple">
              <ArrowRight size={17} />
            </span>
          </div>
          <form
            className="stacked-form"
            onSubmit={(event) => {
              event.preventDefault();
              setError("");
              setConfirming(true);
            }}
          >
            <label className="field-label">
              Merchant
              <select
                required
                value={form.merchant}
                onChange={(event) =>
                  setForm({ ...form, merchant: event.target.value })
                }
              >
                <option value="">Select a merchant</option>
                {merchants.map((merchant) => (
                  <option key={merchant._id} value={merchant._id}>
                    {merchant.businessName || merchant.name} ·{" "}
                    {merchant.merchantId}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-label">
              Payment amount
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                placeholder="0.00"
                value={form.amount}
                onChange={(event) =>
                  setForm({ ...form, amount: event.target.value })
                }
              />
              <small>Amount is entered in LRD.</small>
            </label>
            <fieldset className="category-select">
              <legend>Payment category</legend>
              <label
                className={
                  "category-option " +
                  (form.purpose === "FOOD" ? "category-option-active" : "")
                }
              >
                <input
                  type="radio"
                  name="purpose"
                  value="FOOD"
                  checked={form.purpose === "FOOD"}
                  onChange={() => setForm({ ...form, purpose: "FOOD" })}
                />
                <span className="category-emoji">🍲</span>
                <span>
                  <b>Food</b>
                  <small>Meals and groceries</small>
                </span>
              </label>
              <label
                className={
                  "category-option " +
                  (form.purpose === "WATER" ? "category-option-active" : "")
                }
              >
                <input
                  type="radio"
                  name="purpose"
                  value="WATER"
                  checked={form.purpose === "WATER"}
                  onChange={() => setForm({ ...form, purpose: "WATER" })}
                />
                <span className="category-emoji">💧</span>
                <span>
                  <b>Water</b>
                  <small>Water purchases</small>
                </span>
              </label>
            </fieldset>
            <button
              className="button-primary full-button"
              type="submit"
              disabled={!merchants.length || !validAmount}
            >
              Review and confirm <ArrowRight size={16} />
            </button>
          </form>
        </section>
        <aside className="surface payment-summary">
          <div className="summary-wallet">
            <span className="stat-icon stat-icon-purple">
              <Wallet size={18} />
            </span>
            <div>
              <small>AVAILABLE WALLET BALANCE</small>
              <b>{money(wallet?.balanceMinor || 0, wallet?.currency)}</b>
            </div>
          </div>
          <div className="summary-divider" />
          <h3>Before you confirm</h3>
          <ul className="instruction-list">
            <li>
              <CheckCircle2 size={16} /> This is a simulated payment.
            </li>
            <li>
              <CheckCircle2 size={16} /> The payment starts as pending.
            </li>
            <li>
              <CheckCircle2 size={16} /> Operations must post it to the ledger.
            </li>
            <li>
              <CheckCircle2 size={16} /> Failed and pending payments do not
              change your balance.
            </li>
          </ul>
          <div className="note-panel">
            <Info size={16} />
            <p>
              Only Food and Water payment categories are supported in this demo.
            </p>
          </div>
          <Link to="/customer/transactions" className="card-link">
            View your transaction history <ArrowRight size={14} />
          </Link>
        </aside>
      </div>
      {confirming && (
        <ConfirmDialog
          title="Confirm this payment"
          description={
            money(Math.round(amountNumber * 100)) +
            " to " +
            (selectedMerchant?.businessName ||
              selectedMerchant?.name ||
              "your merchant") +
            " for " +
            form.purpose.toLowerCase() +
            ". This will create a pending simulated payment."
          }
          busy={busy}
          onConfirm={confirmPayment}
          onCancel={() => setConfirming(false)}
        />
      )}
    </div>
  );
}
