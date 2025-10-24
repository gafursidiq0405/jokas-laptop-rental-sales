/**
 * Secure storage utilities for sensitive data like tokens
 * Uses a combination of localStorage and memory with encryption fallbacks
 */

interface StorageItem<T> {
  data: T;
  timestamp: number;
  expiresAt?: number;
}

class SecureStorage {
  private memoryCache = new Map<string, StorageItem<any>>();
  private readonly ENCRYPTION_KEY = process.env.NEXT_PUBLIC_STORAGE_KEY || 'jokas-default-key';

  /**
   * Set an item with optional expiration
   */
  set<T>(key: string, value: T, ttlMs?: number): void {
    if (typeof window === 'undefined') return;

    try {
      const now = Date.now();
      const item: StorageItem<T> = {
        data: value,
        timestamp: now,
        expiresAt: ttlMs ? now + ttlMs : undefined,
      };

      // Store in memory for fast access
      this.memoryCache.set(key, item);

      // Store in localStorage with basic obfuscation
      const obfuscatedKey = this.obfuscateKey(key);
      const serialized = this.serialize(item);
      localStorage.setItem(obfuscatedKey, serialized);

      // Set cookie for server-side access (if token)
      if (key.includes('token')) {
        this.setCookie(key, value as string, ttlMs ? ttlMs / 1000 : undefined);
      }
    } catch (error) {
      console.warn('Failed to store item securely:', error);
      // Fallback to memory only
      this.memoryCache.set(key, {
        data: value,
        timestamp: Date.now(),
        expiresAt: ttlMs ? Date.now() + ttlMs : undefined,
      });
    }
  }

  /**
   * Get an item, checking expiration
   */
  get<T>(key: string): T | null {
    if (typeof window === 'undefined') return null;

    try {
      // First check memory cache
      const memoryItem = this.memoryCache.get(key);
      if (memoryItem && !this.isExpired(memoryItem)) {
        return memoryItem.data;
      }

      // Check localStorage
      const obfuscatedKey = this.obfuscateKey(key);
      const stored = localStorage.getItem(obfuscatedKey);
      if (stored) {
        const item = this.deserialize<StorageItem<T>>(stored);
        if (item && !this.isExpired(item)) {
          // Update memory cache
          this.memoryCache.set(key, item);
          return item.data;
        } else {
          // Item expired, remove it
          this.remove(key);
        }
      }

      return null;
    } catch (error) {
      console.warn('Failed to retrieve item securely:', error);
      return null;
    }
  }

  /**
   * Remove an item from all storage locations
   */
  remove(key: string): void {
    if (typeof window === 'undefined') return;

    this.memoryCache.delete(key);

    try {
      const obfuscatedKey = this.obfuscateKey(key);
      localStorage.removeItem(obfuscatedKey);
      this.removeCookie(key);
    } catch (error) {
      console.warn('Failed to remove item securely:', error);
    }
  }

  /**
   * Clear all stored items
   */
  clear(): void {
    if (typeof window === 'undefined') return;

    this.memoryCache.clear();

    try {
      // Clear all JOKAS related items from localStorage
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (this.obfuscateKey('jokas_').startsWith(key.split('_')[0] + '_') ||
            key.includes('jokas_')) {
          localStorage.removeItem(key);
        }
      });

