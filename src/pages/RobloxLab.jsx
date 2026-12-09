import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { ErrorPanel, Icon, Loader, ProgressBar, useAsync, useDocumentTitle } from '../ui.jsx';

const METHOD = [
  {
    icon: 'play',
    title: '1. Vous partez d’un terrain vierge',
    text: 'Téléchargez la place vide du parcours et ouvrez-la dans Roblox Studio. Aucune map toute faite : tout ce que contient le jeu final, vous le construisez.',
  },
  {
    icon: 'cube',
    title: '2. Vous construisez et vous codez',
    text: 'Chaque défi décrit les objectifs à atteindre et un exercice Lua. Vous placez vos pièces, vous nommez vos objets et vous écrivez vos scripts.',
  },
  {
    icon: 'check',
    title: '3. Vous exportez votre place (.rbxlx)',
    text: 'Dans Studio : File → Save to File As… Le fichier .rbxlx contient réellement votre arbre d’instances et vos scripts.',
  },
  {
    icon: 'shield',
    title: '4. La vérification analyse votre fichier',
    text: 'Le serveur lit vos instances, vos noms, vos hauteurs et vos scripts, puis compare avec les objectifs du défi. Plus vos captures et votre explication personnelle.',
  },
];

function trackPercent(track) {
  if (typeof track.percent === 'number') return track.percent;
  const done = track.validated ?? track.validatedCount ?? 0;
  const total = track.total ?? track.totalChallenges ?? track.challengeCount ?? 0;
  return total ? Math.round((done / total) * 100) : 0;
}

