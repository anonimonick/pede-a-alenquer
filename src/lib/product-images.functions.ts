import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

const BUCKET = 'product-images';
const STORAGE_PATH = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(?:jpg|jpeg|png|webp)$/i;
const input = z.object({ urls: z.array(z.string().url().max(1000)).max(1000) });

/**
 * Signs only images referenced by available products in approved, active restaurants.
 * This public function never grants general storage access or lists arbitrary files.
 */
export const signPublicProductImages = createServerFn({ method: 'POST' })
  .inputValidator(input)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const marker = `/storage/v1/object/sign/${BUCKET}/`;
    const pairs: { url: string; path: string }[] = [];
    const seen = new Set<string>();

    for (const url of data.urls) {
      if (seen.has(url)) continue;
      seen.add(url);
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== 'https:' || parsed.search || parsed.hash || !parsed.pathname.startsWith(marker)) continue;
        const path = decodeURIComponent(parsed.pathname.slice(marker.length));
        if (STORAGE_PATH.test(path)) pairs.push({ url, path });
      } catch {
        // Ignore malformed or non-storage URLs; they are not public product images.
      }
    }
    if (!pairs.length) return {};

    const { data: products, error: productsError } = await supabaseAdmin
      .from('products')
      .select('image_url,restaurant_id')
      .in('image_url', pairs.map(p => p.url))
      .eq('is_available', true);
    if (productsError) throw new Error('Não foi possível carregar as imagens.');

    const restaurantIds = [...new Set((products ?? []).map(p => p.restaurant_id))];
    if (!restaurantIds.length) return {};
    const { data: restaurants, error: restaurantsError } = await supabaseAdmin
      .from('restaurants')
      .select('id')
      .in('id', restaurantIds)
      .eq('is_active', true)
      .not('approved_at', 'is', null);
    if (restaurantsError) throw new Error('Não foi possível carregar as imagens.');

    const activeRestaurants = new Set((restaurants ?? []).map(r => r.id));
    const allowedUrls = new Set(
      (products ?? [])
        .filter(p => p.image_url && activeRestaurants.has(p.restaurant_id))
        .map(p => p.image_url as string),
    );
    const allowedPairs = pairs.filter(p => allowedUrls.has(p.url));
    if (!allowedPairs.length) return {};

    const { data: signed, error: signError } = await supabaseAdmin.storage
      .from(BUCKET)
      .createSignedUrls(allowedPairs.map(p => p.path), 60 * 60 * 12);
    if (signError) throw new Error('Não foi possível carregar as imagens.');

    const signedByPath = new Map<string, string>();
    for (const item of signed ?? []) {
      const path = item.path;
      const signedUrl = item.signedUrl;
      if (path && signedUrl) signedByPath.set(path, signedUrl);
    }
    const result: Record<string, string> = {};
    for (const pair of allowedPairs) {
      const signedUrl = signedByPath.get(pair.path);
      if (signedUrl) result[pair.url] = signedUrl;
    }
    return result;
  });
