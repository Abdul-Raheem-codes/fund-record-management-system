import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useEffect } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { seedDefaults } from "./firebase/seed";
import AdminMemberView from "./pages/admin/AdminMemberView";
// Pages
import LoginPage from "./pages/LoginPage";
import UserDashboard from "./pages/user/UserDashboard";
import MemberDetail from "./pages/user/MemberDetail";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminMembers from "./pages/admin/AdminMembers";
import AdminRecords from "./pages/admin/AdminRecords";
import AdminLoans from "./pages/admin/AdminLoans";
import AdminSettings from "./pages/admin/AdminSettings";

function ProtectedRoute({ children, role }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  const { user } = useAuth();

  useEffect(() => {
    seedDefaults();
  }, []);

  return (
    <Routes>
      <Route
        path="/"
        element={
          user ? (
            <Navigate to={user.role === "admin" ? "/admin" : "/user"} replace />
          ) : (
            <LoginPage />
          )
        }
      />

      {/* User Routes */}
      <Route
        path="/user"
        element={
          <ProtectedRoute role="user">
            <UserDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user/member/:id"
        element={
          <ProtectedRoute role="user">
            <MemberDetail />
          </ProtectedRoute>
        }
      />

      {/* Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute role="admin">
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/members"
        element={
          <ProtectedRoute role="admin">
            <AdminMembers />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/records"
        element={
          <ProtectedRoute role="admin">
            <AdminRecords />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/loans"
        element={
          <ProtectedRoute role="admin">
            <AdminLoans />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute role="admin">
            <AdminSettings />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
      <Route
        path="/admin/memberview"
        element={
          <ProtectedRoute role="admin">
            <AdminMemberView />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