export default function RobloxLab() {
  useDocumentTitle('Roblox Lab');
  const { user } = useAuth();
  const { data, error, loading, reload } = useAsync(() => api.robloxOverview(), [user?.id]);

  if (loading) return <Loader label="Chargement du Roblox Lab…" />;
  if (error) return <ErrorPanel message={error.message} onRetry={reload} />;

  const { tracks = [], progress = {}, starters = [], proofRules = {} } = data || {};
  const totalChallenges = progress.totalChallenges || 0;
  const validated = progress.validated || 0;
  const percent = totalChallenges ? Math.round((validated / totalChallenges) * 100) : 0;
  const xpToNext = progress.nextLevel ? Math.max(progress.nextLevel.minXp - (progress.xp || 0), 0) : 0;
  const badges = progress.badges || [];

  return (
    <div className="page">
      <div className="container">
        <section className="lab-hero">
          <div>
            <span className="eyebrow">NOX ROBLOX LAB</span>
            <h1 className="lab-hero__title">Construisez vos propres jeux Roblox, défi par défi</h1>
            <p className="lead">
              Cinq projets complets — Obby, Tycoon, Simulator, Survie et Jeu complet — découpés en ateliers de
              construction. Vous partez d’un terrain vierge, vous bâtissez chaque map vous-même et vous validez
              vos objectifs avec votre fichier Roblox Studio.
            </p>
            <div className="chips">
              <span className="chip">5 parcours</span>
              <span className="chip">{totalChallenges || 25} défis</span>
              <span className="chip">Terrains vierges fournis</span>
              <span className="chip">Exercices Lua</span>
              <span className="chip">Anti-copie</span>
            </div>
            {!user && (
              <div className="alert alert--info" style={{ marginTop: 18 }}>
                Créez un compte gratuit pour télécharger les terrains de départ et envoyer vos projets.
                <div style={{ marginTop: 12 }}>
                  <Link className="btn btn--sm" to="/inscription">
                    Créer mon compte <Icon name="arrow" size={16} />
                  </Link>
                </div>
              </div>
            )}
          </div>

          <aside className="lab-hero__stats">
            <div className="lab-level">
              <span className="lab-level__name">
                Niveau {progress.level?.level || 1} · {progress.level?.name || 'Explorateur'}
              </span>
              <span className="lab-level__xp">{progress.xp || 0} XP</span>
            </div>
            <ProgressBar value={percent} accent label={`${validated} / ${totalChallenges || 25} défis validés`} />
            <div className="lab-meta">
              <span>{progress.luaValidated || 0} scripts Lua validés</span>
              <span>{badges.filter((badge) => badge.earned).length} badges</span>
              <span>{(progress.completedTracks || []).length} parcours terminés</span>
            </div>
            {progress.nextLevel && (
              <p className="tiny muted" style={{ margin: 0 }}>
                Encore {xpToNext} XP pour atteindre « {progress.nextLevel.name} ».
              </p>
            )}
          </aside>
        </section>

        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">Parcours</span>
              <h2>Les cinq projets</h2>
            </div>
          </div>
          <div className="lab-tracks">
            {tracks.map((track) => {
              const done = track.validated ?? track.validatedCount ?? 0;
              const total = track.total ?? track.totalChallenges ?? track.challengeCount ?? 0;
              const next = track.nextChallenge;
              return (
                <article className="lab-track" key={track.slug}>
                  <div className="lab-track__icon">
                    <Icon name={track.icon || 'gamepad'} size={24} />
                  </div>
                  <div>
                    <div className="lab-track__title">{track.title}</div>
                    <p className="small muted" style={{ margin: '0 0 6px' }}>
                      {track.description || track.tagline}
                    </p>
                    <div className="lab-meta">
                      <span>Projet : {track.project}</span>
                      <span>{track.level}</span>
                      <span>
                        {done} / {total} défis
                      </span>
                      {next && <span>Prochain : {next.title}</span>}
                    </div>
                    <div style={{ marginTop: 12, maxWidth: 420 }}>
                      <ProgressBar value={trackPercent(track)} />
                    </div>
                  </div>
                  <Link className="btn btn--ghost btn--sm" to={`/roblox/${track.slug}`}>
                    {done ? 'Continuer' : 'Commencer'} <Icon name="arrow" size={16} />
                  </Link>
                </article>
              );
            })}
          </div>
        </section>

        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">Progression</span>
              <h2>Niveaux et badges</h2>
              <p className="small muted">
                Chaque défi validé rapporte de l’XP et fait progresser d’un niveau. Les badges se débloquent
                automatiquement selon vos validations.
              </p>
            </div>
          </div>
          <div className="lab-badges">
            {badges.map((badge) => (
              <div
                key={badge.id}
                className={`badge-tile ${badge.earned ? 'badge-tile--earned' : ''}`}
              >
                <div className="badge-tile__icon">
                  <Icon name={badge.icon || 'star'} size={18} />
                </div>
                <div>
                  <div className="badge-tile__name">{badge.name}</div>
                  <p className="tiny muted" style={{ margin: '4px 0 0' }}>
                    {badge.description}
                  </p>
                  <p className="tiny muted" style={{ margin: '6px 0 0' }}>
                    {badge.earned ? 'Obtenu' : `${badge.current} / ${badge.target}`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">Terrains de départ</span>
              <h2>Vos places vierges</h2>
              <p className="small muted">
                Chaque modèle contient uniquement une baseplate, un point d’apparition et les dossiers à remplir.
              </p>
            </div>
          </div>
          <div className="grid-cards">
            {starters.map((starter) => (
              <div className="card" key={starter.key}>
                <div className="icon-chip">
                  <Icon name="cube" size={18} />
                </div>
                <h3 style={{ marginTop: 12 }}>{starter.name}</h3>
                <p className="small muted">{starter.description}</p>
                {user ? (
                  <a className="btn btn--soft btn--sm" href={`/api/roblox/starter/${starter.key}`}>
                    Télécharger le .rbxlx
                  </a>
                ) : (
                  <Link className="btn btn--soft btn--sm" to="/connexion">
                    Se connecter pour télécharger
                  </Link>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">Règles de validation</span>
              <h2>Comment votre projet est vérifié</h2>
            </div>
          </div>
          <div className="grid-cards">
            {METHOD.map((item) => (
              <div className="card card--flat" key={item.title}>
                <div className="icon-chip">
                  <Icon name={item.icon} size={18} />
                </div>
                <h3 style={{ marginTop: 12 }}>{item.title}</h3>
                <p className="small muted">{item.text}</p>
              </div>
            ))}
          </div>
          <div className="alert alert--info" style={{ marginTop: 18 }}>
            <strong>Anti-copie.</strong> Un projet simplement importé n’est jamais validé : le fichier est analysé
            (empreinte, taille, pièces copiées, scripts d’import comme <code>InsertService:LoadAsset</code>), vos
            captures doivent être authentiques et votre explication doit décrire votre propre construction.
            Minimum {proofRules.minScreenshots || 2} captures et {proofRules.minExplanation || 200} caractères
            d’explication personnelle.
          </div>
        </section>
      </div>
    </div>
  );
}
