import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { attachPixSession } from './pix-session';
const code = z.string().min(1).max(30);
export const getSandboxPix = createServerFn({ method: 'POST' })
  .middleware([attachPixSession, requireSupabaseAuth])
  .inputValidator(z.object({ code }))
  .handler(async ({ data, context }) => {
    const { readPix } = await import('./pix.server');
    return readPix(context.supabase, context.userId, data.code);
  });
export const createSandboxPix = createServerFn({ method: 'POST' })
  .middleware([attachPixSession, requireSupabaseAuth])
  .inputValidator(z.object({ code, cpfCnpj: z.string().max(25).default(''), consent: z.boolean() }))
  .handler(async ({ data, context }) => {
    const { createPix } = await import('./pix.server');
    return createPix(context.supabase, context.userId, data);
  });