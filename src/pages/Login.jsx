import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { Icon, useDocumentTitle } from '../ui.jsx';

export default function Login() {
  useDocumentTitle('Connexion');
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/espace';

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) navigate(from, { replace: true });
  }, [user, from, navigate]);

  async function onSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(form.email.trim(), form.password);
      navigate(from, { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <section className="section">
        <div className="container">
          <div className="auth">
            <div className="auth__form-wrap">
              <div className="auth__form">
                <span className="eyebrow">Espace membre</span>
                <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.1rem)', marginTop: 10 }}>Connexion</h1>
                <p className="muted small" style={{ marginTop: 8 }}>
                  Retrouvez vos cours, votre progression et vos quiz.
                </p>

                <form onSubmit={onSubmit} style={{ marginTop: 22 }} noValidate>
                  <div className="field">
                    <label htmlFor="email">Adresse e-mail</label>
                    <input
                      id="email"
                      className="input"
                      type="email"
                      autoComplete="email"
                      required
                      value={form.email}
                      onChange={(event) => setForm({ ...form, email: event.target.value })}
                      placeholder="vous@exemple.com"
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="password">Mot de passe</label>
                    <input
                      id="password"
                      className="input"
                      type="password"
                      autoComplete="current-password"
                      required
                      value={form.password}
                      onChange={(event) => setForm({ ...form, password: event.target.value })}
                      placeholder="Votre mot de passe"
                    />
                  </div>

                  {error && (
                    <div className="alert alert--error" role="alert">
                      {error}
                    </div>
                  )}

                  <button type="submit" className="btn btn--block" disabled={busy} style={{ marginTop: 18 }}>
                    {busy ? 'Connexion…' : 'Se connecter'}
                    <Icon name="arrow" size={16} />
                  </button>
                </form>

                <p className="small muted" style={{ marginTop: 18 }}>
                  Pas encore de compte ?{' '}
                  <Link className="link" to="/inscription">
                    Créer un compte gratuit
                  </Link>
                </p>
                <p className="tiny muted" style={{ marginTop: 10 }}>
                  Mot de passe oublié ? La réinitialisation par e-mail sera disponible avec l’ouverture des
                  paiements et des notifications.
                </p>
              </div>
            </div>

            <aside className="auth__aside">
              <div>
                <span className="eyebrow" style={{ color: 'rgba(255,255,255,.7)' }}>
                  NOX ACADEMY
                </span>
                <h2 style={{ color: '#fff', marginTop: 14, fontSize: '1.9rem' }}>
                  Une progression visible, leçon après leçon.
                </h2>
                <p style={{ color: 'rgba(255,255,255,.72)', marginTop: 12, maxWidth: '34ch' }}>
                  Votre tableau de bord rassemble vos cours en cours, vos scores de quiz et le temps
                  d’apprentissage accumulé.
                </p>
              </div>
              <div className="auth__quote">
                <p>« Ce qui se mesure s’améliore : chaque leçon terminée compte. »</p>
                <span className="tiny" style={{ color: 'rgba(255,255,255,.6)' }}>
                  Méthode NOX
                </span>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
