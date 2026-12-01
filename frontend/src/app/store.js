import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/state/authSlice";

const sessionKey = "wallet-session";

function readSession() {
  try {
    const session = JSON.parse(localStorage.getItem(sessionKey) || "null");
    return session?.token && session?.user?.role ? session : null;
  } catch {
    localStorage.removeItem(sessionKey);
    return null;
  }
}

export const store = configureStore({
  reducer: { auth: authReducer },
  preloadedState: { auth: { session: readSession() } },
});

store.subscribe(() => {
  const session = store.getState().auth.session;
  if (session) localStorage.setItem(sessionKey, JSON.stringify(session));
  else localStorage.removeItem(sessionKey);
});
