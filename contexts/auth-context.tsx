"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { authService } from '@/lib/auth-service';
import { User } from '@/lib/api-types';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, businessSlug?: string) => Promise<void>;
  register: (userData: any) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasRole: (role: User['role']) => boolean;
  isOwner: () => boolean;
  isCashier: () => boolean;
  isSuperAdmin: () => boolean;
  canAccessAdminPanel: () => boolean;
  getBusinessSlug: () => string | null;
  getBusinessId: () => number | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!user;

  // Initialize auth state on mount
  useEffect(() => {
    const initAuth = async () => {
      try {
        // Check if user is already authenticated
        if (authService.isAuthenticated()) {
          const currentUser = authService.getUser();
          if (currentUser) {
            setUser(currentUser);
          } else {
            // Token exists but no user data, try to fetch current user
            await refreshUser();
          }
        }
      } catch (error) {
        console.error('Auth initialization failed:', error);
        // Clear any invalid auth data
        await authService.logout();
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();

    // Set up auth state listener
    const unsubscribe = authService.onAuthChange((user) => {
      setUser(user);
    });

    return unsubscribe;
  }, []);

  // Handle initial auth routing
  useEffect(() => {
    if (!isLoading) {
      authService.handleInitialAuth();
    }
  }, [isLoading]);

  const login = async (email: string, password: string, businessSlug?: string) => {
    setIsLoading(true);
    try {
      await authService.login({ email, password, business_slug: businessSlug });
      // User state will be updated by the auth service listener
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData: any) => {
    setIsLoading(true);
    try {
      await authService.register(userData);
      // User state will be updated by the auth service listener
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await authService.logout();
      // User state will be updated by the auth service listener
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshUser = async () => {
    try {
      await authService.getCurrentUser();
      // User state will be updated by the auth service listener
    } catch (error) {
      console.error('Failed to refresh user:', error);
      throw error;
    }
  };

  const hasRole = (role: User['role']): boolean => {
    return authService.hasRole(role);
  };

  const isOwner = (): boolean => {
    return authService.isOwner();
  };

  const isCashier = (): boolean => {
    return authService.isCashier();
  };

  const isSuperAdmin = (): boolean => {
    return authService.isSuperAdmin();
  };

  const canAccessAdminPanel = (): boolean => {
    return authService.canAccessAdminPanel();
  };

  const getBusinessSlug = (): string | null => {
    return authService.getBusinessSlug();
  };

  const getBusinessId = (): number | null => {
    return authService.getBusinessId();
  };

  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    login,
    register,
    logout,
    refreshUser,
    hasRole,
    isOwner,
    isCashier,
    isSuperAdmin,
    canAccessAdminPanel,
    getBusinessSlug,
    getBusinessId,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook to use the auth context
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Higher-order component for protecting routes
export function withAuth<P extends object>(
  Component: React.ComponentType<P>,
  options?: {
    requireRole?: User['role'];
    redirectTo?: string;
  }
) {
  return function AuthenticatedComponent(props: P) {
    const { isAuthenticated, isLoading, user, hasRole } = useAuth();
    const router = useRouter();

    useEffect(() => {
      if (!isLoading) {
        if (!isAuthenticated) {
          // Redirect to login with return URL
          const returnUrl = encodeURIComponent(window.location.pathname + window.location.search);
          router.push(`/sign-in?redirect=${returnUrl}`);
          return;
        }

        // Check role requirements if specified
        if (options?.requireRole && !hasRole(options.requireRole)) {
          router.push('/unauthorized');
          return;
        }
      }
    }, [isAuthenticated, isLoading, user, hasRole, router]);

    if (isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      );
    }

    if (!isAuthenticated) {
      return null; // Will redirect
    }

    if (options?.requireRole && !hasRole(options.requireRole)) {
      return null; // Will redirect
    }

    return <Component {...props} />;
  };
}

// Import useRouter for the HOC
import { useRouter } from 'next/navigation';