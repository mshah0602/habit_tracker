import { useAuthStore } from '../store/authStore';
import { login as apiLogin, register as apiRegister, logout as apiLogout } from '../api/auth.api';

export function useAuth() {
  const { user, token, isAuthenticated, login, logout, updateUser } = useAuthStore();

  const signIn = async (credentials) => {
    const data = await apiLogin(credentials);
    login(data.user, data.token);
    return data;
  };

  const signUp = async (formData) => {
    const data = await apiRegister(formData);
    login(data.user, data.token);
    return data;
  };

  const signOut = async () => {
    await apiLogout();
    logout();
  };

  return { user, token, isAuthenticated, signIn, signUp, signOut, updateUser };
}
