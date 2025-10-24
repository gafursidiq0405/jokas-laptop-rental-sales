import { apiClient } from './api-client';
import { User, LoginRequest, RegisterRequest, AuthResponse } from './api-types';

export class AuthService {
  private user: User | null = null;
  private listeners: ((user: User | null) => void)[] = [];

  constructor() {
    this.initializeUser();
  }

  private initializeUser() {
    if (typeof window === 'undefined') return;

    try {
      const storedUser = localStorage.getItem('jokas_user');
      if (storedUser) {
        this.user = JSON.parse(storedUser);
      }
    } catch (error) {
      console.error('Failed to parse stored user data:', error);
      this.clearStoredUser();
    }
  }

  private storeUser(user: User) {
    if (typeof window === 'undefined') return;

    try {
      localStorage.setItem('jokas_user', JSON.stringify(user));
    } catch (error) {
      console.error('Failed to store user data:', error);
    }
  }

  private clearStoredUser() {
    if (typeof window === 'undefined') return;

    localStorage.removeItem('jokas_access_token');
    localStorage.removeItem('jokas_refresh_token');
    localStorage.removeItem('jokas_user');
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener(this.user));
  }

  // Public authentication methods
  async login(credentials: LoginRequest): Promise<AuthResponse> {
    try {
      const authResponse = await apiClient.login(credentials);
      this.user = authResponse.user;
      this.storeUser(this.user);
      this.notifyListeners();
      return authResponse;
    } catch (error) {
      this.clearStoredUser();
      throw error;
    }
  }

  async register(userData: RegisterRequest): Promise<AuthResponse> {
    try {
      const authResponse = await apiClient.register(userData);
      this.user = authResponse.user;
      this.storeUser(this.user);
      this.notifyListeners();
      return authResponse;
    } catch (error) {
      this.clearStoredUser();
      throw error;
    }
  }

  async logout(): Promise<void> {
    try {
      await apiClient.logout();
    } catch (error) {
      console.error('Logout request failed:', error);
    } finally {
      this.user = null;
      this.clearStoredUser();
      this.notifyListeners();
    }
  }

  async getCurrentUser(): Promise<User> {
    try {
      const user = await apiClient.getCurrentUser();
      this.user = user;
      this.storeUser(this.user);
      this.notifyListeners();
      return user;
    } catch (error) {
      this.user = null;
      this.clearStoredUser();
      this.notifyListeners();
      throw error;
    }
  }

  async refreshToken(): Promise<AuthResponse> {
    try {
      const authResponse = await apiClient.refreshToken();
      this.user = authResponse.user;
      this.storeUser(this.user);
      this.notifyListeners();
      return authResponse;
    } catch (error) {
      this.user = null;
      this.clearStoredUser();
      this.notifyListeners();
      throw error;
    }
  }

  // State management methods
  getUser(): User | null {
    return this.user;
  }

  isAuthenticated(): boolean {
    return !!this.user;
  }

  hasRole(role: User['role']): boolean {
    return this.user?.role === role;
  }

  isOwner(): boolean {
    return this.hasRole('owner');
  }

  isCashier(): boolean {
    return this.hasRole('cashier');
  }

  isSuperAdmin(): boolean {
    return this.hasRole('super_admin');
  }

  canAccessAdminPanel(): boolean {
    return this.isOwner() || this.isCashier() || this.isSuperAdmin();
  }

  getBusinessSlug(): string | null {
    return this.user?.business?.slug || null;
  }

  getBusinessId(): number | null {
    return this.user?.business?.id || null;
  }

  // Event listener methods
  onAuthChange(listener: (user: User | null) => void): () => void {
    this.listeners.push(listener);
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  // Utility methods
  redirectToLogin(): void {
    if (typeof window !== 'undefined') {
      const currentPath = window.location.pathname;
      if (currentPath !== '/sign-in') {
        window.location.href = `/sign-in${currentPath !== '/' ? `?redirect=${encodeURIComponent(currentPath)}` : ''}`;
      }
    }
  }

  redirectToDashboard(): void {
    if (typeof window !== 'undefined' && this.user) {
      const businessSlug = this.getBusinessSlug();
      if (businessSlug) {
        window.location.href = `/${businessSlug}/dashboard`;
      } else if (this.isSuperAdmin()) {
        window.location.href = '/admin/dashboard';
      } else {
        window.location.href = '/';
      }
    }
  }

  // Check if user needs to be redirected based on current path
  handleInitialAuth(): void {
    if (typeof window === 'undefined') return;

    const currentPath = window.location.pathname;
    const pathParts = currentPath.split('/').filter(Boolean);

    // Public routes that don't require authentication
    const publicRoutes = ['sign-in', 'sign-up', ''];
    const isPublicRoute = pathParts.length === 0 || publicRoutes.includes(pathParts[0]);

    if (!this.isAuthenticated() && !isPublicRoute) {
      this.redirectToLogin();
      return;
    }

    if (this.isAuthenticated() && isPublicRoute) {
      this.redirectToDashboard();
      return;
    }

    // Check business slug access for authenticated users
    if (this.isAuthenticated() && !this.isSuperAdmin() && pathParts.length > 0) {
      const businessSlug = pathParts[0];
      const userBusinessSlug = this.getBusinessSlug();

      if (businessSlug !== userBusinessSlug) {
        // User is trying to access a different business
        console.warn(`Access denied: User ${this.user?.id} trying to access business ${businessSlug}`);
        if (userBusinessSlug) {
          window.location.href = `/${userBusinessSlug}/dashboard`;
        } else {
          this.redirectToLogin();
        }
      }
    }
  }
}

// Create and export singleton instance
export const authService = new AuthService();

// Export convenience methods
export const {
  login,
  register,
  logout,
  getCurrentUser,
  refreshToken,
  getUser,
  isAuthenticated,
  hasRole,
  isOwner,
  isCashier,
  isSuperAdmin,
  canAccessAdminPanel,
  getBusinessSlug,
  getBusinessId,
  onAuthChange,
  redirectToLogin,
  redirectToDashboard,
  handleInitialAuth,
} = authService;

// React hook for using auth state
export function useAuth() {
  const [user, setUser] = React.useState<User | null>(authService.getUser());

  React.useEffect(() => {
    return authService.onAuthChange(setUser);
  }, []);

  return {
    user,
    isAuthenticated: authService.isAuthenticated(),
    login: authService.login.bind(authService),
    register: authService.register.bind(authService),
    logout: authService.logout.bind(authService),
    getCurrentUser: authService.getCurrentUser.bind(authService),
    hasRole: authService.hasRole.bind(authService),
    isOwner: authService.isOwner(),
    isCashier: authService.isCashier(),
    isSuperAdmin: authService.isSuperAdmin(),
    canAccessAdminPanel: authService.canAccessAdminPanel(),
    getBusinessSlug: authService.getBusinessSlug.bind(authService),
    getBusinessId: authService.getBusinessId.bind(authService),
  };
}

// Import React for the hook
import React from 'react';