import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { ErrorPanel, Icon, Loader, ProgressBar, useAsync, useDocumentTitle } from '../ui.jsx';

export default function RobloxTrack() {
  const { trackSlug } = useParams();
  const { user } = useAuth();
  const { data, error, loading, reload } = useAsync(
    () => api.robloxTrack(trackSlug),
    [trackSlug, user?.id],
  );

  if (loading) return <Loader label="Chargement du parcours…" />;
  if (error) return <ErrorPanel message={error.message} onRetry={reload} />;

  const { track } = data;
  const challenges = track.challenges || [];
  const done = track.validated ?? track.validatedCount ?? 0;
  const total = track.total ?? track.totalChallenges ?? challenges.length;
  const percent = track.percent ?? (total ? Math.round((done / total) * 100) : 0);

  return (
    <div className="page">
      <div className="container">
        <nav className="breadcrumb">
          <Link to="/roblox">Roblox Lab</Link> <span>/</span> <span>{track.title}</span>
        </nav>

        <section className="course-hero">
          <div>
            <span className="eyebrow">{track.level}</span>
            <h1>{track.title}</h1>
            <p className="lead">{track.tagline}</p>
            <p className="small muted">{track.description}</p>
            <div className="lab-meta">
              <span>Projet : {track.project}</span>
              <span>{challenges.length} défis</span>
              <span>{done} validés</span>
              <span>{track.starter?.name || 'Terrain vierge'}</span>
            </div>
            <div style={{ marginTop: 16, maxWidth: 420 }}>
              <ProgressBar value={percent} accent label={`${done} / ${total} défis validés`} />
            </div>
          </div>
          <aside className="course-hero__side">
            <div className="side-panel">
              <h3>Terrain de départ</h3>
              <p className="small muted">{track.starter?.description || 'Place vierge fournie.'}</p>
              {user ? (
                <a className="btn btn--soft btn--sm btn--block" href={track.starterDownload}>
                  Télécharger le terrain vierge
                </a>
              ) : (
                <Link className="btn btn--soft btn--sm btn--block" to="/connexion">
                  Se connecter pour télécharger
                </Link>
              )}
              <p className="tiny muted" style={{ marginTop: 10 }}>
                Ouvrez le fichier dans Roblox Studio, construisez, puis exportez votre place en .rbxlx.
              </p>
            </div>
          </aside>
        </section>

        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">Ateliers</span>
              <h2>Les défis du parcours</h2>
              <p className="small muted">Chaque défi validé débloque le suivant.</p>
            </div>
          </div>

          <div className="stack">
            {challenges.map((challenge) => {
              const state = challenge.validated ? 'done' : challenge.unlocked ? 'open' : 'locked';
              return (
                <article className="lesson-row" key={challenge.slug}>
                  <div
                    className={`lesson-row__index ${state === 'done' ? 'lesson-row__index--done' : ''}`}
                  >
                    {state === 'done' ? <Icon name="check" size={16} /> : challenge.order}
                  </div>
                  <div className="lesson-row__body">
                    <div className="row row--between">
                      <h3 style={{ margin: 0 }}>{challenge.title}</h3>
                      {state === 'done' && <span className="tag tag--ok">Validé</span>}
                      {state === 'open' && <span className="tag">À faire</span>}
                      {state === 'locked' && (
                        <span className="tag tag--lock">
                          <Icon name="lock" size={12} /> Verrouillé
                        </span>
                      )}
                    </div>
                    <p className="small muted" style={{ margin: '6px 0 10px' }}>
                      {challenge.summary}
                    </p>
                    <div className="lab-meta">
                      <span>
                        <Icon name="clock" size={12} /> {challenge.minutes} min
                      </span>
                      <span>{challenge.xp} XP</span>
                      <span>{challenge.objectiveCount} objectifs</span>
                      <span>Exercice Lua</span>
                    </div>
                  </div>
                  <div>
                    {state === 'locked' ? (
                      <span className="lesson-row__lock">
                        <Icon name="lock" size={16} />
                      </span>
                    ) : (
                      <Link className="btn btn--ghost btn--sm" to={`/roblox/${track.slug}/${challenge.slug}`}>
                        {state === 'done' ? 'Revoir' : 'Ouvrir'} <Icon name="arrow" size={16} />
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
