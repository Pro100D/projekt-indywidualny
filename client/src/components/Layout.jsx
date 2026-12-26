import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { useAddresses } from '../addresses/AddressContext.jsx';
import Bell from '../notifications/Bell.jsx';
import AssistantWidget from '../assistant/AssistantWidget.jsx';
import BackgroundWaves from './BackgroundWaves.jsx';
import Icon from './Icon.jsx';
import './Layout.css';

const links = [
  { to: '/', label: 'Strona główna', end: true },
  { to: '/purchases', label: 'Zakupy' },
  { to: '/warranties', label: 'Gwarancje' },
  { to: '/stats', label: 'Statystyki' },
  { to: '/addresses', label: 'Adresy' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const {
    addresses,
    activeAddress,
    selectAddress,
    loading,
    error: addressError,
    reload: reloadAddresses,
  } = useAddresses();
  const navigate = useNavigate();
  const noAddresses = !loading && !addressError && addresses.length === 0;

  function onLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <>
      <BackgroundWaves />
      <header className="header">
        <Link to="/" className="logo">HomeVault</Link>
        <nav className="nav">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end}>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="header-actions">
          {noAddresses ? (
            <Link to="/addresses" className="btn btn--primary">+ Dodaj adres</Link>
          ) : (
            <>
              <label className="address-picker">
                <span>Adres:</span>
                <select
                  value={activeAddress?._id || ''}
                  onChange={(e) => selectAddress(e.target.value)}
                  disabled={loading}
                >
                  {addresses.map((address) => (
                    <option key={address._id} value={address._id}>
                      {address.label}{address.isDefault ? ' (domyślny)' : ''}
                    </option>
                  ))}
                </select>
              </label>
              <Link to="/purchases/new" className="btn btn--primary">+ Dodaj zakup</Link>
            </>
          )}
          <Bell />
          <span className="user-name">{user.name}</span>
          <button type="button" className="icon-btn header-logout" onClick={onLogout} aria-label="Wyloguj" title="Wyloguj">
            <Icon name="logOut" size={20} />
          </button>
        </div>
      </header>
      <main className="main">
        {addressError && addresses.length === 0 ? (
          <div className="save-error" role="alert">
            Nie udało się wczytać adresów: {addressError}{' '}
            <button type="button" className="btn btn--sm" onClick={reloadAddresses}>Spróbuj ponownie</button>
          </div>
        ) : (
          <Outlet />
        )}
      </main>
      <AssistantWidget />
    </>
  );
}
