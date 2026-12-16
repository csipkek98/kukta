// Sends a registration invitation by e-mail. Sign-ups are disabled in Auth, so
// this is the only way (besides the server admin) to get a new account.
// Any signed-in user may invite, except read-only accounts and accounts with can_invite = false.
import { withSupabase } from 'npm:@supabase/server@1';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    const body = await req.json().catch(() => null);
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!EMAIL.test(email)) return Response.json({ error: 'invalid_email' }, { status: 400 });

    // Read-only accounts (profiles.is_read_only) and accounts with profiles.can_invite = false must not invite anyone.
    const { data: profile, error: profileError } = await ctx.supabaseAdmin
      .from('profiles')
      .select('is_read_only, can_invite')
      .eq('user_id', ctx.userClaims?.sub ?? '')
      .maybeSingle();
    if (profileError) {
      console.error('profile lookup failed', profileError.message);
      return Response.json({ error: 'invite_failed' }, { status: 500 });
    }
    if (profile?.is_read_only !== false || profile?.can_invite !== true) return Response.json({ error: 'forbidden' }, { status: 403 });

    // The link in the e-mail opens the Auth "Site URL" (the web app). needs_password
    // makes the app ask for a password first; invited_by is shown in the e-mail.
    const { error } = await ctx.supabaseAdmin.auth.admin.inviteUserByEmail(email, {
      data: { needs_password: true, invited_by: ctx.userClaims?.email },
    });

    if (!error) return Response.json({ status: 'invited' });
    if (error.code === 'email_exists') return Response.json({ status: 'registered' });

    console.error('invite failed', error.status, error.code, error.message);
    return Response.json({ error: 'invite_failed' }, { status: error.status === 429 ? 429 : 500 });
  }),
};
