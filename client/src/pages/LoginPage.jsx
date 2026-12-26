import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import FormField from '../components/FormField.jsx';
import AuthShell from '../auth/AuthShell.jsx';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const backTo = location.state?.from?.pathname || '/';

  if (user) return <Navigate to={backTo} replace />;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    if (!form.email.trim() || !form.password) {
      setError('Podaj e-mail i hasło');
      return;
    }
    setSending(true);
    setError('');
    try {
      await login(form.email, form.password);
      navigate(backTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <AuthShell>
      <form className="form" onSubmit={onSubmit} noValidate>
        <h1>Logowanie</h1>
        <p className="form-lead muted">Zaloguj się, żeby zobaczyć swoje zakupy i gwarancje.</p>
        <FormField label="E-mail" name="email" type="email" autoComplete="email"
          value={form.email} onChange={onChange} />
        <FormField label="Hasło" name="password" type="password" autoComplete="current-password"
          value={form.password} onChange={onChange} />
        {error && <p className="save-error" role="alert">{error}</p>}
        <button type="submit" className="btn btn--primary" disabled={sending}>
          {sending ? 'Logowanie…' : 'Zaloguj się'}
        </button>
        <p className="auth-switch muted">
          Nie masz konta? <Link to="/register">Zarejestruj się</Link>
        </p>
      </form>
    </AuthShell>
  );
}
