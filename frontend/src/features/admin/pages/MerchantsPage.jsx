import { useCallback, useEffect, useState } from "react";
import { getError } from "../../../shared/api/client";
import {
  createMerchant as createMerchantRequest,
  getMerchants,
} from "../../../shared/api/adminApi";
import DataTable from "../../../shared/components/DataTable";
import PasswordInput from "../../../shared/components/PasswordInput";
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

export default function MerchantsPage() {
  const [result, setResult] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const load = useCallback(async () => {
    try {
      setResult(
        await getMerchants({
          page,
          limit: 15,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        }),
      );
      setError("");
    } catch (requestError) {
      setError(getError(requestError, "Could not load merchants."));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);
  useEffect(() => {
    load();
  }, [load]);

  async function createMerchant(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    const form = event.currentTarget;
    const merchant = Object.fromEntries(new FormData(form));
    try {
      const createdMerchant = await createMerchantRequest(merchant);
      setSuccess(
        createdMerchant.merchantId + " created and activated successfully.",
      );
      form.reset();
      setPage(1);
      await load();
    } catch (requestError) {
      setError(getError(requestError, "Could not create merchant account."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="OPERATIONS · DIRECTORY"
        title="Merchants"
        description="Monitor merchant accounts, POS availability, and payable balances."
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
        <summary>Create merchant account</summary>
        <form
          className="stacked-form create-account-form"
          onSubmit={createMerchant}
        >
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
            Contact name
            <input name="name" required />
          </label>
          <label className="field-label">
            Business name
            <input name="businessName" required />
          </label>
          <label className="field-label">
            Phone
            <input
              name="phone"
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
            Business category
            <input name="category" defaultValue="GENERAL" required />
          </label>
          <p className="field-help create-account-help">
            Login and merchant IDs are generated automatically in sequence.
          </p>
          <button className="button-primary" type="submit" disabled={saving}>
            {saving ? "Creating…" : "Create merchant"}
          </button>
        </form>
      </details>
      <section className="surface">
        <div className="surface-heading">
          <div>
            <h2>Merchant accounts</h2>
            <p>{result?.pagination?.total ?? "—"} merchant records</p>
          </div>
          <SearchInput
            value={search}
            onChange={(value) => {
              setPage(1);
              setSearch(value);
            }}
            placeholder="Search merchant or phone"
          />
        </div>
        {loading && !result ? (
          <Loading />
        ) : (
          <>
            <DataTable
              rows={result?.merchants || []}
              columns={[
                {
                  key: "businessName",
                  label: "Business",
                  render: (row) => (
                    <span>
                      <b className="table-strong">{row.businessName}</b>
                      <small className="cell-subtitle">{row.merchantId}</small>
                    </span>
                  ),
                },
                { key: "category", label: "Category" },
                { key: "phone", label: "Phone" },
                {
                  key: "posStatus",
                  label: "POS status",
                  render: (row) => <StatusBadge value={row.posStatus} />,
                },
                {
                  key: "payableBalanceMinor",
                  label: "Payable balance",
                  render: (row) => money(row.payableBalanceMinor),
                },
                {
                  key: "status",
                  label: "Account",
                  render: (row) => <StatusBadge value={row.status} />,
                },
                {
                  key: "createdAt",
                  label: "Registered",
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
