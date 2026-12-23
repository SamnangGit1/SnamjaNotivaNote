// Future backend API client abstraction.
// Currently unused while operating in offline-first IndexedDB mode.
// Replace service implementations with apiClient calls when connecting a backend.

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

export const apiClient = {
  async request(endpoint, options = {}) {
    if (!BASE_URL) {
      throw new Error('Backend API is not configured. Running in local IndexedDB mode.');
    }
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });
    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }
    return response.json();
  },
};
