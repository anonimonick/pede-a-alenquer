export type AppNotification = {
  id: string; user_id: string; order_id: string | null; restaurant_id: string | null;
  type: string; title: string; message: string; link: string | null;
  event_key: string; read_at: string | null; created_at: string; updated_at: string;
};

/** Only destinations the app actually implements are eligible. */
export function notificationDestination(link: string | null): string | null {
  if (!link || !link.startsWith('/') || link.startsWith('//')) return null;
  if (/^\/pedido\/PA-[A-Z0-9]+$/.test(link)) return link;
  try {
    const url = new URL(link, 'https://pedeai.invalid');
    if (url.origin !== 'https://pedeai.invalid' || !['/painel', '/admin'].includes(url.pathname)) return null;
    if ([...url.searchParams.keys()].some(key => !['tab', 'pedido', 'restaurante'].includes(key))) return null;
    return url.pathname + url.search;
  } catch { return null; }
}

export function mergeNotifications(rows: AppNotification[], incoming: AppNotification[], userId: string): AppNotification[] {
  const map = new Map(rows.filter(row => row.user_id === userId).map(row => [row.id, row]));
  for (const row of incoming) if (row.user_id === userId) map.set(row.id, row);
  return [...map.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function notificationPreferenceKey(userId: string) { return `pedeai-notification-sound:${userId}`; }