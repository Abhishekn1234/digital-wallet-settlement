import { useCallback, useEffect, useState } from "react";
import { ArrowRightLeft } from "lucide-react";
import { getError } from "../../../shared/api/client";
import {
  getSettlementBatches,
  processSettlementBatches,
} from "../../../shared/api/adminApi";
import DataTable from "../../../shared/components/DataTable";
import {
  ConfirmDialog,
  Feedback,
  Loading,
  PageHeader,
  Pagination,
  StatusBadge,
} from "../../../shared/components/UI";
import { money, shortDate } from "../../../shared/utils/format";

export default function AdminSettlementsPage() {
  const [result, setResult] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [confirming, setConfirming] = useState(false);
  const load = useCallback(async () => {
    try {
      setResult(await getSettlementBatches({ page, limit: 15 }));
      setError("");
    } catch (requestError) {
      setError(getError(requestError, "Could not load settlement batches."));
    } finally {
      setLoading(false);
    }
  }, [page]);
  useEffect(() => {
    load();
    const timer = window.setInterval(load, 10000);
    return () => window.clearInterval(timer);
  }, [load]);

  function processBatch() {
    setConfirming(true);
  }

  async function confirmProcessBatch() {
    setProcessing(true);
    setError("");
    setSuccess("");
    try {
      const result = await processSettlementBatches();
      setSuccess(
        result.count
          ? result.count + " settlement batch(es) were simulated."
          : "No eligible posted payments are waiting for settlement.",
      );
      setConfirming(false);
      await load();
    } catch (requestError) {
      setError(getError(requestError, "Could not process settlement batches."));
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="OPERATIONS · SETTLEMENTS"
        title="Settlement batches"
        description="Simulate payouts for posted payments and track each batch reference."
        action={
          <button
            className="button-primary"
            disabled={processing}
            onClick={processBatch}
          >
            <ArrowRightLeft size={16} />
            {processing ? "Processing…" : "Process eligible batches"}
          </button>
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
      <div className="notice-banner">
        <span className="notice-mark">i</span>
        <p>
          Settlement processing is simulated. It reduces merchant payable and
          records balanced ledger entries without transferring real funds.
        </p>
      </div>
      <section className="surface">
        <div className="surface-heading">
          <div>
            <h2>Settlement history</h2>
            <p>{result?.pagination?.total ?? "—"} batches processed</p>
          </div>
        </div>
        {loading && !result ? (
          <Loading />
        ) : (
          <>
            <DataTable
              rows={result?.settlements || []}
              emptyTitle="No batches yet"
              columns={[
                {
                  key: "settlementId",
                  label: "Batch reference",
                  render: (row) => (
                    <b className="table-strong">{row.settlementId}</b>
                  ),
                },
                {
                  key: "merchant",
                  label: "Merchant",
                  render: (row) => (
                    <span>
                      {row.merchant?.businessName || row.merchant?.name || "—"}
                      <small className="cell-subtitle">
                        {row.merchant?.merchantId || ""}
                      </small>
                    </span>
                  ),
                },
                {
                  key: "totalAmountMinor",
                  label: "Amount",
                  render: (row) => money(row.totalAmountMinor, row.currency),
                },
                {
                  key: "transactions",
                  label: "Payments included",
                  render: (row) => row.transactions?.length || 0,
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
            <Pagination
              page={result?.pagination?.page}
              totalPages={result?.pagination?.totalPages}
              onChange={setPage}
            />
          </>
        )}
      </section>
      {confirming && (
        <ConfirmDialog
          title="Process settlement batches"
          description="Create simulated settlement batches for eligible merchant payments. Merchant payable balances will be reduced, but no real money will move."
          confirmationText="I understand this is a simulated settlement"
          confirmLabel="Process batches"
          busy={processing}
          onConfirm={confirmProcessBatch}
          onCancel={() => setConfirming(false)}
        />
      )}
    </div>
  );
}
