// API client for self-hosted backend
// Replaces all Supabase client calls

const API_URL = import.meta.env.VITE_API_URL || '/api';

interface ApiOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
}

interface User {
  id: string;
  email: string;
  roles: string[];
}

interface ShortLink {
  id: string;
  code: string;
  original_url: string;
  click_count: number;
  created_at: string;
  updated_at: string;
  owner_id: string | null;
}

interface ClientData {
  user_id: string;
  email: string | null;
  role: string;
  created_at: string;
  link_count: number;
  total_clicks: number;
}

interface PendingInvite {
  user_id: string;
  email: string;
  invited_at: string;
  invited_by: string | null;
}

interface AnalyticsSummary {
  totalLinks: number;
  totalClicks: number;
  clicks24h: number;
}

interface DailyClick {
  date: string;
  clicks: number;
}

interface TopLink {
  code: string;
  click_count: number;
  original_url: string;
}

class ApiClient {
  private token: string | null = null;
  private refreshToken: string | null = null;

  constructor() {
    // Load tokens from localStorage
    this.token = localStorage.getItem('auth_token');
    this.refreshToken = localStorage.getItem('refresh_token');
  }

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('auth_token', token);
    } else {
      localStorage.removeItem('auth_token');
    }
  }

  setRefreshToken(refreshToken: string | null) {
    this.refreshToken = refreshToken;
    if (refreshToken) {
      localStorage.setItem('refresh_token', refreshToken);
    } else {
      localStorage.removeItem('refresh_token');
    }
  }

  getToken(): string | null {
    return this.token;
  }

  clearAuth() {
    this.setToken(null);
    this.setRefreshToken(null);
  }

  async request<T = unknown>(endpoint: string, options: ApiOptions = {}): Promise<{ data: T | null; error: Error | null }> {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...options.headers,
      };

      if (this.token) {
        headers['Authorization'] = `Bearer ${this.token}`;
      }

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: options.method || 'GET',
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
        credentials: 'include',
      });

      // Handle 401 - try refresh token
      if (response.status === 401 && this.refreshToken) {
        const refreshed = await this.tryRefreshToken();
        if (refreshed) {
          // Retry the original request
          headers['Authorization'] = `Bearer ${this.token}`;
          const retryResponse = await fetch(`${API_URL}${endpoint}`, {
            method: options.method || 'GET',
            headers,
            body: options.body ? JSON.stringify(options.body) : undefined,
            credentials: 'include',
          });
          
          if (retryResponse.ok) {
            const data = await retryResponse.json();
            return { data, error: null };
          }
        }
        
        // Refresh failed - clear auth
        this.clearAuth();
        return { data: null, error: new Error('Session expired. Please log in again.') };
      }

      const data = await response.json();

      if (!response.ok) {
        return { data: null, error: new Error(data.error || data.message || 'Request failed') };
      }

      return { data, error: null };
    } catch (error) {
      return { data: null, error: error as Error };
    }
  }

  private async tryRefreshToken(): Promise<boolean> {
    try {
      const response = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: this.refreshToken }),
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        if (data.token) {
          this.setToken(data.token);
          if (data.refreshToken) {
            this.setRefreshToken(data.refreshToken);
          }
          return true;
        }
      }
      return false;
    } catch {
      return false;
    }
  }

  // ============ AUTH METHODS ============

  async signUp(email: string, password: string): Promise<{ data: { user: User } | null; error: Error | null }> {
    const result = await this.request<{ user: User }>('/auth/signup', {
      method: 'POST',
      body: { email, password },
    });
    return result;
  }

  async signIn(email: string, password: string): Promise<{ data: { user: User; token: string; refreshToken: string } | null; error: Error | null }> {
    const result = await this.request<{ user: User; token: string; refreshToken: string }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });

    if (result.data?.token) {
      this.setToken(result.data.token);
      this.setRefreshToken(result.data.refreshToken);
    }

    return result;
  }

  async signOut(): Promise<{ error: Error | null }> {
    const result = await this.request('/auth/logout', { method: 'POST' });
    this.clearAuth();
    return { error: result.error };
  }

  async getUser(): Promise<{ data: { user: User } | null; error: Error | null }> {
    if (!this.token) {
      return { data: null, error: null };
    }
    return this.request<{ user: User }>('/auth/me');
  }

  // ============ LINKS METHODS ============

  async getLinks(): Promise<{ data: ShortLink[] | null; error: Error | null }> {
    const result = await this.request<{ links: ShortLink[] }>('/links');
    return { data: result.data?.links || null, error: result.error };
  }

  async createLink(originalUrl: string, customCode?: string): Promise<{ data: ShortLink | null; error: Error | null }> {
    const result = await this.request<{ link: ShortLink }>('/links', {
      method: 'POST',
      body: { original_url: originalUrl, custom_code: customCode },
    });
    return { data: result.data?.link || null, error: result.error };
  }

  async createPublicLink(originalUrl: string): Promise<{ data: { code: string; shortUrl: string } | null; error: Error | null }> {
    return this.request<{ code: string; shortUrl: string }>('/links/public', {
      method: 'POST',
      body: { original_url: originalUrl },
    });
  }

  async updateLink(id: string, data: { original_url?: string; code?: string }): Promise<{ data: ShortLink | null; error: Error | null }> {
    const result = await this.request<{ link: ShortLink }>(`/links/${id}`, {
      method: 'PUT',
      body: data,
    });
    return { data: result.data?.link || null, error: result.error };
  }

  async deleteLink(id: string): Promise<{ error: Error | null }> {
    const result = await this.request(`/links/${id}`, { method: 'DELETE' });
    return { error: result.error };
  }

  async bulkDeleteLinks(ids: string[]): Promise<{ error: Error | null }> {
    const result = await this.request('/links/bulk-delete', {
      method: 'POST',
      body: { ids },
    });
    return { error: result.error };
  }

  async checkCodeExists(code: string): Promise<{ exists: boolean }> {
    const result = await this.request<{ exists: boolean }>(`/links/check-code/${code}`);
    return { exists: result.data?.exists || false };
  }

  // ============ ANALYTICS METHODS ============

  async getAnalyticsSummary(): Promise<{ data: AnalyticsSummary | null; error: Error | null }> {
    return this.request<AnalyticsSummary>('/analytics/summary');
  }

  async getDailyAnalytics(days: number = 7): Promise<{ data: DailyClick[] | null; error: Error | null }> {
    const result = await this.request<{ daily: DailyClick[] }>(`/analytics/daily?days=${days}`);
    return { data: result.data?.daily || null, error: result.error };
  }

  async getTopLinks(limit: number = 10): Promise<{ data: TopLink[] | null; error: Error | null }> {
    const result = await this.request<{ topLinks: TopLink[] }>(`/analytics/top-links?limit=${limit}`);
    return { data: result.data?.topLinks || null, error: result.error };
  }

  // ============ CLIENT MANAGEMENT (ADMIN) ============

  async getClients(): Promise<{ data: { clients: ClientData[]; pendingInvites: PendingInvite[] } | null; error: Error | null }> {
    return this.request<{ clients: ClientData[]; pendingInvites: PendingInvite[] }>('/clients');
  }

  async inviteClient(email: string, password?: string): Promise<{ data: { invited?: boolean; message?: string } | null; error: Error | null }> {
    return this.request<{ invited?: boolean; message?: string }>('/clients/invite', {
      method: 'POST',
      body: { email, password },
    });
  }

  async updateClientRole(userId: string, action: 'add' | 'remove'): Promise<{ error: Error | null }> {
    const result = await this.request(`/clients/${userId}/role`, {
      method: 'PUT',
      body: { action },
    });
    return { error: result.error };
  }

  async removeClient(userId: string): Promise<{ error: Error | null }> {
    const result = await this.request(`/clients/${userId}`, { method: 'DELETE' });
    return { error: result.error };
  }
}

export const api = new ApiClient();
export default api;

// Re-export types for use in components
export type { User, ShortLink, ClientData, PendingInvite, AnalyticsSummary, DailyClick, TopLink };
