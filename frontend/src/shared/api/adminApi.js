import { api, getData } from "./client";

export async function getCustomers(params) {
  return getData(await api.get("/admin/customers", { params }));
}

export async function createCustomer(customer) {
  return getData(await api.post("/admin/customers", customer));
}

export async function creditCustomerWallet(customerId, credit) {
  return getData(
    await api.post(
      "/admin/customers/" + customerId + "/wallet/credits",
      credit,
    ),
  );
}

export async function getMerchants(params) {
  return getData(await api.get("/admin/merchants", { params }));
}

export async function createMerchant(merchant) {
  return getData(await api.post("/admin/merchants", merchant));
}

export async function getTransactions(params) {
  return getData(await api.get("/admin/transactions", { params }));
}

export async function updateTransactionStatus(transactionId, status) {
  return getData(
    await api.patch("/admin/transactions/" + transactionId, { status }),
  );
}

export async function getLedgerEntries(params) {
  return getData(await api.get("/admin/ledger", { params }));
}

export async function getSettlementBatches(params) {
  return getData(await api.get("/admin/settlements", { params }));
}

export async function processSettlementBatches() {
  return getData(await api.post("/admin/settlements"));
}

export async function getReconciliationHistory(params) {
  return getData(await api.get("/admin/reconciliation", { params }));
}

export async function runReconciliation() {
  return getData(await api.post("/admin/reconciliation"));
}
