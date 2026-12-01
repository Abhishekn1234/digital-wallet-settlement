import { useCallback, useEffect, useState } from "react";
import { getError } from "../../../shared/api/client";
import { getCustomerTransactions } from "../../../shared/api/customerApi";
import TransactionTable from "../../../shared/components/TransactionTable";
import {
  Feedback,
  Loading,
  PageHeader,
  Pagination,
  SearchInput,
} from "../../../shared/components/UI";
import { useDebouncedValue } from "../../../shared/hooks/useDebouncedValue";

export default function CustomerTransactionsPage() {
  const [result, setResult] = useState(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      setResult(
        await getCustomerTransactions({
          page,
          limit: 10,
          ...(status ? { status } : {}),
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        }),
      );
      setError("");
    } catch (requestError) {
      setError(getError(requestError, "Could not load your transactions."));
    } finally {
      setLoading(false);
    }
  }, [page, status, debouncedSearch]);
  useEffect(() => {
    load();
    const timer = window.setInterval(load, 10000);
    return () => window.clearInterval(timer);
  }, [load]);
  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="CUSTOMER · HISTORY"
        title="Transactions"
        description="Track the status and details of your wallet payments."
      />
      <Feedback error={error} onDismiss={() => setError("")} />
      <section className="surface">
        <div className="surface-heading">
          <div>
            <h2>Your payment history</h2>
            <p>Only transactions linked to your customer account are shown.</p>
          </div>
          <div className="table-controls">
            <SearchInput
              value={search}
              onChange={(value) => {
                setPage(1);
                setSearch(value);
              }}
              placeholder="Search transaction or merchant"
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
              role="CUSTOMER"
            />
            <Pagination
              page={result?.pagination?.page}
              totalPages={result?.pagination?.totalPages}
              onChange={setPage}
            />
          </>
        )}
      </section>
    </div>
  );
}
