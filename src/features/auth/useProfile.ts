import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { logAuthError } from '@/features/auth/errors';
import { supabase } from '@/lib/supabase';

export type Profile = { id: string; name: string };

const profileKey = (userId: string) => ['profile', userId] as const;

export function useProfile(userId: string) {
  return useQuery({
    queryKey: profileKey(userId),
    queryFn: async (): Promise<Profile> => {
      const { data, error } = await supabase.from('profiles').select('id, name').eq('id', userId).single();
      if (error) throw error;
      return data;
    },
  });
}

export function useUpdateProfileName(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (name: string): Promise<Profile> => {
      // Reading the row back confirms the name was stored.
      const { data, error } = await supabase
        .from('profiles')
        .update({ name: name.trim() })
        .eq('id', userId)
        .select('id, name')
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (profile) => queryClient.setQueryData(profileKey(userId), profile),
    onError: (error) => logAuthError('updateName', error),
  });
}
