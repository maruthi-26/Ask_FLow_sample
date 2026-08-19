import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface AuthUser {
  id: string;
  email: string;
  name: string;
}

interface AuthContextType {
  user: AuthUser | null;
  session: Session | null;
  loading: boolean;
  login: (email: string, password?: string) => Promise<void>;
  signup: (email: string, password?: string, name?: string) => Promise<void>;
  logout: () => Promise<void>;
  isMockMode: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_STORAGE_MOCK_USER_KEY = 'askflow_mock_user';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const isMockMode = !isSupabaseConfigured;

  useEffect(() => {
    if (isSupabaseConfigured) {
      // Live Supabase Authentication Session listener
      supabase.auth.getSession().then(({ data: { session } }) => {
        setSession(session);
        if (session?.user) {
          setUser({
            id: session.user.id,
            email: session.user.email || '',
            name: session.user.user_metadata?.full_name || session.user.user_metadata?.name || session.user.email?.split('@')[0] || 'User'
          });
        }
        setLoading(false);
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setSession(session);
        if (session?.user) {
          setUser({
            id: session.user.id,
            email: session.user.email || '',
            name: session.user.user_metadata?.full_name || session.user.user_metadata?.name || session.user.email?.split('@')[0] || 'User'
          });
        } else {
          setUser(null);
        }
        setLoading(false);
      });

      return () => subscription.unsubscribe();
    } else {
      // Mock Mode Session restoration
      const savedMockUser = localStorage.getItem(LOCAL_STORAGE_MOCK_USER_KEY);
      if (savedMockUser) {
        try {
          setUser(JSON.parse(savedMockUser));
        } catch {
          localStorage.removeItem(LOCAL_STORAGE_MOCK_USER_KEY);
        }
      }
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password?: string) => {
    if (isSupabaseConfigured) {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password: password || 'password123'
      });
      
      if (error) {
        // If credentials are invalid because the account is not registered yet, auto-create it
        if (error.message.toLowerCase().includes('invalid login credentials') || error.message.toLowerCase().includes('user not found')) {
          const { error: signUpErr } = await supabase.auth.signUp({
            email,
            password: password || 'password123',
            options: {
              data: {
                full_name: email.split('@')[0]
              }
            }
          });

          if (!signUpErr) {
            const { error: retryErr } = await supabase.auth.signInWithPassword({
              email,
              password: password || 'password123'
            });
            if (!retryErr) return;
          }
        }
        throw error;
      }
    } else {
      // Demo / Mock Login
      const mockUser: AuthUser = {
        id: 'user-' + Date.now(),
        email: email,
        name: email.split('@')[0] || 'Demo User'
      };
      setUser(mockUser);
      localStorage.setItem(LOCAL_STORAGE_MOCK_USER_KEY, JSON.stringify(mockUser));
    }
  };

  const signup = async (email: string, password?: string, name?: string) => {
    if (isSupabaseConfigured) {
      const { error } = await supabase.auth.signUp({
        email,
        password: password || 'password123',
        options: {
          data: {
            full_name: name || email.split('@')[0]
          }
        }
      });
      if (error) throw error;
    } else {
      // Demo / Mock Signup
      const mockUser: AuthUser = {
        id: 'user-' + Date.now(),
        email: email,
        name: name || email.split('@')[0] || 'New User'
      };
      setUser(mockUser);
      localStorage.setItem(LOCAL_STORAGE_MOCK_USER_KEY, JSON.stringify(mockUser));
    }
  };

  const logout = async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setSession(null);
    localStorage.removeItem(LOCAL_STORAGE_MOCK_USER_KEY);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        login,
        signup,
        logout,
        isMockMode
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
