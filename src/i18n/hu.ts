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

  'admin.panel_title': 'Admin panel',
  'admin.title': 'Felhasználók kezelése',
  'admin.entry': 'Felhasználók és jogosultságok',
  'admin.limits_entry': 'Korlátok',
  'admin.limits_title': 'Korlátok',
  'admin.texts_entry': 'Felület szövegei',
  'admin.texts_title': 'Felület szövegei',
  'admin.limits_hint': 'Itt állíthatod be, mennyi szöveget és hány elemet lehet elmenteni.',
  'admin.limits_hint_example': 'Például: egy recept leírásának hossza, vagy a receptek száma egy szakácskönyvben.',
  'admin.limits_hint_scope': 'A változtatás csak az ezután mentett adatokra érvényes. Ami már el van mentve, az megmarad akkor is, ha hosszabb a korlátnál.',
  'admin.limit_value': 'Új érték',
  'admin.limit_invalid': 'Egész szám legyen 1 és 1 000 000 között.',
  'admin.texts_hint': 'Az alkalmazás szövegei. Egy későbbi frissítés felülírhatja a megváltoztatott szöveget.',
  'admin.texts_search': 'Keresés kulcs vagy szöveg alapján',
  'admin.text_value': 'Szöveg',
  'admin.text_missing': '(nincs ezen a nyelven)',
  'admin.text_invalid': 'A szöveg 1 és 2000 karakter között legyen.',
  'admin.more_results': '+{count} további találat, szűkítsd a keresést.',
  'limit.recipe_name_len': 'Recept neve (karakter)',
  'limit.recipe_description_len': 'Recept leírása (karakter)',
  'limit.recipe_instructions_len': 'Elkészítés (karakter)',
  'limit.recipe_side_dishes_count': 'Köretek száma receptenként',
  'limit.recipe_side_dishes_len': 'Köretek együttes hossza (karakter)',
  'limit.ingredient_name_len': 'Hozzávaló neve (karakter)',
  'limit.ingredient_note_len': 'Hozzávaló megjegyzése (karakter)',
  'limit.cookbook_name_len': 'Szakácskönyv neve (karakter)',
  'limit.display_name_len': 'Megjelenítési név (karakter)',
  'limit.ingredients_per_recipe': 'Hozzávalók receptenként',
  'limit.recipes_per_cookbook': 'Receptek szakácskönyvenként',
  'limit.cart_recipes': 'Receptek a kosárban',
  'limit.cookbooks_per_user': 'Szakácskönyvek felhasználónként',
  'limit.photos_per_cookbook': 'Fotók szakácskönyvenként',
};
