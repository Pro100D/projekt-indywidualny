import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAddresses } from '../addresses/AddressContext.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Icon from '../components/Icon.jsx';
import useCloseOnOutside from '../components/useCloseOnOutside.js';
import useFlash from '../components/useFlash.js';
import WarrantyBadge from '../components/WarrantyBadge.jsx';
import { formatDate, formatPrice } from '../purchases/format.js';
import './PurchasesPage.css';

const SORT_FIELDS = [
  { field: 'date', label: 'Data', desc: 'od najnowszych', asc: 'od najstarszych', first: 'desc' },
  { field: 'price', label: 'Cena', desc: 'od najdroższych', asc: 'od najtańszych', first: 'desc' },
  { field: 'name', label: 'Nazwa', desc: 'od Z do A', asc: 'od A do Z', first: 'asc' },
];

const FILTER_KEYS = ['from', 'to', 'category', 'q'];

export default function PurchasesPage() {
  const { activeAddress, reload: reloadAddresses, loading: addressesLoading } = useAddresses();
  const [params, setParams] = useSearchParams();
  const [message, setMessage] = useFlash();

  const [data, setData] = useState({ purchases: [], total: 0, categories: [] });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState(params.get('q') || '');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [menuFor, setMenuFor] = useState(null);

  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const from = params.get('from') || '';
  const to = params.get('to') || '';
  const category = params.get('category') || '';
  const q = params.get('q') || '';
  const sort = params.get('sort') || 'date_desc';
  const [sortField, sortDir] = sort.split('_');
  const addressId = activeAddress?._id;

  const closeMenu = useCallback(() => setMenuFor(null), []);
  const closeFilters = useCallback(() => setFiltersOpen(false), []);
  useCloseOnOutside(menuFor !== null, closeMenu, '.card-menu');
  useCloseOnOutside(filtersOpen, closeFilters, '.filters-anchor');

  function setParam(key, value) {
    const next = new URLSearchParams(window.location.search);
    if (value && !(key === 'sort' && value === 'date_desc')) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  function chooseSort({ field, first }) {
    const dir = field === sortField ? (sortDir === 'desc' ? 'asc' : 'desc') : first;
    setParam('sort', `${field}_${dir}`);
  }

  useEffect(() => {
    setSearch(q);
  }, [q]);

  useEffect(() => {
    if (search.trim() === q) return undefined;
    const timer = setTimeout(() => setParam('q', search.trim()), 400);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!addressId) return undefined;
    let ignore = false;
    const query = new URLSearchParams({ addressId, sort });
    if (from) query.set('from', from);
    if (to) query.set('to', to);
    if (category) query.set('category', category);
    if (q) query.set('search', q);

    setStatus((s) => (s === 'ready' ? 'refreshing' : 'loading'));
    api(`/purchases?${query}`)
      .then((result) => {
        if (ignore) return;
        setData(result);
        setStatus('ready');
      })
      .catch((err) => {
        if (ignore) return;
        setError(err.message);
        setStatus('error');
      });
    return () => {
      ignore = true;
    };
  }, [addressId, from, to, category, q, sort, refreshKey]);

  function clearFilters() {
    setSearch('');
    const next = new URLSearchParams(window.location.search);
    FILTER_KEYS.forEach((k) => next.delete(k));
    setParams(next, { replace: true });
  }

  async function confirmDelete() {
    setDeleting(true);
    try {
      await api(`/purchases/${toDelete._id}`, { method: 'DELETE' });
      setMessage({ type: 'success', text: `Usunięto „${toDelete.name}”` });
      setToDelete(null);
      setRefreshKey((k) => k + 1);
      reloadAddresses();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  if (addressesLoading) return <p className="loading">Ładowanie…</p>;

  const head = (
    <div className="page-head">
      <span className="page-icon"><Icon name="bag" size={30} /></span>
      <h1>Zakupy</h1>
      {activeAddress && <Link to="/addresses" className="page-sub">{activeAddress.label}</Link>}
    </div>
  );

  if (!activeAddress) {
    return (
      <section>
        {head}
        <div className="empty">
          <p>Zakupy są przypisane do adresów, a nie masz jeszcze żadnego.</p>
          <Link to="/addresses" className="btn btn--primary">+ Dodaj adres</Link>
        </div>
      </section>
    );
  }

  const categories = category && !data.categories.includes(category) ? [...data.categories, category] : data.categories;
  const tags = [
    category && { key: 'category', label: category },
    from && { key: 'from', label: `od ${formatDate(from)}` },
    to && { key: 'to', label: `do ${formatDate(to)}` },
  ].filter(Boolean);
  const ready = status === 'ready' || status === 'refreshing';

  return (
    <section>
      {head}

      {message && (
        <p className={message.type === 'error' ? 'save-error' : 'notice'} role={message.type === 'error' ? 'alert' : 'status'}>
          {message.text}
        </p>
      )}

      <div className="toolbar" role="search">
        <label className="search">
          <Icon name="search" size={18} />
          <input
            type="search"
            placeholder="Szukaj: nazwa, sklep, numer seryjny…"
            aria-label="Szukaj po nazwie, sklepie lub numerze seryjnym"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>

        <div className="filters-anchor">
          <button
            type="button"
            className={`btn ${tags.length ? 'btn--primary' : ''}`}
            aria-expanded={filtersOpen}
            aria-controls="filters-popover"
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            <Icon name="sliders" size={18} />
            Filtry{tags.length > 0 && ` (${tags.length})`}
          </button>

          {filtersOpen && (
            <div id="filters-popover" className="popover" role="dialog" aria-label="Filtry">
              <label className="popover-field">
                <span>Kategoria</span>
                <select value={category} onChange={(e) => setParam('category', e.target.value)}>
                  <option value="">Wszystkie kategorie</option>
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <div className="popover-field">
                <span>Okres zakupu</span>
                <div className="date-range">
                  <input type="date" aria-label="Od" value={from} max={to || undefined}
                    onChange={(e) => setParam('from', e.target.value)} />
                  <span className="muted">–</span>
                  <input type="date" aria-label="Do" value={to} min={from || undefined}
                    onChange={(e) => setParam('to', e.target.value)} />
                </div>
              </div>
              <div className="popover-actions">
                {tags.length > 0 && <button type="button" className="btn btn--ghost" onClick={clearFilters}>Wyczyść</button>}
                <button type="button" className="btn btn--primary" onClick={() => setFiltersOpen(false)}>Gotowe</button>
              </div>
            </div>
          )}
        </div>

        <div className="segmented" role="group" aria-label="Sortowanie">
          {SORT_FIELDS.map((s) => {
            const active = s.field === sortField;
            return (
              <button
                key={s.field}
                type="button"
                aria-pressed={active}
                title={active ? `Sortowanie: ${sortDir === 'desc' ? s.desc : s.asc}` : `Sortuj: ${s.label.toLowerCase()}`}
                onClick={() => chooseSort(s)}
              >
                {s.label}
                {active && <Icon name={sortDir === 'desc' ? 'arrowDown' : 'arrowUp'} size={15} />}
              </button>
            );
          })}
        </div>
      </div>

      {tags.length > 0 && (
        <div className="active-filters">
          {tags.map((t) => (
            <span key={t.key} className="tag">
              {t.label}
              <button type="button" aria-label={`Usuń filtr: ${t.label}`} onClick={() => setParam(t.key, '')}>
                <Icon name="x" size={14} />
              </button>
            </span>
          ))}
          <button type="button" className="link-btn" onClick={clearFilters}>Wyczyść wszystko</button>
        </div>
      )}

      {status === 'loading' && <p className="loading">Ładowanie zakupów…</p>}

      {status === 'error' && (
        <div className="save-error" role="alert">
          Nie udało się wczytać zakupów: {error}{' '}
          <button type="button" className="btn btn--sm" onClick={() => setRefreshKey((k) => k + 1)}>Spróbuj ponownie</button>
        </div>
      )}

      {ready && data.total === 0 && (
        <div className="empty">
          <p>Brak zakupów pod adresem „{activeAddress.label}”.</p>
          <Link to="/purchases/new" className="btn btn--primary">+ Dodaj zakup</Link>
        </div>
      )}

      {ready && data.total > 0 && (
        <div className="results-head">
          <p className="found" aria-live="polite">
            Znaleziono: {data.purchases.length}{data.purchases.length !== data.total && ` z ${data.total}`}
          </p>
        </div>
      )}

      {ready && data.total > 0 && data.purchases.length === 0 && (
        <div className="empty">
          <p>Nic nie znaleziono dla wybranych filtrów.</p>
          <button type="button" className="btn" onClick={clearFilters}>Wyczyść filtry</button>
        </div>
      )}

      {ready && data.purchases.length > 0 && (
        <ul className={`cards${status === 'refreshing' ? ' is-refreshing' : ''}`}>
          {data.purchases.map((p) => (
            <li key={p._id} className="card">
              <div className="card-body">
                <Link to={`/purchases/${p._id}`} className="card-title">{p.name}</Link>
                <span className="muted">
                  {[p.category, formatDate(p.purchaseDate)].filter(Boolean).join(' · ')}
                </span>
                <span>
                  <strong>{formatPrice(p.price, p.currency)}</strong>
                  {p.store && ` · ${p.store}`}
                </span>
                <WarrantyBadge warrantyUntil={p.warrantyUntil} />
              </div>
              <div className="card-menu">
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Więcej opcji: ${p.name}`}
                  aria-haspopup="menu"
                  aria-expanded={menuFor === p._id}
                  onClick={() => setMenuFor(menuFor === p._id ? null : p._id)}
                >
                  <Icon name="more" />
                </button>
                {menuFor === p._id && (
                  <div className="menu" role="menu">
                    <Link role="menuitem" to={`/purchases/${p._id}`}><Icon name="eye" size={16} /> Szczegóły</Link>
                    <Link role="menuitem" to={`/purchases/${p._id}/edit`}><Icon name="pencil" size={16} /> Edytuj</Link>
                    <button
                      type="button"
                      role="menuitem"
                      className="menu-danger"
                      onClick={() => {
                        setMenuFor(null);
                        setToDelete(p);
                      }}
                    >
                      <Icon name="trash" size={16} /> Usuń
                    </button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        danger
        busy={deleting}
        title="Usunąć zakup?"
        confirmLabel="Usuń zakup"
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        {toDelete && (
          <>
            <p>
              Zakup <strong>„{toDelete.name}”</strong> zostanie usunięty razem z dokumentami i przypomnieniami.
            </p>
            <p>Tej operacji nie można cofnąć.</p>
          </>
        )}
      </ConfirmDialog>
    </section>
  );
}
