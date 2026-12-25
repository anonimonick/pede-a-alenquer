import { describe, expect, it } from 'vitest';
import { mergeNotifications, notificationDestination, notificationPreferenceKey, type AppNotification } from '@/features/pedeai/notification-rules';
const row = (id: string, user_id = 'customer'): AppNotification => ({ id, user_id, title: 'Pedido', message: 'Atualizado', order_id: 'order', restaurant_id: 'restaurant', type: 'order_received', event_key: id, read_at: null, created_at: '2026-11-06T12:00:00Z', updated_at: '2026-11-06T12:00:00Z', link: '/pedido/PA-ABC123' });
describe('Central de notificações', () => {
  it('não mistura destinatários na troca de conta', () => { expect(mergeNotifications([row('1')], [row('2', 'other')], 'other').map(r => r.id)).toEqual(['2']); });
  it('não duplica o mesmo aviso recebido novamente', () => { expect(mergeNotifications([row('1')], [row('1')], 'customer')).toHaveLength(1); });
  it('conserva a leitura atualizada sem duplicar', () => { expect(mergeNotifications([row('1')], [{ ...row('1'), read_at: '2026-11-06T13:00:00Z' }], 'customer')[0]?.read_at).toBe('2026-11-06T13:00:00Z'); });
  it('abre pedidos e os painéis existentes', () => { expect(notificationDestination('/pedido/PA-ABC123')).toBe('/pedido/PA-ABC123'); expect(notificationDestination('/painel?tab=pedidos&pedido=PA-ABC123&restaurante=123')).toBe('/painel?tab=pedidos&pedido=PA-ABC123&restaurante=123'); expect(notificationDestination('/admin?tab=pedidos')).toBe('/admin?tab=pedidos'); });
  it('não abre destinos externos, scripts ou painel de entregador inexistente', () => { for (const link of ['//evil.example', 'https://evil.example', 'javascript:alert(1)', '/entregador', '/admin?redirect=https://evil.example']) expect(notificationDestination(link)).toBeNull(); });
  it('a preferência sonora pertence à conta', () => { expect(notificationPreferenceKey('a')).not.toBe(notificationPreferenceKey('b')); });
});