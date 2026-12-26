import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppNotification } from '@/features/pedeai/notification-rules';
const mock = vi.hoisted(() => ({ userId: 'customer' as string | null, rows: [] as AppNotification[], callback: null as null | ((payload: { eventType: string; new: AppNotification }) => void), remove: vi.fn(), channel: vi.fn() }));
vi.mock('@/features/pedeai/account-context', () => ({ useAccount: () => ({ userId: mock.userId }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  channel: (...args: unknown[]) => { mock.channel(...args); const c = { on: (_event: string, _filter: unknown, callback: typeof mock.callback) => { mock.callback = callback; return c; }, subscribe: (callback: (status: string) => void) => { callback('SUBSCRIBED'); return c; } }; return c; },
  removeChannel: mock.remove,
  from: () => {
    let userId = '', id = '', unread = false, head = false, update: { read_at: string } | null = null, start = 0, end = 29;
    const q = {
      select: (_columns: string, options?: { head?: boolean }) => { head = Boolean(options?.head); return q; },
      eq: (column: string, value: string) => { if (column === 'user_id') userId = value; if (column === 'id') id = value; return q; },
      is: () => { unread = true; return q; }, order: () => q, limit: () => q,
      range: (a: number, b: number) => { start = a; end = b; return q; },
      update: (value: { read_at: string }) => { update = value; return q; },
      then: (resolve: (value: unknown) => unknown) => {
        const filtered = mock.rows.filter(row => row.user_id === userId && (!id || row.id === id) && (!unread || !row.read_at));
        if (update) for (const row of filtered) row.read_at = update.read_at;
        return Promise.resolve(resolve({ data: head ? null : structuredClone(filtered.slice(start, end + 1)), count: filtered.length, error: null }));
      },
    }; return q;
  },
} }));
import { NotificationProvider, useNotifications } from '@/features/pedeai/notification-context';
const row = (id: string, user_id = 'customer'): AppNotification => ({ id, user_id, title: `Pedido ${id}`, message: 'Recebido', order_id: 'order', restaurant_id: 'restaurant', type: 'order_received', event_key: id, read_at: null, created_at: '2026-11-06T12:00:00Z', updated_at: '2026-11-06T12:00:00Z', link: '/pedido/PA-ABC123' });
function Probe() { const n = useNotifications(); return <><output aria-label="count">{n.unread}</output><output aria-label="rows">{n.rows.map(r => r.id).join(',')}</output><output aria-label="toast">{n.toast?.id ?? ''}</output><button onClick={() => void n.markRead('1')}>one</button><button onClick={() => void n.markRead()}>all</button></>; }
const app = () => <NotificationProvider><Probe /></NotificationProvider>;
beforeEach(() => { mock.userId = 'customer'; mock.rows = [row('1'), row('2'), row('other','other')]; mock.callback = null; mock.remove.mockClear(); mock.channel.mockClear(); });
afterEach(cleanup);
describe('Avisos persistentes e ciclo da inscrição', () => {
  it('carrega somente o destinatário, sem anunciar avisos antigos', async () => { render(app()); await waitFor(() => expect(screen.getByLabelText('count')).toHaveTextContent('2')); expect(screen.getByLabelText('rows')).toHaveTextContent('1,2'); expect(screen.getByLabelText('toast')).toBeEmptyDOMElement(); });
  it('marca um aviso como lido e lê o resultado do armazenamento', async () => { render(app()); await waitFor(() => expect(screen.getByLabelText('count')).toHaveTextContent('2')); fireEvent.click(screen.getByText('one')); await waitFor(() => expect(screen.getByLabelText('count')).toHaveTextContent('1')); expect(mock.rows[0]?.read_at).not.toBeNull(); expect(mock.rows[1]?.read_at).toBeNull(); });
  it('marca todos os avisos próprios, sem alterar terceiros', async () => { render(app()); await waitFor(() => expect(screen.getByLabelText('count')).toHaveTextContent('2')); fireEvent.click(screen.getByText('all')); await waitFor(() => expect(screen.getByLabelText('count')).toHaveTextContent('0')); expect(mock.rows[2]?.read_at).toBeNull(); });
  it('evento repetido não gera avisos temporários repetidos', async () => { const event = vi.fn(); window.addEventListener('pedeai:notification', event); render(app()); await waitFor(() => expect(screen.getByLabelText('count')).toHaveTextContent('2')); const incoming = row('3'); mock.rows.push(incoming); await act(async () => { mock.callback?.({ eventType: 'INSERT', new: incoming }); mock.callback?.({ eventType: 'INSERT', new: incoming }); }); await waitFor(() => expect(screen.getByLabelText('count')).toHaveTextContent('3')); expect(event).toHaveBeenCalledTimes(1); window.removeEventListener('pedeai:notification', event); });
  it('troca de conta descarta avisos anteriores e encerra a inscrição', async () => { const view = render(app()); await waitFor(() => expect(screen.getByLabelText('count')).toHaveTextContent('2')); mock.userId = 'other'; view.rerender(app()); await waitFor(() => expect(screen.getByLabelText('rows')).toHaveTextContent('other')); expect(screen.getByLabelText('rows')).not.toHaveTextContent('1,2'); expect(mock.remove).toHaveBeenCalledTimes(1); expect(mock.channel).toHaveBeenCalledTimes(2); });
  it('sair da conta encerra a inscrição e esvazia a central', async () => { const view = render(app()); await waitFor(() => expect(screen.getByLabelText('count')).toHaveTextContent('2')); mock.userId = null; view.rerender(app()); await waitFor(() => expect(screen.getByLabelText('count')).toHaveTextContent('0')); expect(screen.getByLabelText('rows')).toBeEmptyDOMElement(); expect(mock.remove).toHaveBeenCalledTimes(1); });
});