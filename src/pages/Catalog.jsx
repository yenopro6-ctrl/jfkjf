import { useMemo, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { CourseCard, ErrorPanel, Icon, Loader, useAsync, useDocumentTitle } from '../ui.jsx';

const ACCESS_FILTERS = [
  { id: 'all', label: 'Tous les cours' },
  { id: 'free', label: 'Gratuits' },
  { id: 'premium', label: 'Premium' },
];

export default function Catalog() {
  useDocumentTitle('Catalogue des cours');
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => api.catalog(), []);
  const [access, setAccess] = useState('all');
  const [category, setCategory] = useState('Toutes');
  const [query, setQuery] = useState('');

  const courses = data?.courses || [];
  const categories = data?.categories || [];

  const visible = useMemo(() => {
    const search = query.trim().toLowerCase();
    return courses.filter((course) => {
      if (access === 'free' && course.isPremium) return false;
      if (access === 'premium' && !course.isPremium) return false;
      if (category !== 'Toutes' && course.category !== category) return false;
      if (!search) return true;
      return `${course.title} ${course.tagline} ${course.category}`.toLowerCase().includes(search);
    });
  }, [courses, access, category, query]);

  return (
    <div className="page">
      <section className="section section--tight">
        <div className="container">
          <div className="breadcrumb">
            <span>Accueil</span> <span>/</span> <span className="strong">Catalogue</span>
          </div>
          <div className="page-head">
            <div>
              <span className="eyebrow">Catalogue</span>
              <h1>Choisissez votre prochain parcours</h1>
              <p className="lead">
                {data ? `${data.stats.courses} parcours · ${data.stats.lessons} leçons · ${data.stats.quizzes} quiz` : 'Chargement…'}
                {user ? ' — votre progression est conservée.' : ' — commencez gratuitement, sans carte bancaire.'}
              </p>
            </div>
            {!user && (
              <div className="stack" style={{ minWidth: 240 }}>
                <p className="small muted">Créez un compte pour enregistrer votre progression et débloquer votre espace membre.</p>
                <a className="btn btn--sm" href="/inscription">
                  Créer un compte <Icon name="arrow" size={15} />
                </a>
              </div>
            )}
          </div>

          <div className="row row--between" style={{ marginTop: 26, flexWrap: 'wrap', gap: 14 }}>
            <div className="chips" role="tablist" aria-label="Filtrer par accès">
              {ACCESS_FILTERS.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  role="tab"
                  aria-selected={access === filter.id}
                  className={`chip${access === filter.id ? ' active' : ''}`}
                  onClick={() => setAccess(filter.id)}
                >
                  {filter.label}
                </button>
              ))}
            </div>
            <div className="row" style={{ gap: 10 }}>
              <div className="chips">
                <button
                  type="button"
                  className={`chip${category === 'Toutes' ? ' active' : ''}`}
                  onClick={() => setCategory('Toutes')}
                >
                  Toutes
                </button>
                {categories.map((entry) => (
                  <button
                    key={entry}
                    type="button"
                    className={`chip${category === entry ? ' active' : ''}`}
                    onClick={() => setCategory(entry)}
                  >
                    {entry}
                  </button>
                ))}
              </div>
              <input
                className="input"
                style={{ maxWidth: 220 }}
                type="search"
                placeholder="Rechercher un cours…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Rechercher un cours"
              />
            </div>
          </div>

          <div style={{ marginTop: 24 }}>
            {loading && <Loader label="Chargement des parcours…" />}
            {error && <ErrorPanel message="Le catalogue n’a pas pu être chargé." onRetry={reload} />}
            {!loading && !error && visible.length === 0 && (
              <div className="empty">Aucun cours ne correspond à votre recherche.</div>
            )}
            {!loading && !error && visible.length > 0 && (
              <div className="grid-cards">
                {visible.map((course) => (
                  <CourseCard key={course.slug} course={course} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
