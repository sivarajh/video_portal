import { useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import type { Notification } from '@/models';
import { useNotifications } from '@/features/session/useSession';
import { useOpenDetails } from '@/hooks/useNavigation';
import { useServices } from '@/services';
import { keys } from '@/services/queryKeys';
import { cx, timeAgo } from '@/utils';
import { Dropdown } from './Dropdown';
import h from './Header.module.css';
import s from './Menus.module.css';

export function NotificationMenu() {
  const { data = [], isError } = useNotifications();
  const { session } = useServices();
  const qc = useQueryClient();
  const openDetails = useOpenDetails();
  const unread = data.filter((n) => !n.read);
  const markRead = () => {
    if (!unread.length) return;
    void session.markNotificationsRead(unread.map((n) => n.id)).then(
      () => qc.setQueryData<Notification[]>(keys.notifications, (l) => l?.map((n) => ({ ...n, read: true }))), () => undefined);
  };
  return (
    <Dropdown label={unread.length ? `Notifications, ${unread.length} unread` : 'Notifications'} triggerClassName={h.iconTrigger} panelClassName={s.notifications} onOpen={markRead}
      trigger={<><Bell />{unread.length > 0 && <span className={s.badge}>{unread.length}</span>}</>}>
      {(close) => (
        <>
          <h2 className={s.heading}>Notifications</h2>
          {isError || !data.length ? <p className={s.empty}>{isError ? 'Notifications are unavailable right now.' : 'You are all caught up.'}</p> : (
            <ul>{data.map((n) => (
              <li key={n.id}>
                <button type="button" className={s.notification} onClick={() => { close(); if (n.videoId) openDetails(n.videoId); }}>
                  <span className={cx(s.dot, s[n.kind])} /><span><strong>{n.title}</strong><span>{n.body}</span><time dateTime={n.createdAt}>{timeAgo(n.createdAt)}</time></span>
                </button>
              </li>
            ))}</ul>
          )}
        </>
      )}
    </Dropdown>
  );
}
