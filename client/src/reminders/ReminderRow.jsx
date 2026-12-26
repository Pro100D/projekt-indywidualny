import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { dueStatus, typeLabel } from './format.js';
import './Reminders.css';

const BADGE_BY_STATUS = { overdue: 'expired', today: 'soon', soon: 'soon', later: '', done: 'none' };

export default function ReminderRow({ reminder, busy, onToggle, onEdit, onDelete, showPurchase = false }) {
  const status = dueStatus(reminder);
  const badge = BADGE_BY_STATUS[status.key];
  return (
    <li className={`reminder reminder--${status.key}`}>
      <input
        type="checkbox"
        className="reminder-check"
        checked={reminder.isDone}
        disabled={busy}
        onChange={() => onToggle(reminder)}
        aria-label={`${reminder.isDone ? 'Wykonane' : 'Do zrobienia'}: ${reminder.title}`}
        title={reminder.isDone ? 'Oznacz jako niewykonane' : 'Oznacz jako wykonane'}
      />
      <div className="reminder-body">
        <span className="reminder-title">{reminder.title}</span>
        <span className="reminder-meta">
          <span className="muted">{typeLabel(reminder.type)}</span>
          {showPurchase && reminder.purchaseName && (
            <Link to={`/purchases/${reminder.purchaseId}`}>{reminder.purchaseName}</Link>
          )}
        </span>
        <span className={`badge${badge ? ` badge--${badge}` : ''}`}>
          <Icon name="calendar" size={14} />
          {status.label}
        </span>
      </div>
      {(onEdit || onDelete) && (
        <div className="reminder-actions">
          {onEdit && (
            <button type="button" className="icon-btn" onClick={() => onEdit(reminder)} aria-label={`Edytuj: ${reminder.title}`} title="Edytuj">
              <Icon name="pencil" size={17} />
            </button>
          )}
          {onDelete && (
            <button type="button" className="icon-btn icon-btn--danger" onClick={() => onDelete(reminder)} aria-label={`Usuń: ${reminder.title}`} title="Usuń">
              <Icon name="trash" size={17} />
            </button>
          )}
        </div>
      )}
    </li>
  );
}
