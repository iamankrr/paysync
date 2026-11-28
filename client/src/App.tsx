import { Navigate, Route, Routes } from "react-router-dom";
import { DashboardLayout } from "./components/layout/DashboardLayout";
import PublicLayout from "./components/layout/PublicLayout";
import Home from "./pages/public/Home";
import { userNavItems } from "./components/layout/navItems";
import Login from "./pages/auth/Login";
import Signup from "./pages/auth/Signup";
import ComingSoon from "./pages/common/ComingSoon";
import Analytics from "./pages/user/Analytics";
import BudgetManager from "./pages/user/BudgetManager";
import Dashboard from "./pages/user/Dashboard";
import Expenses from "./pages/user/Expenses";
import GroupDetail from "./pages/user/GroupDetail";
import Groups from "./pages/user/Groups";
import ReceiveMoney from "./pages/user/ReceiveMoney";
import SendMoney from "./pages/user/SendMoney";
import Transactions from "./pages/user/Transactions";
import Wallet from "./pages/user/Wallet";
import AiAssistant from "./pages/user/AiAssistant";
import ScheduledPayments from "./pages/user/ScheduledPayments";
import Subscriptions from "./pages/user/Subscriptions";
import MerchantOnboarding from "./pages/merchant/MerchantOnboarding";
import MerchantDashboard from "./pages/merchant/MerchantDashboard";
import QrCodes from "./pages/merchant/QrCodes";
import PaymentLinks from "./pages/merchant/PaymentLinks";
import Settlements from "./pages/merchant/Settlements";
import AdminDashboard from "./pages/admin/AdminDashboard";
import UserManagement from "./pages/admin/UserManagement";
import MerchantManagement from "./pages/admin/MerchantManagement";
import TransactionMonitor from "./pages/admin/TransactionMonitor";
import AuditLog from "./pages/admin/AuditLog";
import { GuestRoute, ProtectedRoute } from "./routes/guards";
import PaymentRequests from "./pages/user/PaymentRequests";
import Settings from "./pages/user/Settings";
import Notifications from "./pages/user/Notifications";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import InfoPage from "./pages/public/InfoPage";

// Jin pages ka asli kaam ho chuka hai, unko ComingSoon se alag rakhte hain
const implemented = new Set([
  "/dashboard",
  "/wallet",
  "/send",
  "/receive", "/requests", "/settings", "/notifications",
  "/transactions",
  "/expenses",
  "/split",
  "/groups",
  "/analytics",
  "/budget",
  "/subscriptions",
  "/ai-assistant",
  "/scheduled",
]);

function App() {
  return (
    <Routes>
      {/* Public Marketing Website */}
      <Route element={<PublicLayout />}>
          <Route path="/info/:slug" element={<InfoPage />} />
        <Route path="/" element={<Home />} />
        <Route path="/features" element={<Home />} />
        <Route path="/resources" element={<Home />} />
      </Route>

      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/wallet" element={<Wallet />} />
          <Route path="/send" element={<SendMoney />} />
          <Route path="/receive" element={<ReceiveMoney />} />
          <Route path="/requests" element={<PaymentRequests />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/expenses" element={<Expenses />} />
          <Route path="/split" element={<Navigate to="/groups" replace />} />
          <Route path="/groups" element={<Groups />} />
          <Route path="/groups/:id" element={<GroupDetail />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/budget" element={<BudgetManager />} />
          <Route path="/subscriptions" element={<Subscriptions />} />
          <Route path="/ai-assistant" element={<AiAssistant />} />
          <Route path="/scheduled" element={<ScheduledPayments />} />
          <Route path="/merchant/onboarding" element={<MerchantOnboarding />} />
          <Route path="/merchant/dashboard" element={<MerchantDashboard />} />
          <Route path="/merchant/qr-codes" element={<QrCodes />} />
          <Route path="/merchant/payment-links" element={<PaymentLinks />} />
          <Route path="/merchant/settlements" element={<Settlements />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<UserManagement />} />
          <Route path="/admin/merchants" element={<MerchantManagement />} />
          <Route path="/admin/transactions" element={<TransactionMonitor />} />
          <Route path="/admin/audit" element={<AuditLog />} />
          {userNavItems
            .filter((item) => !implemented.has(item.path))
            .map((item) => (
              <Route key={item.path} path={item.path} element={<ComingSoon />} />
            ))}
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
