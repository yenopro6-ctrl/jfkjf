import { Link, Navigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { CourseCard, Icon, Loader, ProgressBar, Ring, formatDate, useAsync, useDocumentTitle } from '../ui.jsx';

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  useDocumentTitle('Mon espace');

  if (authLoading) {
    return (
      <div className="page">
        <div className="container">
          <Loader label="Ouverture de votre espace…" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/connexion" replace state={{ from: '/espace' }} />;
  }

  return <DashboardInner />;
}

function DashboardInner() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => api.dashboard(), [user?.id]);

  if (loading) {
    return (
      <div className="page">
        <div className="container">
          <Loader label="Chargement de votre progression…" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <div className="container">
          <div className="alert alert--error">{error.message}</div>
          <button type="button" className="btn btn--soft" onClick={reload} style={{ marginTop: 14 }}>
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  const { stats, courses, continueLearning, activity, subscription, plans } = data;
  const activeCourses = courses.filter(
    (course) => course.progress.completedLessons > 0 || course.progress.quiz.attempts > 0,
  );
  const nextCourses = courses.filter((course) => !activeCourses.includes(course)).slice(0, 4);
  const pendingPlan = subscription?.status === 'pending'
    ? plans.find((plan) => plan.id === subscription.plan)
    : null;

  return (
    <div className="page">
      <section className="section section--tight">
        <div className="container">
          <div className="row row--between" style={{ alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <span className="eyebrow">Espace membre</span>
              <h1 style={{ fontSize: 'clamp(1.7rem, 3.4vw, 2.4rem)', marginTop: 10 }}>
                Bonjour {user.name.split(' ')[0]}.
              </h1>
              <p className="muted" style={{ marginTop: 8 }}>
                {stats.completedLessons === 0
                  ? 'Votre parcours commence ici : choisissez une leçon et avancez à votre rythme.'
                  : `${stats.completedLessons} leçon${stats.completedLessons > 1 ? 's' : ''} terminée${
                      stats.completedLessons > 1 ? 's' : ''
                    } sur ${stats.totalLessons}. Continuez sur votre lancée.`}
              </p>
            </div>
            <div className="row" style={{ gap: 10 }}>
              <Link className="btn btn--ghost" to="/profil">
                <Icon name="user" size={16} /> Mon profil
              </Link>
              {user.plan === 'premium' ? (
                <span className="badge-premium">
                  <Icon name="crown" size={14} /> Premium actif
                </span>
              ) : (
                <Link className="btn" to="/premium">
                  <Icon name="crown" size={16} /> Passer Premium
                </Link>
              )}
            </div>
          </div>

          {pendingPlan && (
            <div className="alert alert--info" style={{ marginTop: 22 }}>
              <Icon name="clock" size={16} /> Votre demande d’abonnement <strong>{pendingPlan.name}</strong> (
              {pendingPlan.price} {pendingPlan.period}) est enregistrée. L’activation en ligne arrive avec
              l’ouverture des paiements.
            </div>
          )}

          <div className="stats" style={{ marginTop: 26 }}>
            <div className="stat">
              <span className="stat__label">Progression globale</span>
              <span className="stat__value">{stats.overallPercent}%</span>
              <ProgressBar value={stats.overallPercent} />
            </div>
            <div className="stat">
              <span className="stat__label">Leçons terminées</span>
              <span className="stat__value">
                {stats.completedLessons}
                <span className="stat__suffix">/ {stats.totalLessons}</span>
              </span>
              <span className="tiny muted">Tous parcours confondus</span>
            </div>
            <div className="stat">
              <span className="stat__label">Score moyen aux quiz</span>
              <span className="stat__value">
                {stats.averageScore}
                <span className="stat__suffix">%</span>
              </span>
              <span className="tiny muted">
                {stats.quizzesPassed} quiz validé{stats.quizzesPassed > 1 ? 's' : ''} · {stats.quizAttempts} tentative
                {stats.quizAttempts > 1 ? 's' : ''}
              </span>
            </div>
            <div className="stat">
              <span className="stat__label">Temps d’apprentissage</span>
              <span className="stat__value">
                {Math.floor(stats.minutesLearned / 60) > 0 && (
                  <>
                    {Math.floor(stats.minutesLearned / 60)}
                    <span className="stat__suffix">h</span>{' '}
                  </>
                )}
                {stats.minutesLearned % 60}
                <span className="stat__suffix">min</span>
              </span>
              <span className="tiny muted">Estimé à partir des leçons terminées</span>
            </div>
          </div>

          <div className="dashboard-grid" style={{ marginTop: 30 }}>
            <div className="stack" style={{ gap: 22 }}>
              {continueLearning ? (
                <div className="card card--flat">
                  <div className="row row--between" style={{ gap: 12, flexWrap: 'wrap' }}>
                    <div>
                      <span className="eyebrow">Reprendre</span>
                      <h2 style={{ fontSize: '1.25rem', marginTop: 8 }}>{continueLearning.course.title}</h2>
                      <p className="small muted" style={{ marginTop: 6 }}>
                        Prochaine leçon · {continueLearning.course.progress.percent}% du cours terminé
                      </p>
                    </div>
                    <Ring value={continueLearning.course.progress.percent} size={64} />
                  </div>
                  <div style={{ marginTop: 16 }}>
                    <ProgressBar value={continueLearning.course.progress.percent} />
                  </div>
                  <div className="hero__cta" style={{ marginTop: 18 }}>
                    <Link className="btn" to={`/lecon/${continueLearning.lessonId}`}>
                      Continuer la leçon <Icon name="arrow" size={16} />
                    </Link>
                    <Link className="btn btn--ghost" to={`/cours/${continueLearning.course.slug}`}>
                      Voir le cours
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="card card--flat">
                  <span className="eyebrow">Parcours terminé</span>
                  <h2 style={{ fontSize: '1.25rem', marginTop: 8 }}>Tout le contenu accessible est validé.</h2>
                  <p className="small muted" style={{ marginTop: 6 }}>
                    Passez au niveau supérieur avec les parcours Premium : Roblox, Unreal Engine, design et 3D.
                  </p>
                  <Link className="btn" to="/premium" style={{ marginTop: 16 }}>
                    Découvrir Premium
                  </Link>
                </div>
              )}

              <div>
                <div className="row row--between" style={{ marginBottom: 14 }}>
                  <h2 style={{ fontSize: '1.15rem' }}>Mes cours en cours</h2>
                  <Link className="link small" to="/cours">
                    Tout le catalogue
                  </Link>
                </div>
                {activeCourses.length === 0 ? (
                  <div className="card card--flat">
                    <p className="small muted">
                      Aucun cours commencé pour l’instant. Choisissez un parcours ci-dessous pour démarrer.
                    </p>
                  </div>
                ) : (
                  <div className="grid" style={{ gap: 16 }}>
                    {activeCourses.map((course) => (
                      <CourseCard key={course.slug} course={course} />
                    ))}
                  </div>
                )}
              </div>

              {nextCourses.length > 0 && (
                <div>
                  <h2 style={{ fontSize: '1.15rem', marginBottom: 14 }}>À découvrir ensuite</h2>
                  <div className="grid" style={{ gap: 16 }}>
                    {nextCourses.map((course) => (
                      <CourseCard key={course.slug} course={course} />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <aside className="stack" style={{ gap: 18 }}>
              <div className="side-panel">
                <h3 style={{ fontSize: '1rem' }}>Activité récente</h3>
                {activity.length === 0 ? (
                  <p className="small muted" style={{ marginTop: 10 }}>
                    Votre activité apparaîtra ici dès votre première leçon terminée.
                  </p>
                ) : (
                  <ul className="activity" style={{ marginTop: 14 }}>
                    {activity.map((item, index) => (
                      <li className="activity__item" key={`${item.at}-${index}`}>
                        <span className="activity__dot" />
                        <div>
                          <p className="small strong">{item.label}</p>
                          <p className="tiny muted">
                            {item.kind === 'quiz' ? 'Quiz · ' : 'Leçon · '}
                            {item.course}
                          </p>
                          <p className="tiny muted">{formatDate(item.at)}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="side-panel">
                <h3 style={{ fontSize: '1rem' }}>Votre objectif</h3>
                <p className="small muted" style={{ marginTop: 8 }}>
                  {user.goal || 'Définissez votre objectif dans votre profil.'}
                </p>
                <Link className="link small" to="/profil" style={{ display: 'inline-block', marginTop: 12 }}>
                  Modifier mon profil →
                </Link>
              </div>

              {user.plan !== 'premium' && (
                <div className="side-panel side-panel--dark">
                  <span className="badge-premium">
                    <Icon name="crown" size={13} /> NOX Premium
                  </span>
                  <h3 style={{ fontSize: '1rem', color: '#fff', marginTop: 12 }}>
                    Débloquez Roblox, Unreal, design et 3D.
                  </h3>
                  <p className="tiny" style={{ color: 'rgba(255,255,255,.7)', marginTop: 8 }}>
                    Tous les parcours avancés, les projets guidés et les ressources téléchargeables.
                  </p>
                  <Link className="btn btn--light btn--sm" to="/premium" style={{ marginTop: 14 }}>
                    Voir les offres
                  </Link>
                </div>
              )}
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
