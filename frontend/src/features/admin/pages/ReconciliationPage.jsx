import { useCallback, useEffect, useState } from "react";
import { ClipboardCheck, ShieldCheck } from "lucide-react";
import { getError } from "../../../shared/api/client";
import {
  getReconciliationHistory,
  runReconciliation,
} from "../../../shared/api/adminApi";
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

export default function ReconciliationPage() {
  const [result, setResult] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const load = useCallback(async () => {
    try {
      setResult(await getReconciliationHistory({ page, limit: 10 }));
      setError("");
    } catch (requestError) {
      setError(
        getError(requestError, "Could not load reconciliation history."),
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

  async function runCheck() {
    setRunning(true);
    setError("");
    setSuccess("");
    try {
      const record = await runReconciliation();
      setSuccess("Reconciliation completed with status " + record.status + ".");
      setPage(1);
      setResult(await getReconciliationHistory({ page: 1, limit: 10 }));
    } catch (requestError) {
      setError(
        getError(requestError, "Reconciliation could not be completed."),
      );
    } finally {
      setRunning(false);
    }
  }

  const latest = result?.reconciliations?.[0];
  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="OPERATIONS · CONTROLS"
        title="Reconciliation"
        description="Compare payment ledger entries, merchant payable balances, and simulated settlement batches."
        action={
          <button
            className="button-primary"
            disabled={running}
            onClick={runCheck}
          >
            <ClipboardCheck size={16} />
            {running ? "Checking…" : "Run reconciliation"}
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
      {latest && (
        <>
          <div className="reconciliation-result">
            <span
              className={
                "result-icon " +
                (latest.status === "MATCHED"
                  ? "result-icon-good"
                  : "result-icon-bad")
              }
            >
              <ShieldCheck size={20} />
            </span>
            <div>
              <small>
                LATEST CHECK · {shortDate(latest.checkedAt || latest.createdAt)}
              </small>
              <b>Reconciliation {latest.status.toLowerCase()}</b>
              <p>
                {latest.status === "MATCHED"
                  ? "Ledger, posted payments, merchant balances, and settlement batches are aligned."
                  : "Review the discrepancies below and inspect the affected ledger records."}
              </p>
            </div>
            <StatusBadge value={latest.status} />
          </div>
          <div className="stats-grid">
            <StatCard
              label="Payment wallet debits"
              value={money(latest.transactionAmountMinor)}
              helper="Customer payment outflow"
              icon={ClipboardCheck}
            />
            <StatCard
              label="Ledger debits"
              value={money(latest.ledgerDebitMinor)}
              helper={latest.totalLedgerEntries + " ledger entries checked"}
              icon={ClipboardCheck}
              tone="blue"
            />
            <StatCard
              label="Ledger credits"
              value={money(latest.ledgerCreditMinor)}
              helper="Must equal total debits"
              icon={ClipboardCheck}
              tone="green"
            />
            <StatCard
              label="Simulated settlements"
              value={money(latest.settlementAmountMinor)}
              helper={latest.totalTransactions + " posted transactions"}
              icon={ClipboardCheck}
              tone="amber"
            />
          </div>
          {latest.discrepancies?.length > 0 && (
            <div className="discrepancy-card">
              <b>Discrepancies found</b>
              <ul>
                {latest.discrepancies.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
      <section className="surface">
        <div className="surface-heading">
          <div>
            <h2>Check history</h2>
            <p>Saved audit records from each reconciliation run.</p>
          </div>
        </div>
        {loading && !result ? (
          <Loading />
        ) : (
          <>
            <DataTable
              rows={result?.reconciliations || []}
              emptyTitle="No reconciliation checks yet"
              columns={[
                {
                  key: "reconciliationId",
                  label: "Check reference",
                  render: (row) => (
                    <b className="table-strong">{row.reconciliationId}</b>
                  ),
                },
                { key: "totalTransactions", label: "Transactions" },
                { key: "totalLedgerEntries", label: "Ledger entries" },
                {
                  key: "ledgerDebitMinor",
                  label: "Debits",
                  render: (row) => money(row.ledgerDebitMinor),
                },
                {
                  key: "ledgerCreditMinor",
                  label: "Credits",
                  render: (row) => money(row.ledgerCreditMinor),
                },
                {
                  key: "status",
                  label: "Result",
                  render: (row) => <StatusBadge value={row.status} />,
                },
                {
                  key: "checkedAt",
                  label: "Checked",
                  render: (row) => shortDate(row.checkedAt || row.createdAt),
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
