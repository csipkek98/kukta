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
  'tab.cart': 'Kosár',
  'tab.settings': 'Beállítások',

  'common.error': 'Hiba történt',
  'common.coming_soon': 'Hamarosan…',

  'auth.title': 'Bejelentkezés',
  'auth.email': 'E-mail cím',
  'auth.password': 'Jelszó',
  'auth.sign_in': 'Belépés',
  'auth.sign_out': 'Kijelentkezés',
  'auth.invalid': 'Hibás e-mail cím vagy jelszó.',
  'auth.password_too_short': 'A jelszó legalább 6 karakter legyen.',
  'auth.invite_only': 'Regisztrálni csak meghívóval lehet.',
  'auth.link_invalid': 'A meghívó link érvénytelen vagy lejárt. Kérj új meghívót.',
  'auth.set_password': 'Állíts be jelszót',
  'auth.set_password_hint': 'Ezzel tudsz majd belépni: {email}',
  'auth.save_password': 'Jelszó mentése',
  'auth.forgot_password': 'Elfelejtett jelszó',
  'auth.reset_need_email': 'Add meg az e-mail címedet a jelszó visszaállításához.',
  'auth.reset_sent': 'Ha az e-mail cím regisztrálva van, elküldtük a jelszó-visszaállító linket.',
  'auth.reset_title': 'Új jelszó beállítása',
  'auth.reset_hint': 'Új jelszó ehhez a fiókhoz: {email}',

  'settings.signed_in_as': 'Bejelentkezve:',
};
