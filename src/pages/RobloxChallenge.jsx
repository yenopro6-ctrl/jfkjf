import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { ErrorPanel, Icon, Loader, useAsync, useDocumentTitle } from '../ui.jsx';

const MAX_PLACE_BYTES = 8 * 1024 * 1024;
const MAX_SHOT_BYTES = 2 * 1024 * 1024;
const MAX_SHOTS = 3;

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Lecture impossible : ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function formatKb(bytes) {
  if (!bytes) return '0 Ko';
  return `${Math.round(bytes / 1024)} Ko`;
}

export default function RobloxChallenge() {
  const { trackSlug, challengeSlug } = useParams();
  const { user } = useAuth();
  const { data, error, loading, reload } = useAsync(
    () => api.robloxChallenge(trackSlug, challengeSlug),
    [trackSlug, challengeSlug, user?.id],
  );

  const [place, setPlace] = useState(null);
  const [shots, setShots] = useState([]);
  const [luaCode, setLuaCode] = useState(null);
  const [explanation, setExplanation] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [result, setResult] = useState(null);

  useDocumentTitle(data ? data.challenge.title : 'Atelier Roblox');

  if (loading) return <Loader label="Chargement de l’atelier…" />;
  if (error) return <ErrorPanel message={error.message} onRetry={reload} />;

  const { track, challenge, unlocked, validated, previousSubmission } = data;
  const lua = challenge.luaExercise;
  const effectiveLua = luaCode === null ? lua?.starterCode || '' : luaCode;
  const proof = challenge.proof || {};
  const minShots = proof.minScreenshots || 2;
  const minExplanation = proof.minExplanation || 200;

  const nextSlug = result?.nextChallenge?.slug || challenge.nextChallengeSlug;

  function onPlaceChange(event) {
    const file = event.target.files?.[0];
    setFormError('');
    if (!file) {
      setPlace(null);
      return;
    }
    if (!/\.(rbxlx|xml)$/i.test(file.name)) {
      setFormError('Exportez votre place en XML : File → Save to File As… puis choisissez .rbxlx.');
      setPlace(null);
      return;
    }
    if (file.size > MAX_PLACE_BYTES) {
      setFormError('Le fichier dépasse 8 Mo. Supprimez les assets inutiles avant d’exporter.');
      setPlace(null);
      return;
    }
    setPlace(file);
  }

  function onShotsChange(event) {
    const files = Array.from(event.target.files || []);
    setFormError('');
    if (files.length > MAX_SHOTS) {
      setFormError(`Joignez au maximum ${MAX_SHOTS} captures d’écran.`);
      return;
    }
    const tooBig = files.find((file) => file.size > MAX_SHOT_BYTES);
    if (tooBig) {
      setFormError(`La capture « ${tooBig.name} » dépasse 2 Mo.`);
      return;
    }
    setShots(files);
  }

  async function onSubmit(event) {
    event.preventDefault();
    setFormError('');
    if (!place) {
      setFormError('Joignez votre fichier .rbxlx exporté depuis Roblox Studio.');
      return;
    }
    setBusy(true);
    try {
      const payload = {
        place: { name: place.name, data: await readAsDataUrl(place) },
        screenshots: await Promise.all(
          shots.map(async (shot) => ({ name: shot.name, data: await readAsDataUrl(shot) })),
        ),
        luaCode: effectiveLua,
        explanation,
      };
      const { data: response } = await api.robloxSubmit(track.slug, challenge.slug, payload);
      setResult(response);
      if (response?.passed) {
        setPlace(null);
        setShots([]);
        setExplanation('');
      }
    } catch (submitError) {
      setFormError(submitError.message);
    } finally {
      setBusy(false);
    }
  }

  const checks = result?.checks || [];

  return (
    <div className="page">
      <div className="container">
        <nav className="breadcrumb">
          <Link to="/roblox">Roblox Lab</Link> <span>/</span>{' '}
          <Link to={`/roblox/${track.slug}`}>{track.title}</Link> <span>/</span>{' '}
          <span>Défi {challenge.order}</span>
        </nav>

        <div className="page-head">
          <div>
            <span className="eyebrow">
              {track.project} · Défi {challenge.order} / {challenge.total}
            </span>
            <h1>{challenge.title}</h1>
            <p className="lead">{challenge.summary}</p>
            <div className="lab-meta">
              <span>
                <Icon name="clock" size={12} /> {challenge.minutes} min
              </span>
              <span>{challenge.xp} XP</span>
              <span>{challenge.objectives.length} objectifs</span>
              {validated && <span className="tag tag--ok">Déjà validé</span>}
            </div>
          </div>
        </div>

        {!unlocked && (
          <div className="locked-panel">
            <Icon name="lock" size={22} />
            <div>
              <h3>Défi verrouillé</h3>
              <p className="small muted">
                Validez d’abord le défi précédent : la progression se débloque après vérification réussie.
              </p>
              <Link className="btn btn--sm" to={`/roblox/${track.slug}`}>
                Retour au parcours
              </Link>
            </div>
          </div>
        )}

        {unlocked && (
          <div className="lab-two-col" style={{ marginTop: 24 }}>
            <div className="stack">
              <section className="card">
                <span className="eyebrow">Le projet à construire</span>
                <div className="prose" style={{ marginTop: 10 }}>
                  {challenge.brief.map((paragraph) => (
                    <p key={paragraph.slice(0, 40)}>{paragraph}</p>
                  ))}
                </div>
              </section>

              <section className="card">
                <span className="eyebrow">Étapes de construction</span>
                <ol className="lab-steps" style={{ marginTop: 12 }}>
                  {challenge.steps.map((step) => (
                    <li key={step.slice(0, 40)}>{step}</li>
                  ))}
                </ol>
              </section>

              <section className="card">
                <span className="eyebrow">Objectifs vérifiés par le serveur</span>
                <ul className="lab-objectives" style={{ marginTop: 12 }}>
                  {challenge.objectives.map((objective) => (
                    <li key={objective.id}>
                      <Icon name="check" size={14} />
                      <span>{objective.label}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {lua && (
                <section className="card">
                  <span className="eyebrow">Exercice Lua</span>
                  <h3 style={{ marginTop: 8 }}>{lua.title}</h3>
                  <p className="small muted">{lua.prompt}</p>
                  <div className="code">
                    <div className="code__head">
                      <span>Script de départ</span>
                      <span>Luau</span>
                    </div>
                    <pre>
                      <code>{lua.starterCode}</code>
                    </pre>
                  </div>
                  <p className="tiny muted" style={{ marginTop: 10 }}>
                    Le script doit contenir au moins {lua.minLines} lignes utiles et :{' '}
                    {lua.patterns.map((item) => item.label).join(' · ')}.
                  </p>
                </section>
              )}

              <section className="card">
                <details className="lab-hints">
                  <summary>Indices de construction ({challenge.hints.length})</summary>
                  <ul>
                    {challenge.hints.map((hint) => (
                      <li key={hint.slice(0, 40)}>{hint}</li>
                    ))}
                  </ul>
                </details>
              </section>

              {previousSubmission && !result && (
                <section className="card card--flat">
                  <span className="eyebrow">Dernière tentative</span>
                  <p className="small muted" style={{ marginTop: 8 }}>
                    Statut : {previousSubmission.status} · score {previousSubmission.score}/
                    {previousSubmission.maxScore}
                  </p>
                  {previousSubmission.blockers?.length > 0 && (
                    <ul className="lab-objectives" style={{ marginTop: 10 }}>
                      {previousSubmission.blockers.slice(0, 4).map((blocker) => (
                        <li key={blocker}>
                          <Icon name="close" size={14} />
                          <span>{blocker}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}
            </div>

            <aside className="stack">
              <section className="card">
                <span className="eyebrow">Envoyer mon projet</span>
                <form className="lab-form" style={{ marginTop: 12 }} onSubmit={onSubmit}>
                  <div className="field">
                    <label htmlFor="place">Fichier de place (.rbxlx)</label>
                    <div className="lab-upload">
                      <input
                        id="place"
                        type="file"
                        accept=".rbxlx,.xml"
                        onChange={onPlaceChange}
                      />
                      <p className="lab-file-name">
                        {place ? `${place.name} · ${formatKb(place.size)}` : 'Aucun fichier sélectionné'}
                      </p>
                    </div>
                  </div>

                  {lua && (
                    <div className="field">
                      <label htmlFor="lua">Votre script Lua</label>
                      <textarea
                        id="lua"
                        className="textarea code-input"
                        rows={8}
                        spellCheck={false}
                        value={effectiveLua}
                        onChange={(event) => setLuaCode(event.target.value)}
                      />
                    </div>
                  )}

                  <div className="field">
                    <label htmlFor="shots">Captures d’écran (Studio, {minShots} minimum)</label>
                    <div className="lab-upload">
                      <input
                        id="shots"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        multiple
                        onChange={onShotsChange}
                      />
                      <p className="lab-file-name">
                        {shots.length
                          ? shots.map((shot) => `${shot.name} (${formatKb(shot.size)})`).join(' · ')
                          : 'Aucune capture sélectionnée'}
                      </p>
                    </div>
                  </div>

                  <div className="field">
                    <label htmlFor="explanation">Expliquez votre construction</label>
                    <textarea
                      id="explanation"
                      className="textarea"
                      rows={6}
                      value={explanation}
                      placeholder="Décrivez vos choix : comment vous avez placé vos pièces, nommé vos objets, écrit votre script…"
                      onChange={(event) => setExplanation(event.target.value)}
                    />
                    <p className="tiny muted">
                      {explanation.trim().length} / {minExplanation} caractères minimum, dans vos propres mots.
                    </p>
                  </div>

                  {formError && (
                    <div className="alert alert--error" role="alert">
                      {formError}
                    </div>
                  )}

                  <button type="submit" className="btn btn--block" disabled={busy}>
                    {busy ? 'Vérification en cours…' : 'Soumettre mon projet'}
                    <Icon name="arrow" size={16} />
                  </button>
                  <p className="tiny muted" style={{ margin: 0 }}>
                    Anti-copie : un fichier importé ou déjà vu n’est pas validé. Vos preuves sont conservées avec
                    votre soumission.
                  </p>
                </form>
              </section>

              {result && (
                <section className={`card ${result.passed ? '' : 'card--flat'}`}>
                  <div className="lab-score">
                    <div>
                      <div className="lab-score__value">
                        {result.score}/{result.maxScore}
                      </div>
                      <p className="tiny muted" style={{ margin: '6px 0 0' }}>
                        {result.passed ? 'Projet validé' : 'Projet non validé'}
                      </p>
                    </div>
                    <div>
                      {result.passed ? (
                        <span className="tag tag--ok">
                          <Icon name="check" size={12} /> +{result.xpAwarded || challenge.xp} XP
                        </span>
                      ) : (
                        <span className="tag tag--lock">À retravailler</span>
                      )}
                    </div>
                  </div>

                  {result.blockers?.length > 0 && (
                    <div className="alert alert--error" style={{ marginTop: 14 }} role="alert">
                      <strong>Ce qui bloque la validation</strong>
                      <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
                        {result.blockers.map((blocker) => (
                          <li key={blocker} className="small">
                            {blocker}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="lab-checks" style={{ marginTop: 14 }}>
                    {checks.map((check) => (
                      <div
                        key={`${check.id || check.label}-${check.passed ? 'ok' : 'ko'}`}
                        className={`lab-check ${check.passed ? 'lab-check--ok' : 'lab-check--ko'}`}
                      >
                        <Icon name={check.passed ? 'check' : 'close'} size={14} />
                        <div>
                          <div>{check.label}</div>
                          {check.detail && (
                            <p className="tiny muted" style={{ margin: '3px 0 0' }}>
                              {check.detail}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {result.passed && (
                    <div className="row" style={{ gap: 10, marginTop: 16 }}>
                      {nextSlug ? (
                        <Link className="btn btn--sm" to={`/roblox/${track.slug}/${nextSlug}`}>
                          Défi suivant <Icon name="arrow" size={16} />
                        </Link>
                      ) : (
                        <Link className="btn btn--sm" to={`/roblox/${track.slug}`}>
                          Parcours terminé <Icon name="check" size={16} />
                        </Link>
                      )}
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => setResult(null)}>
                        Rester ici
                      </button>
                    </div>
                  )}
                </section>
              )}
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
