import { useMutation } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase';

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 'invited': a registration e-mail went out. 'registered': the address already has an account. */
export type InviteStatus = 'invited' | 'registered';

/** Invite someone to Kukta by e-mail (sign-up is only possible this way). */
export function useInviteUser() {
  return useMutation({
    mutationFn: async (email: string) => {
      const { data, error } = await supabase.functions.invoke<{ status: InviteStatus }>('invite-user', {
        body: { email },
      });
      if (error) throw error;
      return data!.status;
    },
  });
}

/** The univ key that explains a failed invitation. */
export function inviteErrorKey(error: unknown) {
  const status = (error as { context?: { status?: number } } | null)?.context?.status;
  return status === 429 ? 'invite.rate_limited' : 'invite.failed';
}
