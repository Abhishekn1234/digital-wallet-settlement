import { api, getData } from "./client";

export async function getDashboard() {
  return getData(await api.get("/dashboard"));
}
