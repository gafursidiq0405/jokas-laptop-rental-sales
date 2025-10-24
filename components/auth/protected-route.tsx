"use client";

import { useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { User } from '@/lib/api-types';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface ProtectedRouteProps {
  children: ReactNode;
  requireRole?: User['role'];
  requireBusiness?: boolean;
  fallback?: ReactNode;
}

export function ProtectedRoute({
  children,
  requireRole,
  requireBusiness = true,
  fallback
}: ProtectedRouteProps) {
  const {
    isAuthenticated,
    isLoading,
    user,
    hasRole,
    getBusinessSlug,
    redirectToLogin
  } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    // If not authenticated, redirect to login
    if (!isAuthenticated) {
      redirectToLogin();
      return;
    }

    // Check role requirements if specified
    if (requireRole && !hasRole(requireRole)) {
      router.push('/unauthorized');
      return;
    }

    // Check business requirements
    if (requireBusiness) {
      const businessSlug = getBusinessSlug();
      if (!businessSlug && !hasRole('super_admin')) {
        // User is not associated with any business and is not super admin
        router.push('/no-business');
        return;
      }
    }
  }, [isAuthenticated, isLoading, user, requireRole, requireBusiness, hasRole, getBusinessSlug, router, redirectToLogin]);

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Show fallback if provided and user doesn't have access
  if (!isAuthenticated || (requireRole && !hasRole(requireRole)) || (requireBusiness && !getBusinessSlug() && !hasRole('super_admin'))) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {requireRole && !hasRole(requireRole)
                ? `You don't have permission to access this page. Required role: ${requireRole}.`
                : requireBusiness && !getBusinessSlug() && !hasRole('super_admin')
                ? "You need to be associated with a business to access this page."
                : "Access denied. Please sign in to continue."}
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

// Hook for checking route permissions
export function useRoutePermissions() {
  const { isAuthenticated, isLoading, user, hasRole, getBusinessSlug } = useAuth();
  const router = useRouter();

  const canAccessRoute = (requiredRole?: User['role'], requireBusiness = true): boolean => {
    if (isLoading) return false;
    if (!isAuthenticated) return false;
    if (requiredRole && !hasRole(requiredRole)) return false;
    if (requireBusiness && !getBusinessSlug() && !hasRole('super_admin')) return false;
    return true;
  };

  const requirePermission = (requiredRole?: User['role'], requireBusiness = true): boolean => {
    if (!canAccessRoute(requiredRole, requireBusiness)) {
      if (!isAuthenticated) {
        redirectToLogin();
      } else {
        router.push('/unauthorized');
      }
      return false;
    }
    return true;
  };

  return {
    canAccessRoute,
    requirePermission,
    isOwner: hasRole('owner'),
    isCashier: hasRole('cashier'),
    isSuperAdmin: hasRole('super_admin'),
    hasBusiness: !!getBusinessSlug(),
  };
}