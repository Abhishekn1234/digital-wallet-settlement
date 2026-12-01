import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "../features/auth/state/useAuth";
import DashboardPage from "../features/dashboard/DashboardPage";
import LoginPage from "../features/auth/pages/LoginPage";
import CustomerPaymentsPage from "../features/customer/pages/PaymentsPage";
import CustomerTransactionsPage from "../features/customer/pages/TransactionsPage";
import MerchantPaymentsPage from "../features/merchant/pages/PaymentsPage";
import MerchantSettlementsPage from "../features/merchant/pages/SettlementsPage";
import CustomersPage from "../features/admin/pages/CustomersPage";
import MerchantsPage from "../features/admin/pages/MerchantsPage";
import AdminTransactionsPage from "../features/admin/pages/TransactionsPage";
import LedgerPage from "../features/admin/pages/LedgerPage";
import AdminSettlementsPage from "../features/admin/pages/SettlementsPage";
import ReconciliationPage from "../features/admin/pages/ReconciliationPage";
import PortalLayout from "../shared/components/PortalLayout";
import { ProtectedRoute } from "../shared/components/ProtectedRoute";
import "../styles/app.css";

const landingPath = {
  CUSTOMER: "/customer/dashboard",
  MERCHANT: "/merchant/dashboard",
  ADMIN: "/admin/dashboard",
};

function HomeRedirect() {
  const { session } = useAuth();
  return (
    <Navigate
      to={session ? landingPath[session.user.role] : "/login"}
      replace
    />
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute roles={["CUSTOMER"]} />}>
        <Route path="/customer" element={<PortalLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="payments" element={<CustomerPaymentsPage />} />
          <Route path="transactions" element={<CustomerTransactionsPage />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute roles={["MERCHANT"]} />}>
        <Route path="/merchant" element={<PortalLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="payments" element={<MerchantPaymentsPage />} />
          <Route path="settlements" element={<MerchantSettlementsPage />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute roles={["ADMIN"]} />}>
        <Route path="/admin" element={<PortalLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="merchants" element={<MerchantsPage />} />
          <Route path="transactions" element={<AdminTransactionsPage />} />
          <Route path="ledger" element={<LedgerPage />} />
          <Route path="settlements" element={<AdminSettlementsPage />} />
          <Route path="reconciliation" element={<ReconciliationPage />} />
        </Route>
      </Route>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
