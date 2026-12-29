import { Lead, ActivityHistoryItem, Salesperson, User } from '../types/crm';

const API_BASE = '/api';

export const apiService = {
  // Authentication
  async login(email: string, password: string): Promise<{ success: boolean; user?: User; token?: string; error?: string }> {
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Login failed' };
      }
      return data;
    } catch (err: any) {
      return { success: false, error: 'Network error connecting to auth server' };
    }
  },

  async register(userData: { name: string; email: string; password: string; role?: string; companyName?: string }, userRole = ''): Promise<{ success: boolean; user?: User; token?: string; error?: string }> {
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': userRole
        },
        body: JSON.stringify(userData)
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Registration failed' };
      }
      return data;
    } catch (err: any) {
      return { success: false, error: 'Network error connecting to auth server' };
    }
  },

  // Check backend health
  async checkHealth() {
    try {
      const res = await fetch(`${API_BASE}/health`);
      return await res.json();
    } catch {
      return { status: 'offline', database: 'Disconnected' };
    }
  },

  // Leads
  async fetchLeads(): Promise<Lead[] | null> {
    try {
      const res = await fetch(`${API_BASE}/leads`);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },

  async saveLead(lead: Lead, userRole = 'SuperAdmin'): Promise<{ success: boolean; error?: string; code?: string; duplicateLead?: Partial<Lead> }> {
    try {
      const res = await fetch(`${API_BASE}/leads`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-user-role': userRole
        },
        body: JSON.stringify(lead)
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const err = data.error || `Server responded with HTTP ${res.status}`;
        console.error('Failed to save lead to database:', err);
        return { success: false, error: err, code: data.code, duplicateLead: data.duplicateLead };
      }
      return { success: true };
    } catch (err: any) {
      console.error('Network error saving lead:', err);
      return { success: false, error: err?.message || 'Network error connecting to CRM API' };
    }
  },

  async updateLead(id: string, updates: Partial<Lead>): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await fetch(`${API_BASE}/leads/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const err = data.error || `Server responded with HTTP ${res.status}`;
        console.error('Failed to update lead:', err);
        return { success: false, error: err };
      }
      return { success: true };
    } catch (err: any) {
      console.error('Network error updating lead:', err);
      return { success: false, error: err?.message || 'Network error connecting to CRM API' };
    }
  },

  async deleteLead(id: string, userRole = ''): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await fetch(`${API_BASE}/leads/${id}`, {
        method: 'DELETE',
        headers: {
          'x-user-role': userRole
        }
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const err = data.error || `Server responded with HTTP ${res.status}`;
        console.error('Failed to delete lead from database:', err);
        return { success: false, error: err };
      }
      return { success: true };
    } catch (err: any) {
      console.error('Network error deleting lead:', err);
      return { success: false, error: err?.message || 'Network error connecting to CRM API' };
    }
  },

  // Activities
  async fetchActivities(leadId?: string): Promise<ActivityHistoryItem[] | null> {
    try {
      const url = leadId ? `${API_BASE}/activities?leadId=${leadId}` : `${API_BASE}/activities`;
      const res = await fetch(url);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },

  async saveActivity(activity: ActivityHistoryItem): Promise<boolean> {
    try {
      const res = await fetch(`${API_BASE}/activities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(activity)
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  // Salespersons
  async fetchSalespersons(): Promise<Salesperson[] | null> {
    try {
      const res = await fetch(`${API_BASE}/salespersons`);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },

  async saveSalesperson(salesperson: Salesperson): Promise<boolean> {
    try {
      const res = await fetch(`${API_BASE}/salespersons`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(salesperson)
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async updateSalesperson(
    id: string,
    updates: { name: string; email: string; role: string; password?: string; companyName?: string; previousEmail?: string; previousName?: string },
    userRole = ''
  ): Promise<{ success: boolean; salesperson?: Salesperson; error?: string }> {
    try {
      const res = await fetch(`${API_BASE}/salespersons/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': userRole
        },
        body: JSON.stringify(updates)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: data.error || 'Failed to update salesperson' };
      return { success: true, salesperson: data.salesperson };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error updating salesperson' };
    }
  },

  async deleteSalesperson(id: string, email: string, userRole = ''): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await fetch(`${API_BASE}/salespersons/${encodeURIComponent(id)}?email=${encodeURIComponent(email || '')}`, {
        method: 'DELETE',
        headers: {
          'x-user-role': userRole
        }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: data.error || 'Failed to delete salesperson' };
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error deleting salesperson' };
    }
  },

  // Bulk Sync with MongoDB Atlas
  async syncDatabase(leads: Lead[], activities: ActivityHistoryItem[], salespersons: Salesperson[]): Promise<boolean> {
    try {
      const res = await fetch(`${API_BASE}/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leads, activities, salespersons })
      });
      return res.ok;
    } catch {
      return false;
    }
  }
};
