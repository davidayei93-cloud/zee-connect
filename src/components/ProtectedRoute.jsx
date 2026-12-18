import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Card, Button } from './ui/Primitives';

export default function ProtectedRoute({ allowedRoles, requireAdmin = false, children }) {
  const { firebaseUser, userDoc, isAdmin, authReady, profileLoading, logout } = useAuth();

  if (!authReady || profileLoading) {
    return (
      <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center p-6">
        <div className="text-sm text-[#687386]">Loading account workspace...</div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <Navigate to="/login" replace />;
  }

  if (!firebaseUser.emailVerified) {
    return <Navigate to="/verify-email" replace />;
  }

  if (userDoc?.accountStatus === 'suspended') {
    return (
      <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center p-6">
        <Card className="max-w-md w-full space-y-4">
          <h1 className="text-xl font-bold text-[#172B45]">Account Suspended</h1>
          <p className="text-sm text-[#687386]">
            Your Zee Connect account is currently suspended by platform administration. Please contact support if you believe this is in error.
          </p>
          <Button variant="secondary" onClick={logout}>
            Sign Out
          </Button>
        </Card>
      </div>
    );
  }

  if (requireAdmin) {
    if (!isAdmin) {
      return <Navigate to="/" replace />;
    }
    return children;
  }

  if (allowedRoles?.includes('admin') && isAdmin) {
    return children;
  }

  if (!userDoc || !userDoc.onboardingCompleted) {
    return <Navigate to="/onboarding" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(userDoc.role)) {
    if (isAdmin) return <Navigate to="/dashboard/admin" replace />;
    return <Navigate to={`/dashboard/${userDoc.role}`} replace />;
  }

  return children;
}
