import { useCallback, useEffect, useState } from "react";
import { Wallet } from "lucide-react";
import { getError } from "../../../shared/api/client";
import { getMerchantSettlements } from "../../../shared/api/merchantApi";
import DataTable from "../../../shared/components/DataTable";
import {
  Feedback,
  Loading,
  PageHeader,
  Pagination,
  StatusBadge,
  StatCard,
} from "../../../shared/components/UI";
import { money, shortDate } from "../../../shared/utils/format";

export default function MerchantSettlementsPage() {
  const [result, setResult] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      setResult(await getMerchantSettlements({ page, limit: 10 }));
      setError("");
    } catch (requestError) {
      setError(
        getError(requestError, "Could not load settlement information."),
      );
    } finally {
      setLoading(false);
    }
  }, [page]);
  useEffect(() => {
    load();
    const timer = window.setInterval(load, 10000);
    return () => window.clearInterval(timer);
  }, [load]);
  const batches = result?.settlements || [];
  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="MERCHANT · PAYOUTS"
        title="Settlement history"
        description="Track payable funds and simulated batch references."
      />
      <Feedback error={error} onDismiss={() => setError("")} />
      {result && (
        <div className="stats-grid stats-grid-single">
          <StatCard
            label="Current payable balance"
            value={money(result.payableBalanceMinor)}
            helper="Successful payments waiting for a batch"
            icon={Wallet}
          />
        </div>
      )}
      <section className="surface">
        <div className="surface-heading">
          <div>
            <h2>Settlement batches</h2>
            <p>
              Batch creation simulates settlement; it does not transfer funds
              externally.
            </p>
          </div>
        </div>
        {loading && !result ? (
          <Loading />
        ) : (
          <>
            <DataTable
              rows={batches}
              emptyTitle="No settlement batches yet"
              columns={[
                {
                  key: "settlementId",
                  label: "Batch reference",
                  render: (row) => (
                    <b className="table-strong">{row.settlementId}</b>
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
                  label: "Processed at",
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
    </div>
  );
}
