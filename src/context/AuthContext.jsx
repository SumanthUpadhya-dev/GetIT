import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { env } from '../config/env.js';
import { supabase } from '../lib/supabaseClient.js';
import { getReadableErrorMessage, isDatabaseSetupMissingError } from '../lib/errors.js';
import { evaluateEffectivePermissions } from '../lib/permissions.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [roles, setRoles] = useState([]);
  const [overrides, setOverrides] = useState([]);
  const [permissions, setPermissions] = useState(new Set());
  const [isAdmin, setIsAdmin] = useState(false);
  const [isStaff, setIsStaff] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [setupMissing, setSetupMissing] = useState(!env.isConfigured);
  const [accessDenied, setAccessDenied] = useState(false);

  const resetAuthz = useCallback(() => {
    setProfile(null);
    setRoles([]);
    setOverrides([]);
    setPermissions(new Set());
    setIsAdmin(false);
    setIsStaff(false);
    setIsSuperAdmin(false);
    setAccessDenied(false);
  }, []);

  const loadAuthorization = useCallback(
    async (activeSession) => {
      if (!activeSession?.user || !supabase) {
        resetAuthz();
        setLoading(false);
        return;
      }

      setLoading(true);
      setAuthError(null);
      setAccessDenied(false);

      try {
        const uid = activeSession.user.id;
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('id, email, full_name, phone, account_type, is_active')
          .eq('id', uid)
          .maybeSingle();

        if (profileError) {
          if (isDatabaseSetupMissingError(profileError)) {
            setSetupMissing(true);
            resetAuthz();
            return;
          }
          throw profileError;
        }

        if (!profileData || !profileData.is_active) {
          resetAuthz();
          setAccessDenied(true);
          return;
        }

        if (['admin', 'staff'].includes(profileData.account_type)) {
          const [rolesRes, overridesRes] = await Promise.all([
            supabase
              .from('user_roles')
              .select(
                `
                id,
                is_active,
                roles!inner (
                  id,
                  key,
                  name,
                  is_active,
                  role_permissions (
                    permissions ( key )
                  )
                )
              `
              )
              .eq('user_id', uid)
              .eq('is_active', true),
            supabase
              .from('user_permission_overrides')
              .select('id, effect, reason, permissions(id, key)')
              .eq('user_id', uid)
          ]);

          if (rolesRes.error) {
            if (isDatabaseSetupMissingError(rolesRes.error)) {
              setSetupMissing(true);
              resetAuthz();
              return;
            }
            throw rolesRes.error;
          }

          const activeRoles = (rolesRes.data || [])
            .map((ur) => ur.roles)
            .filter((r) => r && r.is_active);
          const userOverrides = overridesRes.error ? [] : overridesRes.data || [];

          const evaluated = evaluateEffectivePermissions({
            profile: profileData,
            activeRoles,
            overrides: userOverrides
          });

          setSetupMissing(false);
          setProfile(profileData);
          setRoles(activeRoles.map(({ id, key, name }) => ({ id, key, name })));
          setOverrides(userOverrides);
          setPermissions(evaluated.permissions);
          setIsSuperAdmin(evaluated.isSuperAdmin);
          setIsAdmin(evaluated.isAdmin);
          setIsStaff(evaluated.isStaff);
        } else {
          setSetupMissing(false);
          setProfile(profileData);
          setRoles([]);
          setOverrides([]);
          setPermissions(new Set());
          setIsSuperAdmin(false);
          setIsAdmin(false);
          setIsStaff(false);
        }
      } catch (err) {
        resetAuthz();
        setAuthError(getReadableErrorMessage(err, 'Failed to verify account session.'));
      } finally {
        setLoading(false);
      }
    },
    [resetAuthz]
  );

  useEffect(() => {
    if (!env.isConfigured || !supabase) {
      setSetupMissing(true);
      setLoading(false);
      return undefined;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setAuthError(getReadableErrorMessage(error));
          setLoading(false);
          return;
        }
        setSession(data.session);
        loadAuthorization(data.session);
      })
      .catch((err) => {
        if (!mounted) return;
        setAuthError(getReadableErrorMessage(err));
        setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      loadAuthorization(nextSession);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadAuthorization]);

  const signIn = async (email, password) => {
    if (!supabase) throw new Error('Supabase environment is not configured.');
    setAuthError(null);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    });
    if (error) throw error;
    return data;
  };

  const signUpCustomer = async ({ email, password, fullName }) => {
    if (!supabase) throw new Error('Supabase environment is not configured.');
    setAuthError(null);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim()
        },
        emailRedirectTo: `${window.location.origin}/login`
      }
    });
    if (error) throw error;
    return data;
  };

  const sendPasswordReset = async (email) => {
    if (!supabase) throw new Error('Supabase environment is not configured.');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/account/profile`
    });
    if (error) throw error;
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    resetAuthz();
  };

  const isAdminOrStaff = isAdmin || isStaff;

  const hasPermission = useCallback(
    (key) => {
      if (!isAdminOrStaff) return false;
      if (isSuperAdmin) return true;
      return permissions.has(key);
    },
    [isAdminOrStaff, isSuperAdmin, permissions]
  );

  const refreshAuthorization = useCallback(() => loadAuthorization(session), [loadAuthorization, session]);

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        roles,
        overrides,
        permissions,
        isSuperAdmin,
        isAdmin,
        isStaff,
        isAdminOrStaff,
        hasPermission,
        loading,
        authError,
        setupMissing,
        accessDenied,
        signIn,
        signUpCustomer,
        sendPasswordReset,
        signOut,
        refreshAuthorization
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
