import { useAuthStore } from '~/stores/auth';
import { isTokenExpired } from '~/utils/jwt';

export default defineNuxtRouteMiddleware(async () => {
  const authStore = useAuthStore();

  if (import.meta.client && typeof refreshCookie === 'function') {
    refreshCookie('accessToken');
    refreshCookie('refreshToken');
    refreshCookie('username');
    refreshCookie('role');
  }

  if (authStore.accessToken && !isTokenExpired(authStore.accessToken)) {
    return navigateTo('/', { redirectCode: 302 });
  }

  if (authStore.refreshToken) {
    try {
      await authStore.refresh();
      return navigateTo('/', { redirectCode: 302 });
    } catch {
      authStore.clearSession();
    }
  }
});
