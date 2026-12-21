import { useIsReadOnly, useProfile } from '@/hooks/use-cookbooks';

/** The nickname to show: the saved one, else the part of the e-mail before "@". */
export function nicknameOf(displayName: string | null | undefined, email: string | null | undefined) {
  return displayName?.trim() || (email ?? '').split('@')[0];
}

/** True until the user has answered the nickname popup. A read-only account cannot save one. */
export function useNeedsNickname() {
  const profile = useProfile().data;
  const readOnly = useIsReadOnly();
  return !!profile && !readOnly && !profile.nickname_chosen;
}
