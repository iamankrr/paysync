import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { DashboardLayout } from "./components/layout/DashboardLayout";
import PublicLayout from "./components/layout/PublicLayout";
const Home = lazy(() => import("./pages/public/Home"));
import { userNavItems } from "./components/layout/navItems";
const Login = lazy(() => import("./pages/auth/Login"));
const Signup = lazy(() => import("./pages/auth/Signup"));
const ComingSoon = lazy(() => import("./pages/common/ComingSoon"));
const Analytics = lazy(() => import("./pages/user/Analytics"));
const BudgetManager = lazy(() => import("./pages/user/BudgetManager"));
const Dashboard = lazy(() => import("./pages/user/Dashboard"));
const Expenses = lazy(() => import("./pages/user/Expenses"));
const GroupDetail = lazy(() => import("./pages/user/GroupDetail"));
const Groups = lazy(() => import("./pages/user/Groups"));
const ReceiveMoney = lazy(() => import("./pages/user/ReceiveMoney"));
const SendMoney = lazy(() => import("./pages/user/SendMoney"));
const Transactions = lazy(() => import("./pages/user/Transactions"));
const Wallet = lazy(() => import("./pages/user/Wallet"));
const AiAssistant = lazy(() => import("./pages/user/AiAssistant"));
const ScheduledPayments = lazy(() => import("./pages/user/ScheduledPayments"));
const Subscriptions = lazy(() => import("./pages/user/Subscriptions"));
const MerchantOnboarding = lazy(() => import("./pages/merchant/MerchantOnboarding"));
const MerchantDashboard = lazy(() => import("./pages/merchant/MerchantDashboard"));
const QrCodes = lazy(() => import("./pages/merchant/QrCodes"));
const PaymentLinks = lazy(() => import("./pages/merchant/PaymentLinks"));
const Settlements = lazy(() => import("./pages/merchant/Settlements"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const UserManagement = lazy(() => import("./pages/admin/UserManagement"));
const MerchantManagement = lazy(() => import("./pages/admin/MerchantManagement"));
const TransactionMonitor = lazy(() => import("./pages/admin/TransactionMonitor"));
const AuditLog = lazy(() => import("./pages/admin/AuditLog"));
import { GuestRoute, ProtectedRoute } from "./routes/guards";
const PaymentRequests = lazy(() => import("./pages/user/PaymentRequests"));
const Settings = lazy(() => import("./pages/user/Settings"));
const Notifications = lazy(() => import("./pages/user/Notifications"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/auth/ResetPassword"));
const InfoPage = lazy(() => import("./pages/public/InfoPage"));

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
    <Suspense fallback={<p>Loading...</p>}>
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
    </Suspense>
  );
}

export default App;
