import { useAuthStore } from '~/stores/auth';

function isTokenExpired(token) {
  if (!token) return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload = JSON.parse(atob(padded));
    return !payload?.exp || Date.now() >= payload.exp * 1000 - 10_000;
  } catch {
    return true;
  }
}

export function useApi() {
  const config = useRuntimeConfig();
  const authStore = useAuthStore();

  function getBaseUrl() {
    if (import.meta.server) {
      return config.apiInternalBase || 'http://localhost:8080/api';
    }
    return config.public?.apiBase || '/api';
  }

  function buildHeaders(customHeaders = {}, forceFreshToken = false) {
    const token = authStore.accessToken;
    const headers = { ...customHeaders };
    if (token && (forceFreshToken || !headers.Authorization)) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  }

  async function requestWithRefresh(executor, path, options = {}) {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const url = `${getBaseUrl()}${cleanPath}`;
    const isAuthEndpoint = cleanPath.startsWith('/auth/');

    if (import.meta.client && typeof refreshCookie === 'function') {
      refreshCookie('accessToken');
      refreshCookie('refreshToken');
    }

    if (!isAuthEndpoint && isTokenExpired(authStore.accessToken) && authStore.refreshToken) {
      try {
        await authStore.refresh();
      } catch (refreshErr) {
        authStore.clearSession();
        if (import.meta.client) {
          await navigateTo('/login');
        }
        throw refreshErr;
      }
    }

    try {
      return await executor(url, {
        ...options,
        headers: buildHeaders(options.headers)
      });
    } catch (err) {
      const status = err?.statusCode || err?.status || err?.response?.status;

      if (status === 401 && !isAuthEndpoint && authStore.refreshToken) {
        try {
          await authStore.refresh();
          return await executor(url, {
            ...options,
            headers: buildHeaders(options.headers, true)
          });
        } catch (refreshErr) {
          authStore.clearSession();
          if (import.meta.client) {
            await navigateTo('/login');
          }
          throw refreshErr;
        }
      }

      if (status === 401 && !isAuthEndpoint) {
        authStore.clearSession();
        if (import.meta.client) {
          await navigateTo('/login');
        }
      }

      throw err;
    }
  }

  async function apiFetch(path, options = {}) {
    return await requestWithRefresh($fetch, path, options);
  }

  async function apiFetchRaw(path, options = {}) {
    return await requestWithRefresh($fetch.raw, path, options);
  }

  return {
    getBaseUrl,
    apiFetch,
    apiFetchRaw
  };
}
