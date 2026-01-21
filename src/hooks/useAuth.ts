import { useState, useEffect, useCallback } from 'react';
import { api, User } from '@/lib/api';

interface AuthState {
  user: User | null;
  loading: boolean;
  roleLoading: boolean;
  isAdmin: boolean;
  isClient: boolean;
}

export const useAuth = () => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    loading: true,
    roleLoading: false,
    isAdmin: false,
    isClient: false,
  });

  // Check for existing session on mount
  useEffect(() => {
    checkSession();
  }, []);

  const checkSession = async () => {
    const token = api.getToken();
    
    if (!token) {
      setAuthState({
        user: null,
        loading: false,
        roleLoading: false,
        isAdmin: false,
        isClient: false,
      });
      return;
    }

    setAuthState(prev => ({ ...prev, loading: true, roleLoading: true }));

    const { data, error } = await api.getUser();

    if (error || !data?.user) {
      // Token invalid - clear it
      api.clearAuth();
      setAuthState({
        user: null,
        loading: false,
        roleLoading: false,
        isAdmin: false,
        isClient: false,
      });
      return;
    }

    const user = data.user;
    const roles = user.roles || [];

    setAuthState({
      user,
      loading: false,
      roleLoading: false,
      isAdmin: roles.includes('admin'),
      isClient: roles.includes('client'),
    });
  };

  const signIn = useCallback(async (email: string, password: string) => {
    setAuthState(prev => ({ ...prev, loading: true }));

    const { data, error } = await api.signIn(email, password);

    if (error || !data?.user) {
      setAuthState(prev => ({ ...prev, loading: false }));
      return { error: error || new Error('Login failed') };
    }

    const user = data.user;
    const roles = user.roles || [];

    setAuthState({
      user,
      loading: false,
      roleLoading: false,
      isAdmin: roles.includes('admin'),
      isClient: roles.includes('client'),
    });

    return { error: null };
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const { error } = await api.signUp(email, password);
    return { error };
  }, []);

  const signOut = useCallback(async () => {
    await api.signOut();
    
    setAuthState({
      user: null,
      loading: false,
      roleLoading: false,
      isAdmin: false,
      isClient: false,
    });

    return { error: null };
  }, []);

  return {
    ...authState,
    // Keep adminLoading for backward compat
    adminLoading: authState.roleLoading,
    signIn,
    signUp,
    signOut,
  };
};
