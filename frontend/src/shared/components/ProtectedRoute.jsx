import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../features/auth/state/useAuth";

export function ProtectedRoute({ roles }) {
  const { session } = useAuth();
  const location = useLocation();
  if (!session)
    return <Navigate to="/login" replace state={{ from: location }} />;
  if (roles && !roles.includes(session.user.role)) {
    const landing = {
      CUSTOMER: "/customer/dashboard",
      MERCHANT: "/merchant/dashboard",
      ADMIN: "/admin/dashboard",
    }[session.user.role];
    return <Navigate to={landing} replace />;
  }
  return <Outlet />;
}
