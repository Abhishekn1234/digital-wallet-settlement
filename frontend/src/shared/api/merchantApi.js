import { api, getData } from "./client";

export async function getIncomingPayments(params) {
  return getData(await api.get("/merchant/transactions", { params }));
}

export async function getMerchantSettlements(params) {
  return getData(await api.get("/merchant/settlements", { params }));
}
