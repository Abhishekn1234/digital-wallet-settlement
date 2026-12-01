import { useCallback, useEffect, useState } from "react";
import { getError } from "../../../shared/api/client";
import { getIncomingPayments } from "../../../shared/api/merchantApi";
import TransactionTable from "../../../shared/components/TransactionTable";
import {
  Feedback,
  Loading,
  PageHeader,
  Pagination,
  SearchInput,
} from "../../../shared/components/UI";
import { useDebouncedValue } from "../../../shared/hooks/useDebouncedValue";

export default function MerchantPaymentsPage() {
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
        await getIncomingPayments({
          page,
          limit: 10,
          ...(status ? { status } : {}),
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        }),
      );
      setError("");
    } catch (requestError) {
      setError(getError(requestError, "Could not load incoming payments."));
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
        eyebrow="MERCHANT · PAYMENTS"
        title="Incoming payments"
        description="Monitor customer payments and see whether each payment is awaiting settlement or included in a batch."
      />
      <Feedback error={error} onDismiss={() => setError("")} />
      <section className="surface">
        <div className="surface-heading">
          <div>
            <h2>Payment activity</h2>
            <p>Payable balance increases only after ledger posting.</p>
          </div>
          <div className="table-controls">
            <SearchInput
              value={search}
              onChange={(value) => {
                setPage(1);
                setSearch(value);
              }}
              placeholder="Search transaction or customer"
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
              role="MERCHANT"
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
