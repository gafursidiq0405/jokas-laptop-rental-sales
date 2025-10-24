/**
 * Tenant-aware API client that automatically includes business context
 */

import { apiClient } from './api-client';
import { Business } from './api-types';
import { useBusiness } from '@/contexts/business-context';

// Enhanced API client with tenant awareness
export class TenantAwareApiClient {
  private business: Business | null = null;
  private businessSlug: string | null = null;

  constructor() {
    // Set up business context listener
    if (typeof window !== 'undefined') {
      this.initializeFromStorage();
    }
  }

  private initializeFromStorage() {
    // Try to get business info from storage
    const storedBusiness = localStorage.getItem('jokas_current_business');
    const storedSlug = localStorage.getItem('jokas_business_slug');

    if (storedBusiness) {
      try {
        this.business = JSON.parse(storedBusiness);
      } catch {
        console.warn('Failed to parse stored business data');
      }
    }

    this.businessSlug = storedSlug || this.business?.slug || null;
  }

  setBusinessContext(business: Business | null, businessSlug: string | null = null) {
    this.business = business;
    this.businessSlug = businessSlug || business?.slug || null;

    // Store for persistence
    if (typeof window !== 'undefined') {
      if (business) {
        localStorage.setItem('jokas_current_business', JSON.stringify(business));
      } else {
        localStorage.removeItem('jokas_current_business');
      }

      if (this.businessSlug) {
        localStorage.setItem('jokas_business_slug', this.businessSlug);
      } else {
        localStorage.removeItem('jokas_business_slug');
      }
    }
  }

  getBusinessContext(): { business: Business | null; businessSlug: string | null } {
    return {
      business: this.business,
      businessSlug: this.businessSlug,
    };
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {};

    if (this.businessSlug) {
      headers['X-Business-Slug'] = this.businessSlug;
    }

    return headers;
  }

  // Tenant-aware product methods
  async getProducts(filters?: any) {
    const headers = this.getHeaders();
    const response = await apiClient.get('/products', { ...filters, ...headers });
    return response.data;
  }

  async getProduct(id: number) {
    const headers = this.getHeaders();
    const response = await apiClient.get(`/products/${id}`, headers);
    return response.data;
  }

  async createProduct(productData: any) {
    const headers = this.getHeaders();
    const response = await apiClient.post('/products', productData, headers);
    return response.data;
  }

  async updateProduct(id: number, productData: any) {
    const headers = this.getHeaders();
    const response = await apiClient.put(`/products/${id}`, productData, headers);
    return response.data;
  }

  async deleteProduct(id: number) {
    const headers = this.getHeaders();
    const response = await apiClient.delete(`/products/${id}`, headers);
    return response.data;
  }

  // Tenant-aware rental methods
  async getRentals(filters?: any) {
    const headers = this.getHeaders();
    const response = await apiClient.get('/rentals', { ...filters, ...headers });
    return response.data;
  }

  async getRental(id: number) {
    const headers = this.getHeaders();
    const response = await apiClient.get(`/rentals/${id}`, headers);
    return response.data;
  }

  async createRental(rentalData: any) {
    const headers = this.getHeaders();
    const response = await apiClient.post('/rentals', rentalData, headers);
    return response.data;
  }

  async updateRental(id: number, rentalData: any) {
    const headers = this.getHeaders();
    const response = await apiClient.put(`/rentals/${id}`, rentalData, headers);
    return response.data;
  }

  async updateRentalStatus(id: number, status: string, notes?: string) {
    const headers = this.getHeaders();
    const response = await apiClient.patch(`/rentals/${id}/status`, { status, notes }, headers);
    return response.data;
  }

  async returnRental(id: number, damageFees?: number, notes?: string) {
    const headers = this.getHeaders();
    const response = await apiClient.patch(`/rentals/${id}/return`, { damage_fees: damageFees, notes }, headers);
    return response.data;
  }

  // Tenant-aware sales methods
  async getSales(filters?: any) {
    const headers = this.getHeaders();
    const response = await apiClient.get('/sales', { ...filters, ...headers });
    return response.data;
  }

  async getSale(id: number) {
    const headers = this.getHeaders();
    const response = await apiClient.get(`/sales/${id}`, headers);
    return response.data;
  }

  async createSale(saleData: any) {
    const headers = this.getHeaders();
    const response = await apiClient.post('/sales', saleData, headers);
    return response.data;
  }

  async updateSale(id: number, saleData: any) {
    const headers = this.getHeaders();
    const response = await apiClient.put(`/sales/${id}`, saleData, headers);
    return response.data;
  }

  // Tenant-aware dashboard methods
  async getDashboardMetrics() {
    const headers = this.getHeaders();
    const response = await apiClient.get('/dashboard/metrics', headers);
    return response.data;
  }

  // Tenant-aware file upload
  async uploadFile(file: File, type: 'product_image' | 'user_verification' = 'product_image') {
    const headers = this.getHeaders();
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);

    const response = await apiClient.post('/upload', formData, {
      headers: {
        ...headers,
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  // WhatsApp integration
  async sendWhatsAppMessage(phone: string, message: string) {
    const headers = this.getHeaders();
    const response = await apiClient.post('/whatsapp/send', { phone, message }, headers);
    return response.data;
  }

  // Business-specific methods
  async getBusinessInfo() {
    if (!this.businessSlug) {
      throw new Error('Business slug is required');
    }

    const response = await apiClient.get(`/businesses/${this.businessSlug}`);
    return response.data;
  }

  async updateBusinessInfo(businessData: any) {
    if (!this.businessSlug) {
      throw new Error('Business slug is required');
    }

    const response = await apiClient.put(`/businesses/${this.businessSlug}`, businessData);
    return response.data;
  }
}

// Create singleton instance
export const tenantApi = new TenantAwareApiClient();

// React hook for tenant-aware API
export function useTenantApi() {
  const { business, businessSlug } = useBusiness();

  // Update the API client with current business context
  useEffect(() => {
    tenantApi.setBusinessContext(business, businessSlug);
  }, [business, businessSlug]);

  return tenantApi;
}

// Business data hooks
export function useBusinessInfo() {
  const { business, businessSlug, isLoading } = useBusiness();
  const [data, setData] = useState<Business | null>(business);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setData(business);
  }, [business]);

  const refetch = async () => {
    if (!businessSlug) return;

    setLoading(true);
    setError(null);

    try {
      const businessInfo = await tenantApi.getBusinessInfo();
      setData(businessInfo);
      return businessInfo;
    } catch (err: any) {
      setError(err.message || 'Failed to fetch business information');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const update = async (businessData: any) => {
    if (!businessSlug) throw new Error('Business slug is required');

    setLoading(true);
    setError(null);

    try {
      const updatedBusiness = await tenantApi.updateBusinessInfo(businessData);
      setData(updatedBusiness);
      return updatedBusiness;
    } catch (err: any) {
      setError(err.message || 'Failed to update business information');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    data,
    isLoading: isLoading || loading,
    error,
    refetch,
    update,
  };
}

// Import useEffect and useState
import { useEffect, useState } from 'react';

// Re-export tenantApi for direct usage
export { tenantApi };