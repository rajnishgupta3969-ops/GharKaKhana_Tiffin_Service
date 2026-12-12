import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedCustomerRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center text-sm text-[#77736b]">
        Loading your Ghar Ka Khana account...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export function ProtectedAdminRoute({ children }) {
  const { user, isAdmin, loading } = useAuth();
  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center text-sm text-[#77736b]">
        Verifying admin session...
      </div>
    );
  }
  if (!user || !isAdmin) return <Navigate to="/admin/login" replace />;
  return children;
}
