import Icon from './Icon.jsx';
import { warrantyStatus } from '../purchases/format.js';
import './WarrantyBadge.css';

const CLASS_BY_STATUS = { active: 'active', expiring: 'soon', expired: 'expired', none: 'none' };

export default function WarrantyBadge({ warrantyUntil }) {
  const status = warrantyStatus(warrantyUntil);
  const live = status.key === 'active' || status.key === 'expiring';
  return (
    <span className={`badge badge--${CLASS_BY_STATUS[status.key]}`} title={status.title}>
      <Icon name={live ? 'shieldCheck' : 'shield'} size={14} />
      {status.label}
    </span>
  );
}
