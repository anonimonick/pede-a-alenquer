import { createMiddleware } from '@tanstack/react-start';
// Client-side bearer attachment; the server independently verifies the session.
export const attachPixSession = createMiddleware({ type: 'function' }).client(async ({ next }) => {
  const { supabase } = await import('@/integrations/supabase/client');
  const { data } = await supabase.auth.getSession();
  return next({ headers: data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {} });
});