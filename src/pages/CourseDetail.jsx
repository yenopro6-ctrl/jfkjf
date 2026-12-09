import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { ErrorPanel, Icon, Loader, ProgressBar, useAsync, useDocumentTitle } from '../ui.jsx';

export default function CourseDetail() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => api.course(slug), [slug, user?.id]);

  useDocumentTitle(data?.course?.title || 'Cours');

  if (loading) {
    return (
      <div className="page">
        <div className="container">
          <Loader label="Chargement du cours…" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="page">
        <div className="container">
          <ErrorPanel message={error?.message || 'Ce cours est introuvable.'} onRetry={reload} />
        </div>
      </div>
    );
  }

  const { course, modules, nextLessonId, quiz } = data;
  const locked = course.locked;
  const progress = course.progress;
  const started = progress.completedLessons > 0 || progress.quiz?.attempts > 0;

  return (
    <div className="page">
      <section className="section section--tight">
        <div className="container">
          <div className="breadcrumb">
            <Link to="/cours">Catalogue</Link> <span>/</span> <span className="strong">{course.title}</span>
          </div>

          <div className="course-hero">
            <div>
              <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
                <span className="icon-chip" data-accent={course.accent}>
                  <Icon name={course.icon} />
                </span>
                <span className="tag">{course.category}</span>
                <span className="tag">{course.level}</span>
                {course.isPremium ? (
                  <span className="tag tag--premium">Premium</span>
                ) : (
                  <span className="tag tag--ok">Gratuit</span>
                )}
              </div>
              <h1 style={{ marginTop: 18, fontSize: 'clamp(1.8rem, 3.6vw, 2.6rem)' }}>{course.title}</h1>
              <p className="lead" style={{ marginTop: 10 }}>
                {course.tagline}
              </p>
              <p className="muted" style={{ marginTop: 14, maxWidth: '62ch' }}>
                {course.description}
              </p>
              <div className="hero__proof" style={{ marginTop: 22 }}>
                <div>
                  <strong>{course.lessonCount}</strong>
                  <span>leçons</span>
                </div>
                <div>
                  <strong>{course.duration}</strong>
                  <span>minutes</span>
                </div>
                <div>
                  <strong>{quiz ? quiz.questionCount : 0}</strong>
                  <span>questions de quiz</span>
                </div>
                <div>
                  <strong>{course.level}</strong>
                  <span>niveau</span>
                </div>
              </div>
            </div>

            <aside className="course-hero__side">
              <div className="card">
                <div className="row row--between">
                  <span className="small strong">Votre progression</span>
                  <span className="tag">{progress.percent}%</span>
                </div>
                <div style={{ marginTop: 14 }}>
                  <ProgressBar value={progress.percent} accent />
                </div>
                <p className="tiny muted" style={{ marginTop: 12 }}>
                  {progress.completedLessons}/{progress.totalLessons} leçons terminées
                  {progress.quiz?.attempts ? ` · meilleur score ${progress.quiz.best}%` : ''}
                </p>

                {locked ? (
                  <>
                    <div className="locked-panel" style={{ marginTop: 16 }}>
                      <Icon name="lock" size={18} />
                      <p className="small">Ce parcours fait partie de NOX Premium.</p>
                    </div>
                    <Link className="btn btn--accent btn--block" to="/premium" style={{ marginTop: 14 }}>
                      Débloquer Premium
                    </Link>
                  </>
                ) : (
                  <Link
                    className="btn btn--block"
                    to={user ? `/lecon/${nextLessonId}` : '/inscription'}
                    style={{ marginTop: 16 }}
                  >
                    {user ? (started ? 'Continuer le cours' : 'Commencer le cours') : 'Créer un compte pour suivre'}
                    <Icon name="arrow" size={16} />
                  </Link>
                )}
                {!user && !locked && (
                  <p className="tiny muted" style={{ marginTop: 10 }}>
                    Les leçons sont consultables, la progression nécessite un compte.
                  </p>
                )}
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <div className="two-col">
            <div>
              <div className="section-head">
                <div>
                  <span className="eyebrow">Programme</span>
                  <h2>Contenu du parcours</h2>
                </div>
              </div>

              <div className="stack" style={{ gap: 18 }}>
                {modules.map((module) => (
                  <div className="module" key={module.title}>
                    <div className="module__head">
                      <h3>{module.title}</h3>
                      <span className="tiny muted">{module.lessons.length} leçons</span>
                    </div>
                    {module.lessons.map((lesson, index) => {
                      const target = locked ? '/premium' : `/lecon/${lesson.id}`;
                      return (
                        <Link className="lesson-row" key={lesson.id} to={target}>
                          <span
                            className={`lesson-row__index${lesson.completed ? ' lesson-row__index--done' : ''}`}
                          >
                            {lesson.completed ? <Icon name="check" size={13} /> : index + 1}
                          </span>
                          <div className="lesson-row__body">
                            <strong>{lesson.title}</strong>
                            <span className="tiny muted">{lesson.summary}</span>
                          </div>
                          <span className="tag">{lesson.duration} min</span>
                          {locked ? (
                            <span className="lesson-row__lock">
                              <Icon name="lock" size={15} />
                            </span>
                          ) : (
                            <Icon name="arrow" size={15} />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                ))}

                {quiz && (
                  <div className="module">
                    <div className="module__head">
                      <h3>Évaluation</h3>
                      <span className="tiny muted">{quiz.questionCount} questions</span>
                    </div>
                    <Link className="lesson-row" to={locked ? '/premium' : `/quiz/${quiz.id}`}>
                      <span className="lesson-row__index">
                        <Icon name="check" size={13} />
                      </span>
                      <div className="lesson-row__body">
                        <strong>{quiz.title}</strong>
                        <span className="tiny muted">
                          Score minimum : {quiz.passScore}% · {quiz.best.attempts} tentative(s)
                          {quiz.best.passed ? ` · meilleur score ${quiz.best.best}%` : ''}
                        </span>
                      </div>
                      {locked ? <Icon name="lock" size={15} /> : <Icon name="arrow" size={15} />}
                    </Link>
                  </div>
                )}
              </div>
            </div>

            <aside className="side-panel">
              <div className="card card--flat">
                <span className="eyebrow">À savoir</span>
                <ul className="detail-list" style={{ marginTop: 12 }}>
                  <li>
                    <Icon name="clock" size={15} /> {course.duration} minutes de lecture guidée
                  </li>
                  <li>
                    <Icon name="book" size={15} /> {course.lessonCount} leçons avec exercices
                  </li>
                  <li>
                    <Icon name="shield" size={15} /> Progression enregistrée dans votre compte
                  </li>
                  <li>
                    <Icon name="star" size={15} /> {course.isPremium ? 'Inclus dans NOX Premium' : 'Accès libre, sans carte'}
                  </li>
                </ul>
                <div className="rule" />
                <p className="tiny muted">
                  Chaque leçon se termine par un exercice ou une mise en situation, puis par un quiz de
                  validation pour ancrer les acquis.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
