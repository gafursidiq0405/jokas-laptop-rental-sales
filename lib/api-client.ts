import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, AxiosError } from 'axios';
import {
  ApiResponse,
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  Product,
  ProductFilters,
  Rental,
  RentalFilters,
  Sale,
  SaleFilters,
  DashboardMetrics,
  Business,
  User,
  WhatsAppMessage
} from './api-types';

// Token storage keys
const ACCESS_TOKEN_KEY = 'jokas_access_token';
const REFRESH_TOKEN_KEY = 'jokas_refresh_token';
const USER_KEY = 'jokas_user';

class ApiClient {
  private client: AxiosInstance;
  private refreshTokenPromise: Promise<string> | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: process.env.NEXT_PUBLIC_LARAVEL_API_URL || 'http://localhost:8000/api',
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor - Add auth token
    this.client.interceptors.request.use(
      (config) => {
        const token = this.getAccessToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }

        // Add business slug to headers if available
        const businessSlug = this.getCurrentBusinessSlug();
        if (businessSlug) {
          config.headers['X-Business-Slug'] = businessSlug;
        }

        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor - Handle errors and token refresh
    this.client.interceptors.response.use(
      (response: AxiosResponse) => {
        return response;
      },
      async (error: AxiosError<ApiResponse>) => {
        const originalRequest = error.config as any;

        // Handle 401 Unauthorized - try to refresh token
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            const newToken = await this.refreshAccessToken();
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return this.client(originalRequest);
          } catch (refreshError) {
            // Refresh failed, logout user
            this.clearAuthData();
            window.location.href = '/sign-in';
            return Promise.reject(refreshError);
          }
        }

        // Handle other API errors
        if (error.response?.data) {
          const apiError = error.response.data;

          // Handle validation errors
          if (error.response.status === 422 && apiError.errors) {
            const errorMessages = Object.values(apiError.errors).flat();
            throw new Error(errorMessages.join(', '));
          }

          // Handle general API errors
          if (apiError.message) {
            throw new Error(apiError.message);
          }
        }

        // Handle network errors
        if (!error.response) {
          throw new Error('Network error. Please check your internet connection.');
        }

        throw error;
      }
    );
  }

  // Token management methods
  private getAccessToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  }

  private getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  private setTokens(accessToken: string, refreshToken?: string) {
    if (typeof window === 'undefined') return;

    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
  }

  private clearAuthData() {
    if (typeof window === 'undefined') return;

    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  private getCurrentBusinessSlug(): string | null {
    if (typeof window === 'undefined') return null;

    // Get business slug from URL path or user data
    const pathParts = window.location.pathname.split('/').filter(Boolean);
    if (pathParts.length > 0 && pathParts[0] !== 'sign-in' && pathParts[0] !== 'sign-up') {
      return pathParts[0];
    }

    // Fallback to user's current business
    const user = this.getCurrentUser();
    return user?.business?.slug || null;
  }

  private getCurrentUser(): User | null {
    if (typeof window === 'undefined') return null;

    const userData = localStorage.getItem(USER_KEY);
    return userData ? JSON.parse(userData) : null;
  }

  private setCurrentUser(user: User) {
    if (typeof window === 'undefined') return;
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  private async refreshAccessToken(): Promise<string> {
    if (this.refreshTokenPromise) {
      return this.refreshTokenPromise;
    }

    this.refreshTokenPromise = new Promise(async (resolve, reject) => {
      try {
        const refreshToken = this.getRefreshToken();
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        const response = await axios.post(
          `${process.env.NEXT_PUBLIC_LARAVEL_API_URL}/auth/refresh`,
          { refresh_token: refreshToken },
          {
            headers: { 'Content-Type': 'application/json' }
          }
        );

        const { data } = response.data;
        this.setTokens(data.token, data.refresh_token);
        resolve(data.token);
      } catch (error) {
        reject(error);
      } finally {
        this.refreshTokenPromise = null;
      }
    });

    return this.refreshTokenPromise;
  }

  // Generic HTTP methods
  private async request<T>(config: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.client.request<ApiResponse<T>>(config);
    return response.data;
  }

  private async get<T>(url: string, params?: any): Promise<ApiResponse<T>> {
    return this.request<T>({ method: 'GET', url, params });
  }

  private async post<T>(url: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>({ method: 'POST', url, data });
  }

  private async put<T>(url: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>({ method: 'PUT', url, data });
  }

  private async patch<T>(url: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>({ method: 'PATCH', url, data });
  }

  private async delete<T>(url: string): Promise<ApiResponse<T>> {
    return this.request<T>({ method: 'DELETE', url });
  }

  // Authentication methods
  async login(credentials: LoginRequest): Promise<AuthResponse> {
    const response = await this.post<AuthResponse>('/auth/login', credentials);

    if (response.success && response.data) {
      const { token, refresh_token, user } = response.data;
      this.setTokens(token, refresh_token);
      this.setCurrentUser(user);
    }

    return response.data!;
  }

  async register(userData: RegisterRequest): Promise<AuthResponse> {
    const response = await this.post<AuthResponse>('/auth/register', userData);

    if (response.success && response.data) {
      const { token, refresh_token, user } = response.data;
      this.setTokens(token, refresh_token);
      this.setCurrentUser(user);
    }

    return response.data!;
  }

  async logout(): Promise<void> {
    try {
      await this.post('/auth/logout');
    } finally {
      this.clearAuthData();
    }
  }

  async getCurrentUser(): Promise<User> {
    const response = await this.get<User>('/auth/me');

    if (response.success && response.data) {
      this.setCurrentUser(response.data);
    }

    return response.data!;
  }

  async refreshToken(): Promise<AuthResponse> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await this.post<AuthResponse>('/auth/refresh', {
      refresh_token: refreshToken
    });

    if (response.success && response.data) {
      const { token, refresh_token, user } = response.data;
      this.setTokens(token, refresh_token);
      this.setCurrentUser(user);
    }

    return response.data!;
  }

  // Business/Tenant methods
  async getBusinessBySlug(slug: string): Promise<Business> {
    const response = await this.get<Business>(`/businesses/${slug}`);
    return response.data!;
  }

  // Product methods
  async getProducts(filters?: ProductFilters): Promise<{ products: Product[]; total: number }> {
    const response = await this.get<{ products: Product[]; total: number }>('/products', filters);
    return response.data!;
  }

  async getProduct(id: number): Promise<Product> {
    const response = await this.get<Product>(`/products/${id}`);
    return response.data!;
  }

  async createProduct(productData: Partial<Product>): Promise<Product> {
    const response = await this.post<Product>('/products', productData);
    return response.data!;
  }

  async updateProduct(id: number, productData: Partial<Product>): Promise<Product> {
    const response = await this.put<Product>(`/products/${id}`, productData);
    return response.data!;
  }

  async deleteProduct(id: number): Promise<void> {
    await this.delete(`/products/${id}`);
  }

  // Rental methods
  async getRentals(filters?: RentalFilters): Promise<{ rentals: Rental[]; total: number }> {
    const response = await this.get<{ rentals: Rental[]; total: number }>('/rentals', filters);
    return response.data!;
  }

  async getRental(id: number): Promise<Rental> {
    const response = await this.get<Rental>(`/rentals/${id}`);
    return response.data!;
  }

  async createRental(rentalData: Partial<Rental>): Promise<Rental> {
    const response = await this.post<Rental>('/rentals', rentalData);
    return response.data!;
  }

  async updateRentalStatus(id: number, status: Rental['status'], notes?: string): Promise<Rental> {
    const response = await this.patch<Rental>(`/rentals/${id}/status`, { status, notes });
    return response.data!;
  }

  async returnRental(id: number, damageFees?: number, notes?: string): Promise<Rental> {
    const response = await this.patch<Rental>(`/rentals/${id}/return`, { damage_fees: damageFees, notes });
    return response.data!;
  }

  // Sales methods
  async getSales(filters?: SaleFilters): Promise<{ sales: Sale[]; total: number }> {
    const response = await this.get<{ sales: Sale[]; total: number }>('/sales', filters);
    return response.data!;
  }

  async getSale(id: number): Promise<Sale> {
    const response = await this.get<Sale>(`/sales/${id}`);
    return response.data!;
  }

  async createSale(saleData: Partial<Sale>): Promise<Sale> {
    const response = await this.post<Sale>('/sales', saleData);
    return response.data!;
  }

  async updateSaleStatus(id: number, status: Sale['status']): Promise<Sale> {
    const response = await this.patch<Sale>(`/sales/${id}/status`, { status });
    return response.data!;
  }

  // Dashboard methods
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    const response = await this.get<DashboardMetrics>('/dashboard/metrics');
    return response.data!;
  }

  // WhatsApp integration
  async sendWhatsAppMessage(messageData: WhatsAppMessage): Promise<{ success: boolean; message: string }> {
    const response = await this.post<{ success: boolean; message: string }>('/whatsapp/send', messageData);
    return response.data!;
  }

  // File upload method
  async uploadFile(file: File, type: 'product_image' | 'user_verification' = 'product_image'): Promise<{ url: string; path: string }> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);

    const response = await this.post<{ url: string; path: string }>('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data!;
  }

  // Health check
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    const response = await this.get<{ status: string; timestamp: string }>('/health');
    return response.data!;
  }
}

// Create and export singleton instance
export const apiClient = new ApiClient();

// Export individual methods for easier usage
export const {
  login,
  register,
  logout,
  getCurrentUser,
  refreshToken,
  getBusinessBySlug,
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  getRentals,
  getRental,
  createRental,
  updateRentalStatus,
  returnRental,
  getSales,
  getSale,
  createSale,
  updateSaleStatus,
  getDashboardMetrics,
  sendWhatsAppMessage,
  uploadFile,
  healthCheck,
} = apiClient;

// Export default api client for custom requests
export default apiClient;