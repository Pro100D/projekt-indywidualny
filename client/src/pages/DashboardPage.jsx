import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { useAddresses } from '../addresses/AddressContext.jsx';
import WarrantyBadge from '../components/WarrantyBadge.jsx';
import ReminderRow from '../reminders/ReminderRow.jsx';
import { useNotifications } from '../notifications/NotificationContext.jsx';
import Icon from '../components/Icon.jsx';
import StatTile from '../components/StatTile.jsx';
import { formatDate, formatPrice, todayInputDate } from '../purchases/format.js';
import '../reminders/Reminders.css';
import './DashboardPage.css';

const UPCOMING_LIMIT = 5;

function UpcomingReminders({ addressId }) {
  const { refreshCount } = useNotifications();
  const [reminders, setReminders] = useState([]);
  const [status, setStatus] = useState('loading');
  const [busyId, setBusyId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    api(`/reminders?addressId=${addressId}&status=upcoming&limit=${UPCOMING_LIMIT}`)
      .then((data) => {
        if (ignore) return;
        setReminders(data.reminders);
        setStatus('ready');
      })
      .catch(() => !ignore && setStatus('error'));
    return () => {
      ignore = true;
    };
  }, [addressId, reloadKey]);

  async function markDone(reminder) {
    setBusyId(reminder._id);
    try {
      await api(`/reminders/${reminder._id}`, { method: 'PUT', body: { isDone: !reminder.isDone } });
      setReloadKey((k) => k + 1);
      refreshCount();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="dashboard-section">
      <h2>Najbliższe przypomnienia</h2>
      {status === 'loading' && <p className="loading">Ładowanie…</p>}
      {status === 'error' && <p className="save-error" role="alert">Nie udało się wczytać przypomnień.</p>}
      {status === 'ready' && reminders.length === 0 && (
        <p className="muted">Brak zaplanowanych przypomnień. Dodasz je w szczegółach zakupu.</p>
      )}
      {status === 'ready' && reminders.length > 0 && (
        <ul className="reminder-list">
          {reminders.map((r) => (
            <ReminderRow key={r._id} reminder={r} busy={busyId === r._id} onToggle={markDone} showPurchase />
          ))}
        </ul>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { activeAddress, loading: addressesLoading } = useAddresses();
  const [recent, setRecent] = useState({ purchases: [], total: 0 });
  const [status, setStatus] = useState('loading');

  const [expiring, setExpiring] = useState(0);
  const [yearStats, setYearStats] = useState(null);

  const addressId = activeAddress?._id;

  useEffect(() => {
    if (!addressId) return undefined;
    let ignore = false;
    api(`/warranties?status=expiring&addressId=${addressId}&today=${todayInputDate()}`)
      .then((data) => !ignore && setExpiring(data.counts.expiring))
      .catch(() => !ignore && setExpiring(0));
    return () => {
      ignore = true;
    };
  }, [addressId]);

  useEffect(() => {
    if (!addressId) return undefined;
    let ignore = false;
    const today = todayInputDate();
    const query = new URLSearchParams({ addressId, from: `${today.slice(0, 4)}-01-01`, to: today, today });
    api(`/stats/summary?${query}`)
      .then((data) => !ignore && setYearStats(data))
      .catch(() => !ignore && setYearStats(null));
    return () => {
      ignore = true;
    };
  }, [addressId]);

  useEffect(() => {
    if (!addressId) return undefined;
    let ignore = false;
    setStatus('loading');
    api(`/purchases?addressId=${addressId}&sort=added&limit=5`)
      .then((data) => {
        if (ignore) return;
        setRecent(data);
        setStatus('ready');
      })
      .catch(() => !ignore && setStatus('error'));
    return () => {
      ignore = true;
    };
  }, [addressId]);

  const year = todayInputDate().slice(0, 4);
  const [main, ...others] = yearStats?.totals || [];

  return (
    <section>
      <div className="page-head">
        <span className="page-icon"><Icon name="home" size={30} /></span>
        <h1>Cześć, {user.name}!</h1>
        {activeAddress && <span className="page-sub">{activeAddress.label}</span>}
      </div>

      {addressesLoading ? (
        <p className="loading">Ładowanie…</p>
      ) : !activeAddress ? (
        <div className="empty">
          <p>Zacznij od dodania adresu — do niego będziesz przypisywać zakupy.</p>
          <Link to="/addresses" className="btn btn--primary">+ Dodaj adres</Link>
        </div>
      ) : (
        <>
          {expiring > 0 && (
            <Link to="/warranties" className="dashboard-banner">
              <Icon name="shield" size={20} />
              <strong>{expiring === 1 ? '1 rzecz' : `${expiring} rzeczy`} z kończącą się gwarancją</strong>
              <span>w ciągu 30 dni · Zobacz →</span>
            </Link>
          )}

          {yearStats && (
            <div className="stat-tiles">
              <StatTile
                label={`Wydatki w ${year}`}
                value={formatPrice(main ? main.sum : 0, main ? main.currency : 'PLN')}
                hint={others.length ? others.map((t) => `+ ${formatPrice(t.sum, t.currency)}`).join(' ') : undefined}
              />
              <StatTile label={`Zakupy w ${year}`} value={yearStats.count} />
              <StatTile label="Wszystkie rzeczy pod adresem" value={recent.total} />
            </div>
          )}

          <div className="dashboard-grid">
            <UpcomingReminders addressId={addressId} />

            <div className="dashboard-section">
              <h2>Ostatnio dodane</h2>
              {status === 'loading' && <p className="loading">Ładowanie…</p>}
              {status === 'error' && <p className="save-error" role="alert">Nie udało się wczytać zakupów.</p>}
              {status === 'ready' && recent.purchases.length === 0 && (
                <p className="muted">Pod tym adresem nie ma jeszcze zakupów.</p>
              )}
              {status === 'ready' && recent.purchases.length > 0 && (
                <>
                  <ul className="warranty-soon">
                    {recent.purchases.map((p) => (
                      <li key={p._id}>
                        <Link to={`/purchases/${p._id}`}>{p.name}</Link>
                        <span className="muted">{formatDate(p.purchaseDate)} · {formatPrice(p.price, p.currency)}</span>
                        <WarrantyBadge warrantyUntil={p.warrantyUntil} />
                      </li>
                    ))}
                  </ul>
                  <Link to="/purchases">Wszystkie zakupy →</Link>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
