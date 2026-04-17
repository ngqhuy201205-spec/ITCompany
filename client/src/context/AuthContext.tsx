import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { authAPI, apiUtils } from '../services/api';

interface AuthContextType {
  user: User | null;
  tokens: {
    accessToken: string | null;
    refreshToken: string | null;
  };
  login: (email: string, password: string) => Promise<{ success: boolean; requiresTwoFactor?: boolean; requiresEmailVerification?: boolean; tempToken?: string; error?: string }>;
  googleLogin: (credential: string) => Promise<{ success: boolean; requiresTwoFactor?: boolean; tempToken?: string; email?: string; error?: string }>;
  verify2FA: (tempToken: string, email: string, password: string, twoFactorToken?: string, backupCode?: string) => Promise<boolean>;
  logout: () => Promise<void>;
  isLoading: boolean;
  isAuthenticated: boolean;
  updateUser: (userData: Partial<User>) => void;
  refreshTokens: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [tokens, setTokens] = useState<{ accessToken: string | null; refreshToken: string | null }>({
    accessToken: null,
    refreshToken: null,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Initialize auth state from localStorage
    const savedUser = localStorage.getItem('user');
    const savedAccessToken = localStorage.getItem('accessToken');
    const savedRefreshToken = localStorage.getItem('refreshToken');

    if (savedUser && savedAccessToken) {
      try {
        setUser(JSON.parse(savedUser));
        setTokens({
          accessToken: savedAccessToken,
          refreshToken: savedRefreshToken,
        });
      } catch (error) {
        console.error('Error parsing saved user data:', error);
        clearAuthData();
      }
    }
    setIsLoading(false);
  }, []);

  const clearAuthData = () => {
    setUser(null);
    setTokens({ accessToken: null, refreshToken: null });
    apiUtils.clearAuthTokens();
  };

  const login = async (email: string, password: string) => {
    try {
      setIsLoading(true);
      const response = await authAPI.login({ email, password });

      if (response.success && response.user && response.tokens) {
        // Successful login
        setUser(response.user);
        setTokens({
          accessToken: response.tokens.accessToken,
          refreshToken: response.tokens.refreshToken,
        });
        apiUtils.setAuthTokens(response.tokens.accessToken, response.tokens.refreshToken);
        localStorage.setItem('user', JSON.stringify(response.user));
        
        return { success: true };
      } else if (response.requiresTwoFactor) {
        // 2FA required
        return { 
          success: false, 
          requiresTwoFactor: true, 
          tempToken: response.tempToken 
        };
      } else if (response.requiresEmailVerification) {
        // Email verification required
        return {
          success: false,
          requiresEmailVerification: true,
          tempToken: response.tempToken,
          message: response.message
        } as any;
      } else {
        return { success: false, error: response.message || 'Login failed' };
      }
    } catch (error: any) {
      console.error('Login error:', error);
      return { 
        success: false, 
        error: error.response?.data?.message || 'Login failed' 
      };
    } finally {
      setIsLoading(false);
    }
  };

  const googleLogin = async (credential: string) => {
    try {
      setIsLoading(true);
      const response = await authAPI.googleLogin(credential);

      if (response.success && !response.requiresTwoFactor && response.user && response.tokens) {
        setUser(response.user);
        setTokens({
          accessToken: response.tokens.accessToken,
          refreshToken: response.tokens.refreshToken,
        });
        apiUtils.setAuthTokens(response.tokens.accessToken, response.tokens.refreshToken);
        localStorage.setItem('user', JSON.stringify(response.user));
        
        return { success: true };
      } else if (response.requiresTwoFactor) {
        return { 
          success: false, 
          requiresTwoFactor: true, 
          tempToken: response.tempToken,
          email: response.email
        };
      } else {
        return { success: false, error: response.message || 'Google login failed' };
      }
    } catch (error: any) {
      console.error('Google login error:', error);
      return { 
        success: false, 
        error: error.response?.data?.message || 'Google login failed' 
      };
    } finally {
      setIsLoading(false);
    }
  };

  const verify2FA = async (
    tempToken: string, 
    email: string, 
    password: string, 
    twoFactorToken?: string, 
    backupCode?: string
  ): Promise<boolean> => {
    try {
      setIsLoading(true);
      const response = await authAPI.verify2FA({
        tempToken,
        email,
        password,
        twoFactorToken,
        backupCode,
      });

      if (response.success && response.user && response.tokens) {
        // Successful 2FA verification
        setUser(response.user);
        setTokens({
          accessToken: response.tokens.accessToken,
          refreshToken: response.tokens.refreshToken,
        });
        apiUtils.setAuthTokens(response.tokens.accessToken, response.tokens.refreshToken);
        localStorage.setItem('user', JSON.stringify(response.user));
        
        return true;
      } else {
        return false;
      }
    } catch (error: any) {
      console.error('2FA verification error:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      if (tokens.accessToken) {
        await authAPI.logout();
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      clearAuthData();
    }
  };

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
    }
  };

  const refreshTokens = async (): Promise<boolean> => {
    try {
      if (!tokens.refreshToken) {
        return false;
      }

      const response = await authAPI.refreshToken(tokens.refreshToken);
      
      if (response.success && response.data?.tokens) {
        const { accessToken, refreshToken } = response.data.tokens;
        setTokens({ accessToken, refreshToken });
        apiUtils.setAuthTokens(accessToken, refreshToken);
        return true;
      } else {
        clearAuthData();
        return false;
      }
    } catch (error) {
      console.error('Token refresh error:', error);
      clearAuthData();
      return false;
    }
  };

  const isAuthenticated = !!tokens.accessToken && !!user;

  return (
    <AuthContext.Provider value={{
      user,
      tokens,
      login,
      googleLogin,
      verify2FA,
      logout,
      isLoading,
      isAuthenticated,
      updateUser,
      refreshTokens,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
