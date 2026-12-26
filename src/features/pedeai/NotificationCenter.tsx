import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { Bell, Check, CheckCheck, Volume2, VolumeX, X, ArrowUpRight, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useNotifications } from './notification-context';
import { useAccount } from './account-context';
import { notificationDestination, type AppNotification } from './notification-rules';
import './notifications.css';

export function NotificationCenter() {
  const notifications = useNotifications();
  const { ensureOrder } = useAccount();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const openNotice = async (row: AppNotification) => {
    const destination = notificationDestination(row.link);
    if (!destination) return;
    await notifications.markRead(row.id);
    const code = destination.match(/^\/pedido\/(PA-[A-Z0-9]+)$/)?.[1];
    if (code) await ensureOrder(code);
    setOpen(false); notifications.dismissToast();
    await navigate({ href: destination });
  };
  return <>
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><Button variant="ghost" size="icon" className="notification-bell" aria-label={`Notificações${notifications.unread ? `: ${notifications.unread} não lidas` : ''}`} title="Notificações"><Bell size={22} />{notifications.unread > 0 && <span className="notification-count">{notifications.unread > 99 ? '99+' : notifications.unread}</span>}</Button></PopoverTrigger>
      <PopoverContent align="end" sideOffset={12} className="notification-center">
        <header><div><h2>Notificações</h2><p>{notifications.userId ? `${notifications.unread} não lidas` : 'Sua central de avisos'}</p></div><Button variant="ghost" size="icon" aria-label="Fechar notificações" onClick={() => setOpen(false)}><X size={18} /></Button></header>
        {!notifications.userId ? <div className="notification-empty"><Bell size={30} /><p>Entre para ver as atualizações dos seus pedidos.</p><Button asChild><Link to="/entrar" search={{ returnTo: '/minha-conta' }}>Entrar</Link></Button></div> : <>
          <div className="notification-tools"><Button variant="ghost" size="sm" disabled={!notifications.unread || notifications.busy} onClick={() => void notifications.markRead()}><CheckCheck size={16} />Marcar todas como lidas</Button><Button variant="ghost" size="icon" aria-label="Atualizar notificações" onClick={() => void notifications.reload()}><RefreshCw size={16} /></Button></div>
          {notifications.error && <p className="notification-error" role="alert">{notifications.error}</p>}
          <div className="notification-list" aria-label="Lista de notificações">
            {!notifications.rows.length ? <div className="notification-empty"><Bell size={30} /><p>Nenhuma notificação ainda.</p></div> : notifications.rows.map(row => <article key={row.id} className={`notification-item ${row.read_at ? 'is-read' : 'is-unread'}`}>
              <div className="notification-item-heading"><strong>{row.title}</strong>{!row.read_at && <span className="notification-dot" title="Não lida" />}</div>
              <p>{row.message}</p><time dateTime={row.created_at}>{new Date(row.created_at).toLocaleString('pt-BR', { timeZone: 'America/Belem', dateStyle: 'short', timeStyle: 'short' })}</time>
              <div className="notification-item-actions">{notificationDestination(row.link) && <Button variant="ghost" size="sm" onClick={() => void openNotice(row)}>Abrir detalhes<ArrowUpRight size={14} /></Button>}{!row.read_at ? <Button variant="ghost" size="icon" disabled={notifications.busy} aria-label={`Marcar ${row.title} como lida`} title="Marcar como lida" onClick={() => void notifications.markRead(row.id)}><Check size={17} /></Button> : <span>Lida</span>}</div>
            </article>)}
            {notifications.rows.length < notifications.total && <Button variant="ghost" disabled={notifications.busy} onClick={() => void notifications.loadMore()}>Carregar anteriores</Button>}
          </div>
          <footer><Button variant="ghost" size="sm" aria-pressed={notifications.sound} onClick={() => void notifications.toggleSound(!notifications.sound)}>{notifications.sound ? <Volume2 size={17} /> : <VolumeX size={17} />}Som {notifications.sound ? 'ativado' : 'desativado'}</Button>
            {notifications.permission === 'default' && <Button variant="ghost" size="sm" onClick={() => void notifications.enableBrowserAlerts()}>Permitir avisos nesta aba</Button>}
            {notifications.permission === 'denied' && <p>Avisos bloqueados pelo navegador.</p>}
            <p>{notifications.connection === 'live' ? 'Conectado ao vivo' : notifications.connection === 'fallback' ? 'Reconectando · atualização automática a cada 10 segundos' : 'Conectando…'}</p>
          </footer>
        </>}
      </PopoverContent>
    </Popover>
    {notifications.toast && <aside className="notification-toast" role="status" aria-live="polite"><Bell size={21} /><div><strong>{notifications.toast.title}</strong><p>{notifications.toast.message}</p>{notificationDestination(notifications.toast.link) && <Button variant="ghost" size="sm" onClick={() => { if (notifications.toast) void openNotice(notifications.toast); }}>Ver detalhes<ArrowUpRight size={14} /></Button>}</div><Button variant="ghost" size="icon" aria-label="Dispensar aviso" onClick={notifications.dismissToast}><X size={16} /></Button></aside>}
  </>;
}