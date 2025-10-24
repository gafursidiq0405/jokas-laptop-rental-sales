// Base API response structure
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: Record<string, string[]>;
}

// Authentication interfaces
export interface LoginRequest {
  email: string;
  password: string;
  business_slug?: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  business_name?: string;
  business_slug?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
  expires_at?: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'owner' | 'cashier' | 'super_admin';
  business_id?: number;
  business?: Business;
  email_verified_at?: string;
  created_at: string;
  updated_at: string;
}

export interface Business {
  id: number;
  name: string;
  slug: string;
  domain?: string;
  phone?: string;
  email?: string;
  whatsapp?: string;
  address?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Product interfaces
export interface Product {
  id: number;
  name: string;
  description?: string;
  sku: string;
  price: number;
  rental_price?: number;
  rental_deposit?: number;
  category_id?: number;
  category?: Category;
  brand?: string;
  model?: string;
  specifications?: Record<string, any>;
  images: ProductImage[];
  stock_quantity: number;
  is_rentable: boolean;
  is_purchasable: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductImage {
  id: number;
  product_id: number;
  image_url: string;
  image_path: string;
  is_primary: boolean;
  sort_order: number;
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  description?: string;
  parent_id?: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Rental interfaces
export interface Rental {
  id: number;
  user_id: number;
  business_id: number;
  product_id: number;
  rental_period: number; // in days
  rental_price: number;
  deposit_amount: number;
  total_amount: number;
  status: 'booking' | 'checked_out' | 'returned' | 'settled' | 'cancelled';
  start_date: string;
  end_date: string;
  returned_date?: string;
  notes?: string;
  user_verification_images?: string[];
  late_fees?: number;
  damage_fees?: number;
  user: User;
  product: Product;
  created_at: string;
  updated_at: string;
}

// Sales interfaces
export interface Sale {
  id: number;
  business_id: number;
  user_id?: number;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  items: SaleItem[];
  subtotal: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  payment_method: 'cash' | 'card' | 'transfer' | 'ewallet';
  payment_status: 'pending' | 'paid' | 'partial' | 'refunded';
  status: 'pending' | 'completed' | 'cancelled' | 'refunded';
  notes?: string;
  created_by: number;
  created_at: string;
  updated_at: string;
}

export interface SaleItem {
  id: number;
  sale_id: number;
  product_id: number;
  product: Product;
  quantity: number;
  unit_price: number;
  total_price: number;
  created_at: string;
}

// Dashboard and reporting interfaces
export interface DashboardMetrics {
  total_sales: number;
  total_rentals: number;
  active_rentals: number;
  pending_returns: number;
  total_revenue: number;
  monthly_revenue: number;
  low_stock_products: number;
  recent_transactions: (Sale | Rental)[];
}

// Request parameters
export interface PaginationParams {
  page?: number;
  per_page?: number;
  search?: string;
  sort_by?: string;
  sort_direction?: 'asc' | 'desc';
}

export interface ProductFilters extends PaginationParams {
  category_id?: number;
  is_rentable?: boolean;
  is_purchasable?: boolean;
  is_active?: boolean;
  min_price?: number;
  max_price?: number;
}

export interface RentalFilters extends PaginationParams {
  status?: Rental['status'];
  start_date?: string;
  end_date?: string;
  user_id?: number;
}

export interface SaleFilters extends PaginationParams {
  status?: Sale['status'];
  payment_status?: Sale['payment_status'];
  payment_method?: Sale['payment_method'];
  start_date?: string;
  end_date?: string;
  user_id?: number;
}

// WhatsApp integration
export interface WhatsAppMessage {
  phone: string;
  message: string;
  business_slug: string;
}