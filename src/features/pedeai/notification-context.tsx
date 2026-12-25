import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAccount } from './account-context';
import { mergeNotifications, notificationPreferenceKey, type AppNotification } from './notification-rules';

// The generated database types are owned by the integration. Narrow this isolated table adapter.
const table = () => supabase.from('notifications' as never);
type Connection = 'connecting' | 'live' | 'fallback';
function useNotificationState() {
  const { userId } = useAccount();
  const [state, setState] = useState<{ userId: string | null; rows: AppNotification[]; unread: number; total: number }>({ userId: null, rows: [], unread: 0, total: 0 });
  const [connection, setConnection] = useState<Connection>('connecting');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<AppNotification | null>(null);
  const [sound, setSound] = useState(false);
  const soundRef = useRef(false);
  const audioRef = useRef<AudioContext | null>(null);
  const reloadRef = useRef<() => Promise<void>>(async () => {});
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('unsupported');
  const requestRef = useRef(0);

  useEffect(() => {
    if ('Notification' in window) setPermission(Notification.permission);
    let saved = false;
    try { saved = userId ? localStorage.getItem(notificationPreferenceKey(userId)) === 'true' : false; } catch { /* optional preference */ }
    setSound(saved); soundRef.current = saved;
    return () => { void audioRef.current?.close(); audioRef.current = null; };
  }, [userId]);

  useEffect(() => {
    setToast(null); setError(''); setBusy(false); setConnection('connecting');
    const generation = ++requestRef.current;
    if (!userId) { setState({ userId: null, rows: [], unread: 0, total: 0 }); return; }
    let active = true;
    let loading = false;
    let reloadAgain = false;
    let initialized = false;
    const seen = new Set<string>();
    let toastTimer: ReturnType<typeof setTimeout> | undefined;
    const valid = () => active && requestRef.current === generation;
    const announce = (row: AppNotification) => {
      if (!valid() || row.user_id !== userId || row.read_at || seen.has(row.id)) return;
      seen.add(row.id); setToast(row);
      clearTimeout(toastTimer); toastTimer = setTimeout(() => { if (valid()) setToast(null); }, 5500);
      if (soundRef.current && audioRef.current?.state === 'running') {
        const ctx = audioRef.current;
        const oscillator = ctx.createOscillator(), gain = ctx.createGain();
        oscillator.connect(gain); gain.connect(ctx.destination);
        oscillator.frequency.value = 660; gain.gain.setValueAtTime(0.035, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
        oscillator.start(); oscillator.stop(ctx.currentTime + 0.2);
      }
      if ('Notification' in window && Notification.permission === 'granted' && document.visibilityState !== 'visible') {
        try { const notice = new Notification(row.title, { body: row.message, tag: row.id }); notice.onclick = () => { window.focus(); setToast(row); notice.close(); }; } catch { /* platform may require a messaging worker */ }
      }
      window.dispatchEvent(new CustomEvent('pedeai:notification', { detail: row }));
    };
    const load = async () => {
      if (!valid()) return;
      if (loading) { reloadAgain = true; return; }
      loading = true;
      const [list, unread, total] = await Promise.all([
        table().select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(30),
        table().select('id', { count: 'exact', head: true }).eq('user_id', userId).is('read_at', null),
        table().select('id', { count: 'exact', head: true }).eq('user_id', userId),
      ]);
      if (valid()) {
        if (list.error || unread.error || total.error) setError('Não foi possível carregar seus avisos. Tentaremos novamente.');
        else {
          const rows = list.data as unknown as AppNotification[];
          if (initialized) rows.slice().reverse().forEach(announce);
          else { rows.forEach(row => seen.add(row.id)); initialized = true; }
          setState(previous => ({ userId, rows: previous.userId === userId && previous.rows.length > 30 ? mergeNotifications(previous.rows, rows, userId) : rows, unread: unread.count ?? 0, total: total.count ?? 0 })); setError('');
        }
      }
      loading = false;
      if (reloadAgain) { reloadAgain = false; void load(); }
    };
    reloadRef.current = load;
    // Exactly one root-owned subscription, uniquely named and disposed on identity change.
    const channel = supabase.channel(`notifications-${userId}-${crypto.randomUUID()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, payload => {
        if (!valid()) return;
        const row = payload.new as AppNotification;
        if (payload.eventType === 'INSERT' && initialized) announce(row);
        void load();
      }).subscribe(status => {
        if (!valid()) return;
        setConnection(status === 'SUBSCRIBED' ? 'live' : status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED' ? 'fallback' : 'connecting');
        if (status === 'SUBSCRIBED') void load();
      });
    void load();
    // Recovery also covers missed events during reconnection and suspended mobile tabs.
    const interval = setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 10000);
    const recover = () => { if (document.visibilityState === 'visible') void load(); };
    document.addEventListener('visibilitychange', recover); window.addEventListener('online', recover);
    return () => {
      active = false; clearInterval(interval); clearTimeout(toastTimer);
      document.removeEventListener('visibilitychange', recover); window.removeEventListener('online', recover);
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  const rows = state.userId === userId ? state.rows : [];
  const markRead = async (id?: string) => {
    if (!userId || busy) return false;
    const generation = requestRef.current; setBusy(true);
    let query = table().update({ read_at: new Date().toISOString() } as never).eq('user_id', userId).is('read_at', null);
    if (id) query = query.eq('id', id);
    const result = await query;
    if (generation === requestRef.current) {
      setBusy(false);
      if (result.error) { setError('Não foi possível marcar como lida. Tente novamente.'); return false; }
      await reloadRef.current();
    }
    return !result.error;
  };
  const loadMore = async () => {
    if (!userId || busy || !rows.length) return;
    const generation = requestRef.current; setBusy(true);
    const last = rows.at(-1);
    if (!last) { setBusy(false); return; }
    const result = await table().select('*').eq('user_id', userId).order('created_at', { ascending: false }).range(rows.length, rows.length + 29);
    if (generation !== requestRef.current) return;
    setBusy(false);
    if (result.error) setError('Não foi possível carregar avisos anteriores.');
    else setState(s => ({ ...s, rows: mergeNotifications(s.rows, result.data as unknown as AppNotification[], userId) }));
  };
  const toggleSound = async (enabled: boolean) => {
    if (enabled) {
      try { audioRef.current = audioRef.current ?? new AudioContext(); await audioRef.current.resume(); } catch { setError('O navegador não permitiu ativar o som.'); return; }
    }
    soundRef.current = enabled; setSound(enabled);
    if (userId) try { localStorage.setItem(notificationPreferenceKey(userId), String(enabled)); } catch { /* optional preference */ }
  };
  const enableBrowserAlerts = async () => {
    if (!('Notification' in window)) return;
    try { setPermission(await Notification.requestPermission()); } catch { setError('Abra o aplicativo em uma aba própria para permitir avisos.'); }
  };
  return { userId, rows, unread: state.userId === userId ? state.unread : 0, total: state.userId === userId ? state.total : 0, connection, error, busy, toast: toast?.user_id === userId ? toast : null, dismissToast: () => setToast(null), sound, toggleSound, permission, enableBrowserAlerts, markRead, loadMore, reload: () => reloadRef.current() };
}
const NotificationContext = createContext<ReturnType<typeof useNotificationState> | null>(null);
export function NotificationProvider({ children }: { children: ReactNode }) { return <NotificationContext.Provider value={useNotificationState()}>{children}</NotificationContext.Provider>; }
export function useNotifications() { const value = useContext(NotificationContext); if (!value) throw new Error('NotificationProvider required'); return value; }