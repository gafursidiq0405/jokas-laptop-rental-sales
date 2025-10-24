"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Business } from '@/lib/api-types';
import { apiClient } from '@/lib/api-client';
import { useAuth } from './auth-context';

interface BusinessContextType {
  business: Business | null;
  businessSlug: string | null;
  isLoading: boolean;
  error: string | null;
  isValidBusiness: boolean;
  refreshBusiness: () => Promise<void>;
  switchBusiness: (slug: string) => Promise<void>;
  clearBusiness: () => void;
}

const BusinessContext = createContext<BusinessContextType | undefined>(undefined);

interface BusinessProviderProps {
  children: ReactNode;
  initialSlug?: string;
}

export function BusinessProvider({ children, initialSlug }: BusinessProviderProps) {
  const { user, isAuthenticated, isSuperAdmin } = useAuth();
  const [business, setBusiness] = useState<Business | null>(null);
  const [businessSlug, setBusinessSlug] = useState<string | null>(initialSlug || null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isValidBusiness, setIsValidBusiness] = useState(false);

  // Extract business slug from URL on mount and route changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const pathSegments = window.location.pathname.split('/').filter(Boolean);
      const urlSlug = pathSegments[0];

      // Check if first path segment is a business slug (not public routes)
      const publicRoutes = ['sign-in', 'sign-up', 'admin', 'unauthorized', 'no-business'];
      if (urlSlug && !publicRoutes.includes(urlSlug) && !urlSlug.startsWith('_')) {
        setBusinessSlug(urlSlug);
      } else if (!urlSlug) {
        setBusinessSlug(null);
      }
    }
  }, []);

  // Fetch business data when slug changes
  useEffect(() => {
    const fetchBusiness = async () => {
      if (!businessSlug) {
        setBusiness(null);
        setIsValidBusiness(false);
        setIsLoading(false);
        return;
      }

      // Don't fetch if user is not authenticated and we're not on a public route
      if (!isAuthenticated) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        // For super admins, they can access any business
        // For other users, verify they have access to this business
        const userBusinessSlug = user?.business?.slug;

        if (!isSuperAdmin && userBusinessSlug && userBusinessSlug !== businessSlug) {
          throw new Error('You do not have access to this business');
        }

        const businessData = await apiClient.getBusinessBySlug(businessSlug);
        setBusiness(businessData);
        setIsValidBusiness(true);
      } catch (err: any) {
        setError(err.message || 'Business not found');
        setIsValidBusiness(false);
        setBusiness(null);

        // Clear business slug from context if business doesn't exist
        if (err.message?.includes('not found') || err.status === 404) {
          setBusinessSlug(null);
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchBusiness();
  }, [businessSlug, user, isAuthenticated, isSuperAdmin]);

  // Watch for route changes
  useEffect(() => {
    const handleRouteChange = () => {
      if (typeof window !== 'undefined') {
        const pathSegments = window.location.pathname.split('/').filter(Boolean);
        const urlSlug = pathSegments[0];

        const publicRoutes = ['sign-in', 'sign-up', 'admin', 'unauthorized', 'no-business'];
        if (urlSlug && !publicRoutes.includes(urlSlug) && !urlSlug.startsWith('_')) {
          if (urlSlug !== businessSlug) {
            setBusinessSlug(urlSlug);
          }
        } else if (!urlSlug && businessSlug) {
          setBusinessSlug(null);
        }
      }
    };

    // Listen for popstate events (browser back/forward)
    window.addEventListener('popstate', handleRouteChange);

    // Override pushState and replaceState to catch programmatic navigation
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;

    history.pushState = function(state: any, title: string, url?: string | URL | null) {
      const result = originalPushState.call(this, state, title, url);
      handleRouteChange();
      return result;
    };

    history.replaceState = function(state: any, title: string, url?: string | URL | null) {
      const result = originalReplaceState.call(this, state, title, url);
      handleRouteChange();
      return result;
    };

    return () => {
      window.removeEventListener('popstate', handleRouteChange);
      history.pushState = originalPushState;
      history.replaceState = originalReplaceState;
    };
  }, [businessSlug]);

  const refreshBusiness = async () => {
    if (!businessSlug) return;

    setIsLoading(true);
    setError(null);

    try {
      const businessData = await apiClient.getBusinessBySlug(businessSlug);
      setBusiness(businessData);
      setIsValidBusiness(true);
    } catch (err: any) {
      setError(err.message || 'Failed to refresh business data');
      setIsValidBusiness(false);
    } finally {
      setIsLoading(false);
    }
  };

  const switchBusiness = async (slug: string) => {
    if (!slug) return;

    // Validate user can switch to this business
    const userBusinessSlug = user?.business?.slug;
    if (!isSuperAdmin && userBusinessSlug && userBusinessSlug !== slug) {
      throw new Error('You do not have access to this business');
    }

    // Navigate to the new business
    const currentPath = window.location.pathname;
    const pathSegments = currentPath.split('/').filter(Boolean);

    // Replace the business slug in the URL
    if (pathSegments.length > 0) {
      pathSegments[0] = slug;
      const newPath = '/' + pathSegments.join('/');
      window.location.href = newPath;
    } else {
      window.location.href = `/${slug}/dashboard`;
    }
  };

  const clearBusiness = () => {
    setBusiness(null);
    setBusinessSlug(null);
    setIsValidBusiness(false);
    setError(null);
  };

  const value: BusinessContextType = {
    business,
    businessSlug,
    isLoading,
    error,
    isValidBusiness,
    refreshBusiness,
    switchBusiness,
    clearBusiness,
  };

  return (
    <BusinessContext.Provider value={value}>
      {children}
    </BusinessContext.Provider>
  );
}

// Custom hook to use the business context
export function useBusiness() {
  const context = useContext(BusinessContext);
  if (context === undefined) {
    throw new Error('useBusiness must be used within a BusinessProvider');
  }
  return context;
}

// Hook for business-specific data fetching
export function useBusinessQuery<T>(
  queryKey: string[],
  queryFn: (business: Business, businessSlug: string) => Promise<T>,
  options: {
    enabled?: boolean;
    retry?: number;
    staleTime?: number;
  } = {}
) {
  const { business, businessSlug, isLoading, isValidBusiness } = useBusiness();
  const [data, setData] = useState<T | null>(null);
  const [queryLoading, setQueryLoading] = useState(false);
  const [queryError, setQueryError] = useState<string | null>(null);

  const {
    enabled = true,
    retry = 3,
    staleTime = 5 * 60 * 1000, // 5 minutes
  } = options;

  useEffect(() => {
    if (!business || !businessSlug || !isValidBusiness || !enabled) {
      setData(null);
      return;
    }

    let attempt = 0;
    const executeQuery = async () => {
      setQueryLoading(true);
      setQueryError(null);

      try {
        const result = await queryFn(business, businessSlug);
        setData(result);
      } catch (err: any) {
        setQueryError(err.message || 'Query failed');

        // Retry logic
        if (attempt < retry) {
          attempt++;
          setTimeout(executeQuery, 1000 * attempt);
        }
      } finally {
        setQueryLoading(false);
      }
    };

    executeQuery();
  }, [business, businessSlug, isValidBusiness, enabled, retry, ...queryKey]);

  // Cache invalidation based on staleTime
  useEffect(() => {
    if (!data) return;

    const timeout = setTimeout(() => {
      setData(null); // Clear cache after staleTime
    }, staleTime);

    return () => clearTimeout(timeout);
  }, [data, staleTime]);

  return {
    data,
    isLoading: isLoading || queryLoading,
    error: queryError,
    refetch: () => {
      setData(null); // Trigger refetch
    },
  };
}

// Higher-order component for business-protected routes
export function withBusiness<P extends object>(
  Component: React.ComponentType<P>,
  options?: {
    requireActive?: boolean;
    fallback?: ReactNode;
  }
) {
  return function BusinessProtectedComponent(props: P) {
    const { business, isLoading, isValidBusiness, error } = useBusiness();
    const router = useRouter();

    useEffect(() => {
      if (!isLoading) {
        if (!isValidBusiness) {
          router.push('/unauthorized');
          return;
        }

        if (options?.requireActive && business && !business.is_active) {
          router.push('/business-inactive');
          return;
        }
      }
    }, [isLoading, isValidBusiness, business, router]);

    if (isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      );
    }

    if (!isValidBusiness) {
      return null; // Will redirect
    }

    if (options?.requireActive && business && !business.is_active) {
      return null; // Will redirect
    }

    return <Component {...props} />;
  };
}

// Import useRouter for the HOC
import { useRouter } from 'next/navigation';