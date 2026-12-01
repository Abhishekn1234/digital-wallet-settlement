import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { money, shortDate } from "../utils/format";
import { EmptyState, StatusBadge } from "./UI";

export default function TransactionTable({
  transactions = [],
  role,
  onReview,
}) {
  if (!transactions.length)
    return (
      <EmptyState
        title="No transactions yet"
        description="Payment activity will appear here once a payment is created."
      />
    );
  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th>Transaction</th>
            <th>
              {role === "MERCHANT"
                ? "Customer"
                : role === "ADMIN"
                  ? "Customer / Merchant"
                  : "Merchant"}
            </th>
            <th>Category</th>
            <th>Date &amp; time</th>
            <th>Amount</th>
            <th>Status</th>
            {role !== "CUSTOMER" && <th>Settlement</th>}
            {role === "ADMIN" && <th>Operations</th>}
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx, index) => (
            <tr key={tx._id || tx.transactionId}>
              <td>
                <div className="transaction-id">
                  <span className={"tx-mark tx-mark-" + (index % 3)}>
                    {role === "CUSTOMER" ? (
                      <ArrowUpRight size={15} />
                    ) : (
                      <ArrowDownLeft size={15} />
                    )}
                  </span>
                  <span>
                    <b>{tx.transactionId}</b>
                    <small>{tx.customer?.name || "Wallet payment"}</small>
                  </span>
                </div>
              </td>
              <td>
                {role === "MERCHANT" ? (
                  <span>
                    {tx.customer?.name || "—"}
                    <small className="cell-subtitle">
                      {tx.customer?.mobile || ""}
                    </small>
                  </span>
                ) : role === "ADMIN" ? (
                  <span>
                    {tx.customer?.name || "—"}
                    <small className="cell-subtitle">
                      {tx.merchant?.businessName || tx.merchant?.name || "—"}
                    </small>
                  </span>
                ) : (
                  tx.merchant?.businessName || tx.merchant?.name || "—"
                )}
              </td>
              <td>
                <span className="category-tag">{tx.purpose || "—"}</span>
              </td>
              <td>{shortDate(tx.createdAt)}</td>
              <td className="amount-cell">
                {money(tx.amountMinor, tx.currency)}
              </td>
              <td>
                <StatusBadge value={tx.status} />
              </td>
              {role !== "CUSTOMER" && (
                <td>
                  {tx.settlement?.settlementId ? (
                    <span
                      className="settlement-ref"
                      title={tx.settlement.status}
                    >
                      {tx.settlement.settlementId}
                    </span>
                  ) : (
                    <span className="muted-text">
                      {tx.status === "LEDGER_POSTED"
                        ? "Pending settlement"
                        : tx.status === "FAILED"
                          ? "Not eligible"
                          : "Payment pending"}
                    </span>
                  )}
                </td>
              )}
              {role === "ADMIN" && (
                <td>
                  {tx.status === "PROVIDER_PENDING" ? (
                    <div className="row-actions">
                      <button
                        className="approve-button"
                        onClick={() => onReview(tx, "LEDGER_POSTED")}
                      >
                        Post to ledger
                      </button>
                      <button
                        className="fail-button"
                        onClick={() => onReview(tx, "FAILED")}
                      >
                        Mark failed
                      </button>
                    </div>
                  ) : (
                    <span className="muted-text">Processed</span>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
