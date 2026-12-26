import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import FormField from '../components/FormField.jsx';
import AuthShell from '../auth/AuthShell.jsx';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const onChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setFieldErrors({ ...fieldErrors, [e.target.name]: undefined });
  };

  async function onSubmit(e) {
    e.preventDefault();
    setSending(true);
    setError('');
    setFieldErrors({});
    try {
      await register(form.name, form.email, form.password);
      navigate('/', { replace: true });
    } catch (err) {
      if (Object.keys(err.fields).length) setFieldErrors(err.fields);
      else setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <AuthShell>
      <form className="form" onSubmit={onSubmit} noValidate>
        <h1>Rejestracja</h1>
        <p className="form-lead muted">Załóż konto — zajmie to chwilę.</p>
        <FormField label="Imię" name="name" autoComplete="given-name"
          value={form.name} onChange={onChange} error={fieldErrors.name} />
        <FormField label="E-mail" name="email" type="email" autoComplete="email"
          value={form.email} onChange={onChange} error={fieldErrors.email} />
        <FormField label="Hasło" name="password" type="password" autoComplete="new-password"
          hint="Co najmniej 8 znaków."
          value={form.password} onChange={onChange} error={fieldErrors.password} />
        {error && <p className="save-error" role="alert">{error}</p>}
        <button type="submit" className="btn btn--primary" disabled={sending}>
          {sending ? 'Zakładanie konta…' : 'Załóż konto'}
        </button>
        <p className="auth-switch muted">
          Masz już konto? <Link to="/login">Zaloguj się</Link>
        </p>
      </form>
    </AuthShell>
  );
}
