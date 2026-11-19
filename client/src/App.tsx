import { Navigate, Route, Routes } from "react-router-dom";
import { DashboardLayout } from "./components/layout/DashboardLayout";
import { userNavItems } from "./components/layout/navItems";
import Login from "./pages/auth/Login";
import Signup from "./pages/auth/Signup";
import ComingSoon from "./pages/common/ComingSoon";
import Dashboard from "./pages/user/Dashboard";
import { GuestRoute, ProtectedRoute } from "./routes/guards";

function App() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          {userNavItems
            .filter((item) => item.path !== "/dashboard")
            .map((item) => (
              <Route key={item.path} path={item.path} element={<ComingSoon />} />
            ))}
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;
