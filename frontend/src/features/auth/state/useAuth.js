import { useDispatch, useSelector } from "react-redux";
import {
  loginRequest,
  registerCustomerRequest,
} from "../../../shared/api/authApi";
import { clearSession, setSession } from "./authSlice";

export function useAuth() {
  const dispatch = useDispatch();
  const session = useSelector((state) => state.auth.session);

  return {
    session,
    user: session?.user || null,
    async login(credentials) {
      const nextSession = await loginRequest(credentials);
      dispatch(setSession(nextSession));
      return nextSession;
    },
    async registerCustomer(details) {
      const registration = await registerCustomerRequest(details);
      const nextSession = {
        token: registration.token,
        user: registration.user,
      };
      dispatch(setSession(nextSession));
      return nextSession;
    },
    logout() {
      dispatch(clearSession());
    },
  };
}
