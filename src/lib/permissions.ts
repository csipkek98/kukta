export type CookbookRole = 'owner' | 'editor' | 'viewer' | string;

/** Owners and editors may create, edit and delete recipes (mirrors the RLS policies). */
export function canEdit(role: CookbookRole | null | undefined) {
  return role === 'owner' || role === 'editor';
}
