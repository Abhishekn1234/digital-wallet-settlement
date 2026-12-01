import { api, getData } from "./client";

export async function loginRequest(credentials) {
  return getData(await api.post("/auth/login", credentials));
}

export async function registerCustomerRequest(details) {
  return getData(await api.post("/auth/register", details));
}
