import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { CourseCard, Icon, Loader, useAsync, useDocumentTitle } from '../ui.jsx';

const METHOD = [
  {
    icon: 'book',
    title: 'Des parcours structurés',
    text: 'Chaque cours suit une progression claire : notions clés, démonstration, exercice guidé puis quiz de validation.',
  },
  {
    icon: 'code',
    title: 'La pratique avant tout',
    text: 'Vous écrivez du code dès la première leçon, avec une solution commentée et une vérification immédiate.',
  },
  {
    icon: 'chart',
    title: 'Une progression mesurée',
    text: 'Leçons terminées, scores de quiz et temps d’apprentissage sont conservés dans votre espace membre.',
  },
];

const PREMIUM_POINTS = [
  'Roblox Studio et Lua',
  'Unreal Engine 5 et Blueprints',
  'Design graphique et identité visuelle',
  'Modélisation et scène 3D',
];

export default function Landing() {
  useDocumentTitle('Apprendre le code, les jeux et le design');
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => api.catalog(), []);

  const courses = data?.courses || [];
  const stats = data?.stats;
  const featured = courses.slice(0, 6);
  const freeCourses = courses.filter((course) => !course.isPremium);

  return (
    <div className="page">
      <section className="hero">
        <div className="container hero__grid">
          <div>
            <span className="eyebrow">Plateforme d’apprentissage · 2026</span>
            <h1>
              Apprenez à créer
              <br />
              ce que vous <em>imaginez</em>.
            </h1>
            <p className="hero__lead">
              Python, HTML, CSS, JavaScript, création de jeux Roblox et Unreal Engine, design graphique et 3D.
              Des parcours courts, exigeants et concrets, pensés pour progresser vraiment.
            </p>
            <div className="hero__cta">
              <Link className="btn" to={user ? '/espace' : '/inscription'}>
                {user ? 'Reprendre mon parcours' : 'Commencer gratuitement'}
                <Icon name="arrow" size={17} />
              </Link>
              <Link className="btn btn--ghost" to="/cours">
                Explorer le catalogue
              </Link>
            </div>
            <div className="hero__proof">
              <div>
                <strong>{stats ? stats.courses : '8'}</strong>
                <span>parcours</span>
              </div>
              <div>
                <strong>{stats ? stats.lessons : '24'}</strong>
                <span>leçons guidées</span>
              </div>
              <div>
                <strong>{stats ? stats.quizzes : '8'}</strong>
                <span>quiz corrigés</span>
              </div>
              <div>
                <strong>{stats ? stats.freeCourses : '4'}</strong>
                <span>cours gratuits</span>
              </div>
            </div>
          </div>

          <aside className="preview">
            <div className="preview__top">
              <div className="preview__dots">
                <i />
                <i />
                <i />
              </div>
              <span className="preview__label">Mon espace</span>
            </div>
            <div className="preview__ring">
              <div className="ring" style={{ '--value': 64 }}>
                <span>64%</span>
              </div>
              <div>
                <strong>Python — les fondamentaux</strong>
                <div className="tiny muted" style={{ marginTop: 4 }}>
                  2 leçons sur 3 terminées
                </div>
              </div>
            </div>
            <div className="preview__rows">
              <div className="preview__row">
                <strong>Conditions et boucles</strong>
                <span className="spacer" />
                <span className="tag tag--ok">Terminé</span>
              </div>
              <div className="preview__row">
                <strong>Fonctions et listes</strong>
                <span className="spacer" />
                <span className="tag">À suivre</span>
              </div>
              <div className="preview__row">
                <strong>Quiz Python</strong>
                <span className="spacer" />
                <span className="tag">3 questions</span>
              </div>
            </div>
            <span className="preview__badge">Suivi en temps réel</span>
            <span className="preview__badge preview__badge--soft">PC & mobile</span>
          </aside>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Catalogue</span>
              <h2>Un parcours pour chaque ambition</h2>
            </div>
            <Link className="link" to="/cours">
              Voir les {courses.length || 8} parcours <Icon name="arrow" size={15} />
            </Link>
          </div>

          {loading && <Loader label="Chargement du catalogue…" />}
          {error && (
            <div className="empty">
              <p>Catalogue momentanément indisponible.</p>
              <button type="button" className="btn btn--ghost btn--sm" onClick={reload}>
                Réessayer
              </button>
            </div>
          )}
          {!loading && !error && (
            <div className="grid-cards">
              {featured.map((course) => (
                <CourseCard key={course.slug} course={course} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Méthode NOX</span>
              <h2>Apprendre avec méthode, pas à pas</h2>
            </div>
          </div>
          <div className="grid-cards">
            {METHOD.map((item, index) => (
              <article className="card" key={item.title}>
                <span className="icon-chip" data-accent={['indigo', 'sky', 'violet'][index]}>
                  <Icon name={item.icon} />
                </span>
                <h3 style={{ marginTop: 18, fontSize: '1.05rem' }}>{item.title}</h3>
                <p className="small muted" style={{ marginTop: 8 }}>
                  {item.text}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="card" style={{ padding: 'clamp(24px, 4vw, 44px)' }}>
            <div className="two-col">
              <div>
                <span className="eyebrow">NOX Premium</span>
                <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', marginTop: 10 }}>
                  Les spécialisations qui font la différence
                </h2>
                <p className="muted" style={{ marginTop: 12, maxWidth: '46ch' }}>
                  Accédez aux parcours jeux vidéo, design et 3D, aux exercices avancés et aux quiz de
                  spécialisation. Les cours d’initiation restent gratuits, pour toujours.
                </p>
                <ul className="detail-list" style={{ marginTop: 18 }}>
                  {PREMIUM_POINTS.map((point) => (
                    <li key={point}>
                      <Icon name="check" size={15} /> {point}
                    </li>
                  ))}
                </ul>
                <div className="hero__cta" style={{ marginTop: 22 }}>
                  <Link className="btn btn--accent" to="/premium">
                    Découvrir Premium
                  </Link>
                  <Link className="btn btn--ghost" to="/cours">
                    Voir les cours gratuits
                  </Link>
                </div>
              </div>
              <div className="stack">
                <div className="row row--between">
                  <span className="tag tag--premium">Offre annuelle</span>
                  <span className="small muted">2 mois offerts</span>
                </div>
                <div className="row" style={{ alignItems: 'baseline', gap: 8 }}>
                  <span style={{ fontSize: '2.4rem', fontWeight: 700, letterSpacing: '-0.04em' }}>79 €</span>
                  <span className="small muted">/ an</span>
                </div>
                <p className="small muted">
                  Paiement en préparation : votre demande est enregistrée et l’accès Premium est activé dès
                  l’ouverture des paiements.
                </p>
                <div className="rule" />
                <p className="tiny muted">
                  {freeCourses.length} parcours gratuits inclus sans compte Premium · {stats ? stats.lessons : 24}{' '}
                  leçons accessibles immédiatement.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="card" style={{ textAlign: 'center', padding: 'clamp(28px, 5vw, 56px)' }}>
            <span className="eyebrow" style={{ marginInline: 'auto' }}>
              Prêt à commencer ?
            </span>
            <h2 style={{ fontSize: 'clamp(1.7rem, 3.4vw, 2.4rem)', marginTop: 12 }}>
              Votre première leçon est à deux minutes
            </h2>
            <p className="muted" style={{ marginTop: 10, maxWidth: '52ch', marginInline: 'auto' }}>
              Créez votre compte, choisissez un parcours et suivez votre progression depuis votre espace membre.
            </p>
            <div className="hero__cta" style={{ justifyContent: 'center', marginTop: 24 }}>
              <Link className="btn" to={user ? '/espace' : '/inscription'}>
                {user ? 'Ouvrir mon espace' : 'Créer mon compte'}
                <Icon name="arrow" size={17} />
              </Link>
              <Link className="btn btn--ghost" to="/connexion">
                J’ai déjà un compte
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
