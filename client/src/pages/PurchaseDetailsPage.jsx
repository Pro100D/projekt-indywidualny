import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAddresses } from '../addresses/AddressContext.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import useFlash from '../components/useFlash.js';
import WarrantyBadge from '../components/WarrantyBadge.jsx';
import ReminderSection from '../reminders/ReminderSection.jsx';
import Icon from '../components/Icon.jsx';
import './PurchaseDetailsPage.css';
import { formatDate, formatPrice } from '../purchases/format.js';

export default function PurchaseDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { reload: reloadAddresses } = useAddresses();
  const [message] = useFlash();

  const [purchase, setPurchase] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    let ignore = false;
    setStatus('loading');
    api(`/purchases/${id}`)
      .then((data) => {
        if (ignore) return;
        setPurchase(data.purchase);
        setStatus('ready');
      })
      .catch((err) => {
        if (ignore) return;
        setError(err.status === 404 ? 'Nie znaleziono tego zakupu.' : err.message);
        setStatus('error');
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError('');
    try {
      await api(`/purchases/${id}`, { method: 'DELETE' });
      await reloadAddresses();
      navigate('/purchases', { replace: true, state: { flash: { type: 'success', text: `Usunięto „${purchase.name}”` } } });
    } catch (err) {
      setDeleteError(err.message);
      setConfirmOpen(false);
      setDeleting(false);
    }
  }

  if (status === 'loading') return <p className="loading">Ładowanie…</p>;

  if (status === 'error') {
    return (
      <section className="panel">
        <h1>Szczegóły zakupu</h1>
        <p className="save-error" role="alert">{error}</p>
        <p><Link to="/purchases">← Wróć do listy zakupów</Link></p>
      </section>
    );
  }

  return (
    <>
      <section className="panel details-panel">
        <Link to="/purchases" className="back-link">← Wróć do listy</Link>
        <div className="details-head">
          <h1>{purchase.name}</h1>
          <WarrantyBadge warrantyUntil={purchase.warrantyUntil} />
        </div>

        {message && (
          <p className={message.type === 'error' ? 'save-error' : 'notice'} role={message.type === 'error' ? 'alert' : 'status'}>
            {message.text}
          </p>
        )}

        <dl className="details">
          <dt>Adres</dt>
          <dd>{purchase.address?.label || '—'}</dd>
          <dt>Kategoria</dt>
          <dd>{purchase.category || '—'}</dd>
          <dt>Data zakupu</dt>
          <dd>{formatDate(purchase.purchaseDate)}</dd>
          <dt>Cena</dt>
          <dd>{formatPrice(purchase.price, purchase.currency)}</dd>
          <dt>Sklep</dt>
          <dd>{purchase.store || '—'}</dd>
          <dt>Numer seryjny</dt>
          <dd>{purchase.serialNumber || '—'}</dd>
          <dt>Gwarancja do</dt>
          <dd>{purchase.warrantyUntil ? formatDate(purchase.warrantyUntil) : 'brak gwarancji'}</dd>
          <dt>Notatki</dt>
          <dd className="details-notes">{purchase.notes || '—'}</dd>
          <dt>Dokumenty</dt>
          <dd>
            {purchase.documents?.length ? (
              <ul className="doc-list">
                {purchase.documents.map((d) => (
                  <li key={d._id}><Icon name="file" size={16} /> {d.fileName}</li>
                ))}
              </ul>
            ) : (
              'brak dokumentów'
            )}
          </dd>
        </dl>

        {deleteError && <p className="save-error" role="alert">{deleteError}</p>}

        <div className="form-actions">
          <Link to={`/purchases/${id}/edit`} className="btn btn--primary">
            <Icon name="pencil" size={18} /> Edytuj
          </Link>
          <button type="button" className="btn btn--danger" onClick={() => setConfirmOpen(true)}>
            <Icon name="trash" size={18} /> Usuń
          </button>
        </div>
      </section>

      <ReminderSection purchaseId={id} />

      <ConfirmDialog
        open={confirmOpen}
        danger
        busy={deleting}
        title="Usunąć zakup?"
        confirmLabel="Usuń zakup"
        onConfirm={confirmDelete}
        onCancel={() => setConfirmOpen(false)}
      >
        <p>
          Zakup <strong>„{purchase.name}”</strong> zostanie usunięty razem z dokumentami i przypomnieniami.
        </p>
        <p>Tej operacji nie można cofnąć.</p>
      </ConfirmDialog>
    </>
  );
}
