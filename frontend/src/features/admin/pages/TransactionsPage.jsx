import { useCallback, useEffect, useState } from "react";
import { getError } from "../../../shared/api/client";
import {
  getTransactions,
  updateTransactionStatus,
} from "../../../shared/api/adminApi";
import TransactionTable from "../../../shared/components/TransactionTable";
import {
  ConfirmDialog,
  Feedback,
  Loading,
  PageHeader,
  Pagination,
  SearchInput,
} from "../../../shared/components/UI";
import { useDebouncedValue } from "../../../shared/hooks/useDebouncedValue";

export default function AdminTransactionsPage() {
  const [result, setResult] = useState(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pendingReview, setPendingReview] = useState(null);
  const [reviewing, setReviewing] = useState(false);
  const load = useCallback(async () => {
    try {
      setResult(
        await getTransactions({
          page,
          limit: 15,
          ...(status ? { status } : {}),
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        }),
      );
      setError("");
    } catch (requestError) {
      setError(getError(requestError, "Could not load transactions."));
    } finally {
      setLoading(false);
    }
  }, [page, status, debouncedSearch]);
  useEffect(() => {
    load();
    const timer = window.setInterval(load, 10000);
    return () => window.clearInterval(timer);
  }, [load]);

  function review(transaction, nextStatus) {
    setPendingReview({ transaction, status: nextStatus });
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
          " was processed as " +
          status.replaceAll("_", " ").toLowerCase() +
          ".",
      );
      setPendingReview(null);
      await load();
    } catch (requestError) {
      setError(getError(requestError, "Could not update the payment status."));
    } finally {
      setReviewing(false);
    }
  }

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="OPERATIONS · PAYMENTS"
        title="Transactions"
        description="Review payment statuses and simulate provider outcomes."
      />
      <Feedback
        error={error}
        success={success}
        onDismiss={() => {
          setError("");
          setSuccess("");
        }}
      />
      <section className="surface">
        <div className="surface-heading">
          <div>
            <h2>All transactions</h2>
            <p>
              {result?.pagination?.total ?? "—"} records across customer and
              merchant accounts
            </p>
          </div>
          <div className="table-controls">
            <SearchInput
              value={search}
              onChange={(value) => {
                setPage(1);
                setSearch(value);
              }}
              placeholder="Search ID, customer, or merchant"
            />
            <select
              className="compact-select"
              value={status}
              onChange={(event) => {
                setPage(1);
                setStatus(event.target.value);
              }}
            >
              <option value="">All statuses</option>
              <option value="PROVIDER_PENDING">Provider pending</option>
              <option value="LEDGER_POSTED">Ledger posted</option>
              <option value="FAILED">Failed</option>
            </select>
          </div>
        </div>
        {loading && !result ? (
          <Loading />
        ) : (
          <>
            <TransactionTable
              transactions={result?.transactions || []}
              role="ADMIN"
              onReview={review}
            />
            <Pagination
              page={result?.pagination?.page}
              totalPages={result?.pagination?.totalPages}
              onChange={setPage}
            />
          </>
        )}
      </section>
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
