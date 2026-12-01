import { useCallback, useEffect, useState } from "react";
import { getError } from "../../../shared/api/client";
import { getLedgerEntries } from "../../../shared/api/adminApi";
import DataTable from "../../../shared/components/DataTable";
import {
  Feedback,
  Loading,
  PageHeader,
  Pagination,
} from "../../../shared/components/UI";
import { money, shortDate } from "../../../shared/utils/format";

export default function LedgerPage() {
  const [result, setResult] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      setResult(await getLedgerEntries({ page, limit: 20 }));
      setError("");
    } catch (requestError) {
      setError(getError(requestError, "Could not load the ledger."));
    } finally {
      setLoading(false);
    }
  }, [page]);
  useEffect(() => {
    load();
    const timer = window.setInterval(load, 10000);
    return () => window.clearInterval(timer);
  }, [load]);
  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="OPERATIONS · FINANCIAL RECORDS"
        title="Financial ledger"
        description="Inspect balanced entries for wallet credits, payment posting, and settlement batches."
      />
      <Feedback error={error} onDismiss={() => setError("")} />
      <section className="surface">
        <div className="surface-heading">
          <div>
            <h2>Ledger entries</h2>
            <p>
              {result?.pagination?.total ?? "—"} entries · all amounts are in
              minor currency units in storage
            </p>
          </div>
        </div>
        {loading && !result ? (
          <Loading />
        ) : (
          <>
            <DataTable
              rows={result?.entries || []}
              columns={[
                {
                  key: "entryId",
                  label: "Entry reference",
                  render: (row) => (
                    <b className="table-strong">{row.entryId}</b>
                  ),
                },
                {
                  key: "transaction",
                  label: "Reference",
                  render: (row) =>
                    row.transaction?.transactionId ||
                    row.walletCredit?.creditId ||
                    "No reference",
                },
                {
                  key: "accountType",
                  label: "Account",
                  render: (row) => (
                    <span className="category-tag">
                      {row.accountType.replaceAll("_", " ")}
                    </span>
                  ),
                },
                {
                  key: "entryType",
                  label: "Entry type",
                  render: (row) => (
                    <span
                      className={
                        "entry-type entry-" + row.entryType.toLowerCase()
                      }
                    >
                      {row.entryType}
                    </span>
                  ),
                },
                {
                  key: "amountMinor",
                  label: "Amount",
                  render: (row) => money(row.amountMinor, row.currency),
                },
                { key: "description", label: "Description" },
                {
                  key: "createdAt",
                  label: "Created",
                  render: (row) => shortDate(row.createdAt),
                },
              ]}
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
