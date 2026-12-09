import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { Icon, useDocumentTitle } from '../ui.jsx';

const GOALS = [
  'Apprendre à programmer',
  'Créer un jeu Roblox',
  'Créer un jeu Unreal Engine',
  'Devenir développeur web',
  'Progresser en design graphique',
  'Découvrir la 3D',
];

export default function Register() {
  useDocumentTitle('Créer un compte');
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/espace';

  const [form, setForm] = useState({ name: '', email: '', password: '', goal: GOALS[0] });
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
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        goal: form.goal,
      });
      navigate('/espace', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  const strength = (() => {
    const value = form.password;
    let score = 0;
    if (value.length >= 8) score += 1;
    if (/[a-zA-Z]/.test(value)) score += 1;
    if (/\d/.test(value)) score += 1;
    if (/[^a-zA-Z0-9]/.test(value)) score += 1;
    return score;
  })();

  return (
    <div className="page">
      <section className="section">
        <div className="container">
          <div className="auth">
            <div className="auth__form-wrap">
              <div className="auth__form">
                <span className="eyebrow">Inscription gratuite</span>
                <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.1rem)', marginTop: 10 }}>Créer mon compte</h1>
                <p className="muted small" style={{ marginTop: 8 }}>
                  Accédez aux cours gratuits et enregistrez votre progression. Aucune carte bancaire.
                </p>

                <form onSubmit={onSubmit} style={{ marginTop: 22 }} noValidate>
                  <div className="field">
                    <label htmlFor="name">Nom complet</label>
                    <input
                      id="name"
                      className="input"
                      type="text"
                      autoComplete="name"
                      required
                      minLength={2}
                      maxLength={60}
                      value={form.name}
                      onChange={(event) => setForm({ ...form, name: event.target.value })}
                      placeholder="Amina Diallo"
                    />
                  </div>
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
                      autoComplete="new-password"
                      required
                      minLength={8}
                      value={form.password}
                      onChange={(event) => setForm({ ...form, password: event.target.value })}
                      placeholder="8 caractères minimum"
                    />
                    <div className="row" style={{ gap: 6, marginTop: 8 }}>
                      {[1, 2, 3, 4].map((level) => (
                        <span
                          key={level}
                          style={{
                            height: 3,
                            flex: 1,
                            borderRadius: 999,
                            background: strength >= level ? 'var(--ink)' : 'var(--line)',
                          }}
                        />
                      ))}
                    </div>
                    <p className="tiny muted" style={{ marginTop: 6 }}>
                      8 caractères minimum, avec au moins une lettre et un chiffre.
                    </p>
                  </div>
                  <div className="field">
                    <label htmlFor="goal">Votre objectif</label>
                    <select
                      id="goal"
                      className="select"
                      value={form.goal}
                      onChange={(event) => setForm({ ...form, goal: event.target.value })}
                    >
                      {GOALS.map((goal) => (
                        <option key={goal} value={goal}>
                          {goal}
                        </option>
                      ))}
                    </select>
                  </div>

                  {error && (
                    <div className="alert alert--error" role="alert">
                      {error}
                    </div>
                  )}

                  <button type="submit" className="btn btn--block" disabled={busy} style={{ marginTop: 18 }}>
                    {busy ? 'Création…' : 'Créer mon compte'}
                    <Icon name="arrow" size={16} />
                  </button>
                </form>

                <p className="small muted" style={{ marginTop: 18 }}>
                  Déjà membre ?{' '}
                  <Link className="link" to="/connexion">
                    Se connecter
                  </Link>
                </p>
                <p className="tiny muted" style={{ marginTop: 10 }}>
                  En créant un compte, vous acceptez nos conditions d’utilisation. Vos données restent sur
                  l’infrastructure de NOX ACADEMY.
                </p>
              </div>
            </div>

            <aside className="auth__aside">
              <div>
                <span className="eyebrow" style={{ color: 'rgba(255,255,255,.7)' }}>
                  Inclus dès l’inscription
                </span>
                <h2 style={{ color: '#fff', marginTop: 14, fontSize: '1.9rem' }}>
                  Quatre parcours gratuits, sans limite de temps.
                </h2>
                <ul className="detail-list" style={{ marginTop: 16, color: 'rgba(255,255,255,.8)' }}>
                  <li>Python — les fondamentaux</li>
                  <li>HTML — structurer une page</li>
                  <li>CSS — mettre en forme</li>
                  <li>JavaScript — rendre la page vivante</li>
                </ul>
              </div>
              <div className="auth__quote">
                <p>« Commencez petit, mais commencez aujourd’hui. »</p>
                <span className="tiny" style={{ color: 'rgba(255,255,255,.6)' }}>
                  NOX ACADEMY
                </span>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
