import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { ErrorPanel, Icon, Loader, ProgressBar, useAsync, useDocumentTitle } from '../ui.jsx';

/* ------------------------------------------------------------- exercice --- */

const stripComments = (text) =>
  String(text)
    .split('\n')
    .filter((line) => !/^\s*(#|\/\/)/.test(line))
    .join('\n');

const normalize = (text) =>
  stripComments(text)
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}();:,=<>])\s*/g, '$1')
    .trim()
    .toLowerCase();

function Exercise({ block }) {
  const [value, setValue] = useState(block.starter || '');
  const [feedback, setFeedback] = useState(null);
  const [solution, setSolution] = useState(false);

  const previewDoc = useMemo(() => {
    if (!block.preview) return null;
    return `<!doctype html><html lang="fr"><head><meta charset="utf-8" /><style>
      body{font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;margin:16px;color:#111;line-height:1.55}
      h1,h2,h3{letter-spacing:-0.02em}img{max-width:100%}a{color:#3730a3}
    </style></head><body>${value}</body></html>`;
  }, [block.preview, value]);

  function check() {
    const ok = normalize(value) === normalize(block.solution);
    setFeedback(
      ok
        ? { ok: true, message: 'Votre réponse correspond à la solution attendue. Bien joué.' }
        : {
            ok: false,
            message:
              'Pas encore : votre réponse diffère de la solution proposée. Comparez avec la solution puis ajustez votre code.',
          },
    );
  }

  return (
    <div className="exercise">
      <div className="exercise__head">
        <Icon name="code" size={16} />
        <strong>{block.title || 'Exercice'}</strong>
      </div>
      <p className="small muted">{block.instructions}</p>
      <textarea
        className="textarea"
        spellCheck="false"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        rows={Math.min(12, Math.max(4, value.split('\n').length + 1))}
        aria-label="Zone de saisie de l’exercice"
      />
      <div className="exercise__actions">
        <button type="button" className="btn btn--sm" onClick={check}>
          Vérifier
        </button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setSolution((state) => !state)}>
          {solution ? 'Masquer la solution' : 'Voir la solution'}
        </button>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={() => {
            setValue(block.starter || '');
            setFeedback(null);
            setSolution(false);
          }}
        >
          Réinitialiser
        </button>
      </div>
      {feedback && (
        <div className={`feedback${feedback.ok ? ' feedback--ok' : ' feedback--warn'}`}>
          <Icon name={feedback.ok ? 'check' : 'spark'} size={15} /> {feedback.message}
        </div>
      )}
      {solution && (
        <div className="solution">
          <div className="code__head">
            <span>solution</span>
          </div>
          <pre>
            <code>{block.solution}</code>
          </pre>
        </div>
      )}
      {previewDoc && (
        <div className="preview-frame">
          <span className="preview__label">Aperçu du rendu</span>
          <iframe title="Aperçu de votre code" srcDoc={previewDoc} sandbox="allow-scripts" />
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- blocs --- */

function Block({ block }) {
  if (block.t === 'p') return <p>{block.text}</p>;
  if (block.t === 'h') return <h3>{block.text}</h3>;
  if (block.t === 'list') {
    return (
      <ul>
        {block.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }
  if (block.t === 'code') {
    return (
      <div className="code">
        <div className="code__head">
          <span>{block.lang || 'code'}</span>
          <span>exemple</span>
        </div>
        <pre>
          <code>{block.code}</code>
        </pre>
      </div>
    );
  }
  if (block.t === 'tip') {
    return (
      <div className="tip">
        <Icon name="spark" size={16} />
        <div>{block.text}</div>
      </div>
    );
  }
  if (block.t === 'exercise') return <Exercise block={block} />;
  return null;
}

/* ----------------------------------------------------------------- page --- */

export default function LessonPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { data, loading, error, reload } = useAsync(() => api.lesson(id), [id, user?.id]);

  const courseSlug = data?.lesson?.courseSlug;
  const courseState = useAsync(async () => (courseSlug ? api.course(courseSlug) : null), [courseSlug, user?.id]);

  const [completed, setCompleted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setCompleted(Boolean(data?.lesson?.completed));
    setNotice('');
  }, [data]);

  useDocumentTitle(data?.lesson?.title || 'Leçon');

  if (loading) {
    return (
      <div className="page">
        <div className="container">
          <Loader label="Chargement de la leçon…" />
        </div>
      </div>
    );
  }

  if (error) {
    const premium = error.status === 403;
    return (
      <div className="page">
        <div className="container" style={{ maxWidth: 640 }}>
          <div className="locked-panel" style={{ padding: 32 }}>
            <Icon name={premium ? 'lock' : 'book'} size={22} />
            <h2 style={{ marginTop: 12 }}>{premium ? 'Leçon Premium' : 'Leçon introuvable'}</h2>
            <p className="muted" style={{ marginTop: 8 }}>
              {premium
                ? 'Cette leçon fait partie d’un parcours NOX Premium. Découvrez les offres pour y accéder.'
                : 'Cette leçon n’existe pas ou plus.'}
            </p>
            <div className="hero__cta" style={{ justifyContent: 'center', marginTop: 18 }}>
              {premium ? (
                <Link className="btn btn--accent" to="/premium">
                  Voir NOX Premium
                </Link>
              ) : (
                <button type="button" className="btn btn--ghost" onClick={reload}>
                  Réessayer
                </button>
              )}
              <Link className="btn btn--ghost" to="/cours">
                Retour au catalogue
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const lesson = data.lesson;
  const course = courseState.data?.course;
  const modules = courseState.data?.modules || [];
  const quiz = courseState.data?.quiz;

  async function toggleComplete() {
    if (!user) {
      navigate('/connexion', { state: { from: location.pathname } });
      return;
    }
    setSaving(true);
    try {
      const result = await api.setLessonProgress(lesson.id, !completed);
      setCompleted(result.completed);
      setNotice(result.completed ? 'Leçon enregistrée comme terminée.' : 'Leçon remise à faire.');
      courseState.reload();
    } catch (requestError) {
      setNotice(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  const nextTarget = lesson.nextId ? `/lecon/${lesson.nextId}` : quiz ? `/quiz/${quiz.id}` : `/cours/${lesson.courseSlug}`;

  return (
    <div className="page">
      <section className="section section--tight">
        <div className="container">
          <div className="breadcrumb">
            <Link to="/cours">Catalogue</Link> <span>/</span>{' '}
            <Link to={`/cours/${lesson.courseSlug}`}>{lesson.courseTitle}</Link> <span>/</span>{' '}
            <span className="strong">Leçon {lesson.position}</span>
          </div>

          <div className="lesson-layout">
            <article className="lesson-main">
              <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
                <span className="tag">{lesson.module}</span>
                <span className="tag">
                  <Icon name="clock" size={12} /> {lesson.duration} min
                </span>
                <span className="tag">
                  Leçon {lesson.position} / {lesson.total}
                </span>
                {completed && <span className="tag tag--ok">Terminée</span>}
              </div>

              <h1 style={{ marginTop: 16, fontSize: 'clamp(1.6rem, 3.2vw, 2.2rem)' }}>{lesson.title}</h1>
              <p className="lead" style={{ marginTop: 8 }}>
                {lesson.summary}
              </p>

              <div className="prose">
                {lesson.blocks.map((block, index) => (
                  <Block key={`${lesson.id}-${index}`} block={block} />
                ))}
              </div>

              {notice && <div className="alert alert--info" style={{ marginTop: 20 }}>{notice}</div>}

              <div className="lesson-nav">
                <button
                  type="button"
                  className={`btn ${completed ? 'btn--ghost' : ''}`}
                  onClick={toggleComplete}
                  disabled={saving}
                >
                  <Icon name="check" size={16} />
                  {saving ? 'Enregistrement…' : completed ? 'Marquer à refaire' : user ? 'Marquer comme terminée' : 'Se connecter pour enregistrer'}
                </button>
                <Link className="btn btn--ghost" to={nextTarget}>
                  {lesson.nextId ? 'Leçon suivante' : quiz ? 'Passer le quiz' : 'Retour au cours'}
                  <Icon name="arrow" size={16} />
                </Link>
              </div>

              <div className="row row--between" style={{ marginTop: 24 }}>
                {lesson.prevId ? (
                  <Link className="link" to={`/lecon/${lesson.prevId}`}>
                    ← Leçon précédente
                  </Link>
                ) : (
                  <span />
                )}
                <Link className="link" to={`/cours/${lesson.courseSlug}`}>
                  Tout le programme
                </Link>
              </div>
            </article>

            <aside className="side-panel">
              <div className="card card--flat">
                <span className="eyebrow">Progression</span>
                {course ? (
                  <>
                    <div style={{ marginTop: 12 }}>
                      <ProgressBar value={course.progress.percent} accent label={course.title} />
                    </div>
                    <p className="tiny muted" style={{ marginTop: 10 }}>
                      {course.progress.completedLessons}/{course.progress.totalLessons} leçons terminées
                    </p>
                  </>
                ) : (
                  <p className="tiny muted" style={{ marginTop: 10 }}>
                    Connectez-vous pour suivre votre progression.
                  </p>
                )}
              </div>

              <div className="side-list">
                {modules.map((module) => (
                  <div key={module.title}>
                    <div className="module__head" style={{ padding: '12px 4px' }}>
                      <h3 style={{ fontSize: '.82rem' }}>{module.title}</h3>
                    </div>
                    {module.lessons.map((entry, index) => (
                      <Link
                        key={entry.id}
                        to={`/lecon/${entry.id}`}
                        className={`lesson-row${entry.id === lesson.id ? ' current' : ''}`}
                        style={{ borderRadius: 10, marginBottom: 4 }}
                      >
                        <span
                          className={`lesson-row__index${entry.completed ? ' lesson-row__index--done' : ''}`}
                        >
                          {entry.completed ? <Icon name="check" size={12} /> : index + 1}
                        </span>
                        <div className="lesson-row__body">
                          <strong style={{ fontSize: '.86rem' }}>{entry.title}</strong>
                        </div>
                      </Link>
                    ))}
                  </div>
                ))}
                {quiz && (
                  <Link className="lesson-row" to={`/quiz/${quiz.id}`} style={{ marginTop: 6 }}>
                    <span className="lesson-row__index">
                      <Icon name="check" size={12} />
                    </span>
                    <div className="lesson-row__body">
                      <strong style={{ fontSize: '.86rem' }}>{quiz.title}</strong>
                      <span className="tiny muted">{quiz.questionCount} questions</span>
                    </div>
                  </Link>
                )}
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
