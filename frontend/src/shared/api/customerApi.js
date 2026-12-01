import { api, getData } from "./client";

export async function getCustomerTransactions(params) {
  return getData(await api.get("/customer/transactions", { params }));
}

export async function getCustomerPaymentOptions() {
  const [merchantResponse, walletResponse] = await Promise.all([
    api.get("/merchants"),
    api.get("/customer/wallet"),
  ]);
  return {
    merchants: getData(merchantResponse),
    wallet: getData(walletResponse),
  };
}

export async function createCustomerPayment(payment) {
  return getData(await api.post("/customer/payments", payment));
}
