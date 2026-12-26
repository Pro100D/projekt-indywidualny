import { NavLink } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { useNotifications } from './NotificationContext.jsx';
import './Bell.css';

export default function Bell() {
  const { unreadCount } = useNotifications();
  const label = unreadCount
    ? `Powiadomienia: ${unreadCount} nieprzeczytanych`
    : 'Powiadomienia: brak nowych';

  return (
    <NavLink to="/notifications" className="icon-btn bell" aria-label={label} title={label}>
      <Icon name="bell" size={21} />
      {unreadCount > 0 && <span className="bell-count">{unreadCount > 99 ? '99+' : unreadCount}</span>}
    </NavLink>
  );
}
