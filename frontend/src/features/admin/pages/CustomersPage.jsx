import { useCallback, useEffect, useState } from "react";
import { getError } from "../../../shared/api/client";
import {
  createCustomer as createCustomerRequest,
  creditCustomerWallet,
  getCustomers,
} from "../../../shared/api/adminApi";
import DataTable from "../../../shared/components/DataTable";
import PasswordInput from "../../../shared/components/PasswordInput";
import WalletCreditDialog from "../components/WalletCreditDialog";
import {
  Feedback,
  Loading,
  PageHeader,
  Pagination,
  SearchInput,
  StatusBadge,
} from "../../../shared/components/UI";
import { money, shortDate } from "../../../shared/utils/format";
import { useDebouncedValue } from "../../../shared/hooks/useDebouncedValue";

export default function CustomersPage() {
  const [result, setResult] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [crediting, setCrediting] = useState(false);
  const [creditCustomer, setCreditCustomer] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const load = useCallback(async () => {
    try {
      setResult(
        await getCustomers({
          page,
          limit: 15,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        }),
      );
      setError("");
    } catch (requestError) {
      setError(getError(requestError, "Could not load customers."));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);
  useEffect(() => {
    load();
  }, [load]);

  async function createCustomer(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    const form = event.currentTarget;
    const customer = Object.fromEntries(new FormData(form));
    try {
      await createCustomerRequest(customer);
      setSuccess("Customer account and empty wallet created.");
      form.reset();
      setPage(1);
      await load();
    } catch (requestError) {
      setError(getError(requestError, "Could not create customer account."));
    } finally {
      setSaving(false);
    }
  }

  async function addWalletBalance(credit) {
    setCrediting(true);
    setError("");
    setSuccess("");
    try {
      const result = await creditCustomerWallet(creditCustomer._id, credit);
      setSuccess(
        "Wallet credited. New balance: " +
          money(result.wallet.balanceMinor, result.wallet.currency),
      );
      setCreditCustomer(null);
      await load();
    } catch (requestError) {
      setError(getError(requestError, "Could not add wallet balance."));
    } finally {
      setCrediting(false);
    }
  }

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="OPERATIONS · DIRECTORY"
        title="Customers"
        description="Monitor registered customer accounts."
      />
      <Feedback
        error={error}
        success={success}
        onDismiss={() => {
          setError("");
          setSuccess("");
        }}
      />
      <details className="surface create-account-panel">
        <summary>Create customer account</summary>
        <form
          className="stacked-form create-account-form"
          onSubmit={createCustomer}
        >
          <label className="field-label">
            Customer name
            <input name="name" required />
          </label>
          <label className="field-label">
            Email address
            <input
              name="email"
              type="email"
              required
              maxLength="254"
              autoComplete="email"
            />
          </label>
          <label className="field-label">
            Password or PIN
            <PasswordInput
              name="password"
              minLength="4"
              autoComplete="new-password"
              required
            />
          </label>
          <label className="field-label">
            Mobile number
            <input
              name="mobile"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength="20"
              pattern="(?=(?:\\D*\\d){7,15}\\D*$)\\+?[0-9][0-9\\s().-]*"
              title="Enter a phone number with 7 to 15 digits."
              required
            />
          </label>
          <label className="field-label">
            Address
            <input name="address" />
          </label>
          <button className="button-primary" type="submit" disabled={saving}>
            {saving ? "Creating…" : "Create customer"}
          </button>
        </form>
      </details>
      <section className="surface">
        <div className="surface-heading">
          <div>
            <h2>Customer accounts</h2>
            <p>{result?.pagination?.total ?? "—"} customer records</p>
          </div>
          <SearchInput
            value={search}
            onChange={(value) => {
              setPage(1);
              setSearch(value);
            }}
            placeholder="Search name, email, or mobile"
          />
        </div>
        {loading && !result ? (
          <Loading />
        ) : (
          <>
            <DataTable
              rows={result?.customers || []}
              columns={[
                {
                  key: "name",
                  label: "Customer",
                  render: (row) => (
                    <span>
                      <b className="table-strong">{row.name}</b>
                      <small className="cell-subtitle">
                        {row.email || row.user?.identifier}
                      </small>
                    </span>
                  ),
                },
                { key: "mobile", label: "Mobile" },
                {
                  key: "wallet",
                  label: "Wallet balance",
                  render: (row) => (
                    <span>
                      {money(
                        row.wallet?.balanceMinor || 0,
                        row.wallet?.currency,
                      )}
                      <small className="cell-subtitle">
                        {row.wallet?.walletId || "Wallet unavailable"}
                      </small>
                    </span>
                  ),
                },
                { key: "address", label: "Address" },
                {
                  key: "status",
                  label: "Profile status",
                  render: (row) => <StatusBadge value={row.status} />,
                },
                {
                  key: "createdAt",
                  label: "Registered",
                  render: (row) => shortDate(row.createdAt),
                },
                {
                  key: "walletAction",
                  label: "Wallet",
                  render: (row) => (
                    <button
                      className="button-secondary table-action"
                      disabled={!row.wallet || row.wallet.status !== "ACTIVE"}
                      onClick={() => setCreditCustomer(row)}
                    >
                      Add funds
                    </button>
                  ),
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
      {creditCustomer && (
        <WalletCreditDialog
          customer={creditCustomer}
          busy={crediting}
          onConfirm={addWalletBalance}
          onCancel={() => setCreditCustomer(null)}
        />
      )}
    </div>
  );
}
