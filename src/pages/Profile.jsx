import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { Icon, Loader, ProgressBar, formatDate, useAsync, useDocumentTitle } from '../ui.jsx';

const GOALS = [
  'Apprendre à programmer',
  'Créer un jeu Roblox',
  'Créer un jeu Unreal Engine',
  'Devenir développeur web',
  'Progresser en design graphique',
  'Découvrir la 3D',
];

export default function Profile() {
  const { user, loading: authLoading, refresh } = useAuth();
  useDocumentTitle('Mon profil');

  if (authLoading) {
    return (
      <div className="page">
        <div className="container">
          <Loader label="Chargement du profil…" />
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/connexion" replace state={{ from: '/profil' }} />;

  return <ProfileInner onSaved={refresh} />;
}

function ProfileInner({ onSaved }) {
  const { user, logout } = useAuth();
  const { data, loading, error } = useAsync(() => api.dashboard(), [user?.id]);

  const [form, setForm] = useState({ name: user.name, goal: user.goal || GOALS[0], avatar: user.avatar || '' });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');

  useEffect(() => {
    setForm({ name: user.name, goal: user.goal || GOALS[0], avatar: user.avatar || '' });
  }, [user.name, user.goal, user.avatar]);

  async function onSubmit(event) {
    event.preventDefault();
    setProblem('');
    setNotice('');
    setSaving(true);
    try {
      await api.updateProfile({
        name: form.name.trim(),
        goal: form.goal,
        avatar: form.avatar.trim().toUpperCase().slice(0, 2),
      });
      await onSaved();
      setNotice('Profil mis à jour.');
    } catch (requestError) {
      setProblem(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  const stats = data?.stats;

  return (
    <div className="page">
      <section className="section section--tight">
        <div className="container">
          <div className="breadcrumb">
            <Link to="/espace">Mon espace</Link> <span>/</span> <span className="strong">Profil</span>
          </div>

          <div className="dashboard-grid">
            <div className="stack" style={{ gap: 20 }}>
              <div className="card card--flat">
                <div className="row" style={{ gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="avatar avatar--lg">{user.avatar || 'NX'}</span>
                  <div>
                    <h1 style={{ fontSize: '1.5rem' }}>{user.name}</h1>
                    <p className="small muted" style={{ marginTop: 4 }}>{user.email}</p>
                    <p className="tiny muted" style={{ marginTop: 6 }}>
                      Membre depuis {formatDate(user.createdAt)}
                    </p>
                  </div>
                  <div style={{ marginLeft: 'auto' }}>
                    {user.plan === 'premium' ? (
                      <span className="badge-premium">
                        <Icon name="crown" size={13} /> Premium
                      </span>
                    ) : (
                      <span className="tag">Compte gratuit</span>
                    )}
                  </div>
                </div>
              </div>

              <form className="card" onSubmit={onSubmit}>
                <h2 style={{ fontSize: '1.15rem' }}>Informations personnelles</h2>
                <p className="small muted" style={{ marginTop: 6 }}>
                  Ces informations personnalisent votre espace membre.
                </p>

                <div className="field" style={{ marginTop: 18 }}>
                  <label htmlFor="name">Nom complet</label>
                  <input
                    id="name"
                    className="input"
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    minLength={2}
                    maxLength={60}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="email">Adresse e-mail</label>
                  <input id="email" className="input" value={user.email} disabled />
                  <p className="tiny muted" style={{ marginTop: 6 }}>
                    La modification de l’e-mail sera disponible avec la vérification d’adresse.
                  </p>
                </div>
                <div className="row" style={{ gap: 14, flexWrap: 'wrap' }}>
                  <div className="field" style={{ flex: '1 1 160px' }}>
                    <label htmlFor="avatar">Initiales</label>
                    <input
                      id="avatar"
                      className="input"
                      value={form.avatar}
                      maxLength={2}
                      onChange={(event) => setForm({ ...form, avatar: event.target.value })}
                      placeholder={user.name.slice(0, 2).toUpperCase()}
                    />
                  </div>
                  <div className="field" style={{ flex: '2 1 240px' }}>
                    <label htmlFor="goal">Objectif d’apprentissage</label>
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
                </div>

                {problem && <div className="alert alert--error">{problem}</div>}
                {notice && <div className="alert alert--ok">{notice}</div>}

                <button type="submit" className="btn" disabled={saving} style={{ marginTop: 16 }}>
                  {saving ? 'Enregistrement…' : 'Enregistrer les modifications'}
                </button>
              </form>
            </div>

            <aside className="stack" style={{ gap: 18 }}>
              <div className="side-panel">
                <h3 style={{ fontSize: '1rem' }}>Ma progression</h3>
                {loading ? (
                  <p className="small muted" style={{ marginTop: 10 }}>Calcul…</p>
                ) : error ? (
                  <p className="small muted" style={{ marginTop: 10 }}>Progression indisponible.</p>
                ) : (
                  <>
                    <p className="stat__value" style={{ marginTop: 10 }}>
                      {stats.overallPercent}
                      <span className="stat__suffix">%</span>
                    </p>
                    <ProgressBar value={stats.overallPercent} />
                    <ul className="detail-list" style={{ marginTop: 14 }}>
                      <li>{stats.completedLessons} leçons terminées sur {stats.totalLessons}</li>
                      <li>{stats.coursesStarted} cours commencés · {stats.coursesFinished} terminés</li>
                      <li>{stats.quizzesPassed} quiz validés · score moyen {stats.averageScore}%</li>
                      <li>{stats.minutesLearned} minutes d’apprentissage</li>
                    </ul>
                  </>
                )}
                <Link className="link small" to="/espace" style={{ display: 'inline-block', marginTop: 14 }}>
                  Voir mon tableau de bord →
                </Link>
              </div>

              <div className="side-panel">
                <h3 style={{ fontSize: '1rem' }}>Abonnement</h3>
                <p className="small muted" style={{ marginTop: 8 }}>
                  {user.plan === 'premium'
                    ? 'NOX Premium actif : tous les parcours sont débloqués.'
                    : 'Compte gratuit : 4 parcours accessibles, sans limite de temps.'}
                </p>
                <Link className="btn btn--soft btn--sm" to="/premium" style={{ marginTop: 12 }}>
                  {user.plan === 'premium' ? 'Gérer mon offre' : 'Découvrir Premium'}
                </Link>
              </div>

              <div className="side-panel">
                <h3 style={{ fontSize: '1rem' }}>Session</h3>
                <p className="small muted" style={{ marginTop: 8 }}>
                  Déconnectez-vous sur les appareils partagés.
                </p>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  style={{ marginTop: 12 }}
                  onClick={async () => {
                    await logout();
                    window.location.assign('/');
                  }}
                >
                  Se déconnecter
                </button>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
