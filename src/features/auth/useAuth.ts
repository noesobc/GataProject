import { useMutation } from '@tanstack/react-query';

import { logAuthError } from '@/features/auth/errors';
import { cleanSignIn, cleanSignUp, type SignInValues, type SignUpValues } from '@/features/auth/validation';
import { supabase } from '@/lib/supabase';

// A successful sign-in or sign-up updates the session through SessionProvider,
// and the route guard then opens Projects.
export function useSignIn() {
  return useMutation({
    mutationFn: async (values: SignInValues) => {
      const { error } = await supabase.auth.signInWithPassword(cleanSignIn(values));
      if (error) throw error;
    },
    onError: (error) => logAuthError('signIn', error),
  });
}

export function useSignUp() {
  return useMutation({
    mutationFn: async (values: SignUpValues) => {
      const { name, email, password } = cleanSignUp(values);
      // The profile trigger reads the name from the user metadata.
      const { error } = await supabase.auth.signUp({ email, password, options: { data: { name } } });
      if (error) throw error;
    },
    onError: (error) => logAuthError('signUp', error),
  });
}

export function useSignOut() {
  return useMutation({
    mutationFn: async () => {
      // 'local' signs out this phone only. It removes the stored session before
      // telling the server, so an error only matters if the session is still there.
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (!error) return;
      const { data } = await supabase.auth.getSession();
      if (data.session) throw error;
    },
    onError: (error) => logAuthError('signOut', error),
  });
}
