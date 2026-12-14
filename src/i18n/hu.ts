/**
 * Hardcoded Hungarian labels.
 *
 * The univ table is the source of interface texts. These labels are the last
 * fallback in t(): they cover the first start without network (no cached univ
 * yet), so the login screen and tabs are never shown as raw keys. Move a label
 * into univ (supabase/seed.sql) when it should become translatable.
 */
export const hu: Record<string, string> = {
  'app.name': 'Kukta',
  'tab.recipes': 'Receptek',
  'tab.inspiration': 'Ötletek',
  'tab.settings': 'Beállítások',

  'common.error': 'Hiba történt',
  'common.coming_soon': 'Hamarosan…',

  'auth.title': 'Bejelentkezés',
  'auth.email': 'E-mail cím',
  'auth.password': 'Jelszó',
  'auth.sign_in': 'Belépés',
  'auth.sign_up': 'Regisztráció',
  'auth.sign_out': 'Kijelentkezés',
  'auth.no_account': 'Nincs még fiókod? Regisztrálj!',
  'auth.have_account': 'Van már fiókod? Lépj be!',
  'auth.check_email': 'Nézd meg a postafiókodat a megerősítő levélért.',
  'auth.invalid': 'Hibás e-mail cím vagy jelszó.',
  'auth.password_too_short': 'A jelszó legalább 6 karakter legyen.',

  'settings.signed_in_as': 'Bejelentkezve:',
};
