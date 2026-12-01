import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { clearSession } from "./authSlice";

export default function AuthSessionListener({ children }) {
  const dispatch = useDispatch();

  useEffect(() => {
    const expire = () => dispatch(clearSession());
    window.addEventListener("auth:expired", expire);
    return () => window.removeEventListener("auth:expired", expire);
  }, [dispatch]);

  return children;
}