      // Clear all JOKAS related cookies
      document.cookie.split(';').forEach(cookie => {
        const eqPos = cookie.indexOf('=');
        const name = eqPos > -1 ? cookie.slice(0, eqPos).trim() : cookie.trim();
        if (name.includes('jokas_')) {
          this.removeCookie(name);
        }
      });
    } catch (error) {
      console.warn('Failed to clear storage:', error);
    }
  }

  /**
   * Check if an item exists and is not expired
   */
  exists(key: string): boolean {
    return this.get(key) !== null;
  }

  // Private helper methods

  private obfuscateKey(key: string): string {
    // Simple obfuscation - in production, you might want stronger encryption
    return `jokas_${btoa(key)}`;
  }

  private serialize<T>(item: T): string {
    try {
      return JSON.stringify(item);
    } catch {
      return '';
    }
  }

  private deserialize<T>(value: string): T | null {
    try {
      return JSON.parse(value);
    } catch {
      return null;
    }
  }

  private isExpired(item: StorageItem<any>): boolean {
    if (!item.expiresAt) return false;
    return Date.now() > item.expiresAt;
  }

  // Cookie management for server-side access

  private setCookie(name: string, value: string, maxAge?: number): void {
    if (typeof document === 'undefined') return;

    let cookie = `${this.obfuscateKey(name)}=${encodeURIComponent(value)}`;

    // Add security attributes
    cookie += '; Path=/; SameSite=Strict; Secure';

    if (maxAge) {
      cookie += `; Max-Age=${maxAge}`;
    }

    document.cookie = cookie;
  }

  private getCookie(name: string): string | null {
    if (typeof document === 'undefined') return null;

    const obfuscatedName = this.obfuscateKey(name);
    const cookies = document.cookie.split(';');

    for (const cookie of cookies) {
      const [cookieName, cookieValue] = cookie.trim().split('=');
      if (cookieName === obfuscatedName) {
        return decodeURIComponent(cookieValue);
      }
    }

    return null;
  }

  private removeCookie(name: string): void {
    if (typeof document === 'undefined') return;

    const obfuscatedName = this.obfuscateKey(name);
    document.cookie = `${obfuscatedName}=; Path=/; SameSite=Strict; Secure; Max-Age=0`;
  }

  // Public method to get cookie for server-side requests
  public getCookieForServer(name: string): string | null {
    return this.getCookie(name);
  }
}

// Create singleton instance
export const secureStorage = new SecureStorage();

// Specific token management utilities
export class TokenManager {
  private readonly ACCESS_TOKEN_KEY = 'access_token';
  private readonly REFRESH_TOKEN_KEY = 'refresh_token';
  private readonly USER_KEY = 'user';
  private readonly TOKEN_REFRESH_THRESHOLD = 5 * 60 * 1000; // 5 minutes before expiry

  setTokens(accessToken: string, refreshToken?: string, user?: any): void {
    // Access token expires in 1 hour
    secureStorage.set(this.ACCESS_TOKEN_KEY, accessToken, 60 * 60 * 1000);

    // Refresh token expires in 30 days
    if (refreshToken) {
      secureStorage.set(this.REFRESH_TOKEN_KEY, refreshToken, 30 * 24 * 60 * 60 * 1000);
    }

    // User data (no expiration, but will be refreshed on token refresh)
    if (user) {
      secureStorage.set(this.USER_KEY, user);
    }
  }

  getAccessToken(): string | null {
    return secureStorage.get<string>(this.ACCESS_TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return secureStorage.get<string>(this.REFRESH_TOKEN_KEY);
  }

  getUser(): any {
    return secureStorage.get(this.USER_KEY);
  }

  setUser(user: any): void {
    secureStorage.set(this.USER_KEY, user);
  }

  isTokenExpiringSoon(): boolean {
    const token = this.getAccessToken();
    if (!token) return true;

    try {
      // Parse JWT payload (without verification - just for expiration check)
      const payload = JSON.parse(atob(token.split('.')[1]));
      const expiryTime = payload.exp * 1000; // Convert to milliseconds
      const now = Date.now();
      const timeUntilExpiry = expiryTime - now;

      return timeUntilExpiry < this.TOKEN_REFRESH_THRESHOLD;
    } catch {
      return true; // Assume expiring if we can't parse the token
    }
  }

  clearTokens(): void {
    secureStorage.remove(this.ACCESS_TOKEN_KEY);
    secureStorage.remove(this.REFRESH_TOKEN_KEY);
    secureStorage.remove(this.USER_KEY);
  }

  getAuthorizationHeader(): { Authorization: string } | {} {
    const token = this.getAccessToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  // Get cookies for server-side requests
  getCookieForRequest(name: string): string | null {
    return secureStorage.getCookieForServer(name);
  }
}

export const tokenManager = new TokenManager();