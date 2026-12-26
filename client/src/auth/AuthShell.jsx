import BackgroundWaves from '../components/BackgroundWaves.jsx';
import './AuthShell.css';

export default function AuthShell({ children }) {
  return (
    <>
      <BackgroundWaves />
      <div className="auth">
        <p className="auth-logo">HomeVault</p>
        <section className="panel auth-panel">{children}</section>
      </div>
    </>
  );
}
