import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock3,
  CreditCard,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getError } from "../../shared/api/client";
import { getDashboard } from "../../shared/api/dashboardApi";
import { updateTransactionStatus } from "../../shared/api/adminApi";
import { useAuth } from "../auth/state/useAuth";
import DataTable from "../../shared/components/DataTable";
import TransactionTable from "../../shared/components/TransactionTable";
import {
  Loading,
  PageHeader,
  StatCard,
  StatusBadge,
  Feedback,
  ConfirmDialog,
} from "../../shared/components/UI";
import { money, shortDate } from "../../shared/utils/format";

const icons = [Wallet, ArrowDownLeft, Activity, CreditCard];

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [pendingReview, setPendingReview] = useState(null);
  const [reviewing, setReviewing] = useState(false);
  const role = user.role;

  const load = useCallback(async () => {
    try {
      setData(await getDashboard());
      setError("");
    } catch (requestError) {
      setError(getError(requestError, "Could not load dashboard data."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = window.setInterval(() => load(), 10000);
    return () => window.clearInterval(timer);
  }, [load]);

  function reviewTransaction(transaction, status) {
    setPendingReview({ transaction, status });
  }

  async function confirmReview() {
    if (!pendingReview) return;
    const { transaction, status } = pendingReview;
    setReviewing(true);
    setError("");
    setSuccess("");
    try {
      await updateTransactionStatus(transaction._id, status);
      setSuccess(
        transaction.transactionId +
          " was updated to " +
          status.replaceAll("_", " ").toLowerCase() +
          ".",
      );
      setPendingReview(null);
      await load();
    } catch (requestError) {
      setError(getError(requestError, "Could not update payment status."));
    } finally {
      setReviewing(false);
    }
  }

  if (loading && !data) return <Loading label="Loading your dashboard…" />;
  const title =
    role === "CUSTOMER"
      ? "Your wallet at a glance"
      : role === "MERCHANT"
        ? "Your merchant overview"
        : "Operations overview";
  const greeting = (data?.profile?.name || user.email || user.identifier).split(
    " ",
  )[0];
  const primaryTo =
    role === "CUSTOMER"
      ? "/customer/payments"
      : role === "MERCHANT"
        ? "/merchant/payments"
        : "/admin/transactions";

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow={new Intl.DateTimeFormat(undefined, {
          weekday: "long",
          month: "long",
          day: "numeric",
        })
          .format(new Date())
          .toUpperCase()}
        title={"Good day, " + greeting}
        description={
          title + ". All money movement in this workspace is simulated."
        }
      />
      <Feedback
        error={error}
        success={success}
        onDismiss={() => {
          setError("");
          setSuccess("");
        }}
      />
      {data && (
        <>
          <div className="stats-grid">
            {(data.stats || []).map((stat, index) => (
              <StatCard
                key={stat.label}
                label={stat.label}
                value={
                  stat.money
                    ? money(stat.value)
                    : Number(stat.value || 0).toLocaleString()
                }
                helper={stat.helper}
                icon={icons[index % icons.length]}
                tone={["purple", "green", "amber", "blue"][index % 4]}
              />
            ))}
          </div>
          <section className="dashboard-main-grid">
            <article className="surface dashboard-transactions">
              <div className="surface-heading">
                <div>
                  <h2>
                    {role === "CUSTOMER"
                      ? "Recent activity"
                      : role === "MERCHANT"
                        ? "Incoming payments"
                        : "Latest transactions"}
                  </h2>
                  <p>
                    {role === "ADMIN"
                      ? "Review and manage payment activity"
                      : "Your latest wallet activity"}
                  </p>
                </div>
                <Link
                  className="quiet-link"
                  to={
                    role === "CUSTOMER"
                      ? "/customer/transactions"
                      : role === "MERCHANT"
                        ? "/merchant/payments"
                        : "/admin/transactions"
                  }
                >
                  View all <ArrowUpRight size={14} />
                </Link>
              </div>
              <TransactionTable
                transactions={data.transactions || []}
                role={role}
                onReview={reviewTransaction}
              />
            </article>
            <article className="surface account-card">
              <div className="surface-heading">
                <div>
                  <h2>
                    {role === "CUSTOMER"
                      ? "Wallet details"
                      : role === "MERCHANT"
                        ? "Merchant account"
                        : "System health"}
                  </h2>
                  <p>
                    {role === "CUSTOMER"
                      ? "Your account information"
                      : role === "MERCHANT"
                        ? "Business account details"
                        : "Current operations status"}
                  </p>
                </div>
                <span className="stat-icon stat-icon-purple">
                  {role === "CUSTOMER" ? (
                    <Wallet size={17} />
                  ) : role === "MERCHANT" ? (
                    <Building2 size={17} />
                  ) : (
                    <ShieldCheck size={17} />
                  )}
                </span>
              </div>
              {role === "CUSTOMER" && (
                <div className="detail-list">
                  <Detail label="Customer name" value={data.profile?.name} />
                  <Detail label="Email address" value={data.profile?.email} />
                  <Detail label="Mobile number" value={data.profile?.mobile} />
                  <Detail label="Wallet ID" value={data.profile?.walletId} />
                  <Detail
                    label="Available balance"
                    value={money(data.balanceMinor)}
                  />
                </div>
              )}
              {role === "MERCHANT" && (
                <div className="detail-list">
                  <Detail label="Business name" value={data.profile?.name} />
                  <Detail
                    label="Merchant ID"
                    value={data.profile?.email || data.profile?.identifier}
                  />
                  <Detail
                    label="POS status"
                    value={<StatusBadge value={data.profile?.posStatus} />}
                  />
                  <Detail
                    label="Payable balance"
                    value={money(data.balanceMinor)}
                  />
                </div>
              )}
              {role === "ADMIN" && (
                <div className="health-summary">
                  <span className="health-check">
                    <CheckCircle2 size={19} />
                  </span>
                  <div>
                    <b>All systems operational</b>
                    <small>Simulation environment ready</small>
                  </div>
                  <StatusBadge value="ACTIVE" />
                  <p>
                    Changes made in Operations are reflected in the customer and
                    merchant portals automatically as their dashboards update.
                  </p>
                </div>
              )}
              <Link className="card-link" to={primaryTo}>
                {role === "CUSTOMER"
                  ? "Make a payment"
                  : role === "MERCHANT"
                    ? "View incoming payments"
                    : "Review transactions"}{" "}
                <ArrowUpRight size={14} />
              </Link>
            </article>
          </section>
          {role === "ADMIN" && (
            <section className="quick-links">
              <Link to="/admin/customers">
                <Users size={18} />
                <span>
                  <b>Customers</b>
                  <small>View registered accounts</small>
                </span>
                <ArrowUpRight size={15} />
              </Link>
              <Link to="/admin/merchants">
                <Building2 size={18} />
                <span>
                  <b>Merchants</b>
                  <small>Monitor business accounts</small>
                </span>
                <ArrowUpRight size={15} />
              </Link>
              <Link to="/admin/settlements">
                <CreditCard size={18} />
                <span>
                  <b>Settlement batches</b>
                  <small>Process eligible balances</small>
                </span>
                <ArrowUpRight size={15} />
              </Link>
              <Link to="/admin/reconciliation">
                <ShieldCheck size={18} />
                <span>
                  <b>Reconciliation</b>
                  <small>Compare ledger and payouts</small>
                </span>
                <ArrowUpRight size={15} />
              </Link>
            </section>
          )}
          {role === "ADMIN" && (
            <section className="surface">
              <div className="surface-heading">
                <div>
                  <h2>Recent settlement batches</h2>
                  <p>Latest simulated settlements across all merchants</p>
                </div>
                <Link className="quiet-link" to="/admin/settlements">
                  View history <ArrowUpRight size={14} />
                </Link>
              </div>
              <DataTable
                rows={data.settlements || []}
                emptyTitle="No settlement batches yet"
                columns={[
                  { key: "settlementId", label: "Batch reference" },
                  {
                    key: "merchant",
                    label: "Merchant",
                    render: (row) =>
                      row.merchant?.businessName || row.merchant?.name || "—",
                  },
                  {
                    key: "totalAmountMinor",
                    label: "Amount",
                    render: (row) => money(row.totalAmountMinor, row.currency),
                  },
                  {
                    key: "status",
                    label: "Status",
                    render: (row) => <StatusBadge value={row.status} />,
                  },
                  {
                    key: "processedAt",
                    label: "Processed",
                    render: (row) =>
                      shortDate(row.processedAt || row.createdAt),
                  },
                ]}
              />
            </section>
          )}
          {role === "MERCHANT" && (
            <section className="surface">
              <div className="surface-heading">
                <div>
                  <h2>Recent settlements</h2>
                  <p>Simulated batches created by Operations</p>
                </div>
                <Link className="quiet-link" to="/merchant/settlements">
                  View history <ArrowUpRight size={14} />
                </Link>
              </div>
              <SettlementRows settlements={data.settlements || []} />
            </section>
          )}
        </>
      )}
      {pendingReview && (
        <ConfirmDialog
          title="Confirm payment status"
          description={
            "This will " +
            (pendingReview.status === "LEDGER_POSTED"
              ? "post the payment to the ledger"
              : "mark the payment as failed") +
            ". This action cannot be reversed."
          }
          confirmationText="I understand this status change is permanent"
          confirmLabel="Update payment"
          busy={reviewing}
          onConfirm={confirmReview}
          onCancel={() => setPendingReview(null)}
        />
      )}
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div className="detail-row">
      <span>{label}</span>
      <b>{value || "—"}</b>
    </div>
  );
}

function SettlementRows({ settlements }) {
  if (!settlements.length)
    return (
      <div className="empty-inline">
        <Clock3 size={17} />
        No settlement batches yet
      </div>
    );
  return (
    <DataTable
      rows={settlements}
      columns={[
        { key: "settlementId", label: "Batch reference" },
        {
          key: "totalAmountMinor",
          label: "Amount",
          render: (row) => money(row.totalAmountMinor, row.currency),
        },
        {
          key: "status",
          label: "Status",
          render: (row) => <StatusBadge value={row.status} />,
        },
        {
          key: "processedAt",
          label: "Processed",
          render: (row) => shortDate(row.processedAt || row.createdAt),
        },
      ]}
    />
  );
}
