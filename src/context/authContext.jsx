import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../utils/supabaseClient';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch user profile details from public.profiles
  const fetchProfile = async (sessionUser) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('name, role, email')
        .eq('id', sessionUser.id)
        .single();
      
      if (error) {
        console.error('Error fetching profile:', error.message);
        // Fallback to standard metadata
        return {
          name: sessionUser.user_metadata?.name || 'User',
          role: sessionUser.user_metadata?.role || 'Manager',
          email: sessionUser.email
        };
      }
      return data;
    } catch (err) {
      console.error('Error in fetchProfile:', err);
      return {
        name: sessionUser.user_metadata?.name || 'User',
        role: sessionUser.user_metadata?.role || 'Manager',
        email: sessionUser.email
      };
    }
  };

  useEffect(() => {
    // Check active session
    const getInitialSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          const profile = await fetchProfile(session.user);
          setUser({ ...session.user, ...profile });
        }
      } catch (err) {
        console.error('Session retrieval error:', err);
      } finally {
        setLoading(false);
      }
    };

    getInitialSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setLoading(true);
      if (session?.user) {
        const profile = await fetchProfile(session.user);
        setUser({ ...session.user, ...profile });
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  const login = async (email, password) => {
    setError('');
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return false;
    }
    setLoading(false);
    return true;
  };

  const signup = async (name, email, password, role = 'Manager') => {
    setError('');
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name,
          role,
        },
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return false;
    }
    setLoading(false);
    return true;
  };

  const logout = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    setUser(null);
    setLoading(false);
  };

  const resetPassword = async (email) => {
    setError('');
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    if (error) {
      setError(error.message);
      return false;
    }
    setError('Password reset link sent to your email.');
    return true;
  };

  return (
    <AuthContext.Provider value={{ user, loading, error, setError, login, signup, logout, resetPassword }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
