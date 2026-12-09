import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';

/* --------------------------------------------------------------------- icons */

const PATHS = {
  code: 'M8 6 3 12l5 6M16 6l5 6-5 6',
  layout: 'M4 4h16v16H4zM4 9h16M9 9v11',
  palette:
    'M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 0-4H13a2 2 0 0 1 0-4h4a4 4 0 0 0 0-8zM7.5 9.5h.01M10 7h.01M7 13h.01',
  bolt: 'M13 2 4 14h6l-1 8 9-12h-6z',
  gamepad: 'M6 12h4M8 10v4M15.5 11.5h.01M18 13.5h.01M7 7h10a4 4 0 0 1 4 4v3a3 3 0 0 1-5.2 2L14 15h-4l-1.8 1A3 3 0 0 1 3 14v-3a4 4 0 0 1 4-4z',
  cube: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  check: 'M4 12.5 9 17.5 20 6.5',
  lock: 'M6 11h12v10H6zM9 11V8a3 3 0 0 1 6 0v3',
  spark: 'M12 3v4M12 17v4M4.5 12h4M15.5 12h4M6.7 6.7l2.8 2.8M14.5 14.5l2.8 2.8M17.3 6.7l-2.8 2.8M9.5 14.5l-2.8 2.8',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6 6 18',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  book: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5zM4 5.5v16',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  star: 'M12 3l2.9 5.9 6.1.9-4.5 4.3 1.1 6.2L12 17.4 6.4 20.3l1.1-6.2L3 9.8l6.1-.9z',
  play: 'M8 5.5v13l11-6.5z',
  shield: 'M12 3l8 3v6c0 5-3.4 8-8 9-4.6-1-8-4-8-9V6z',
};

export function Icon({ name, size = 20, strokeWidth = 1.6, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name] || PATHS.spark} />
    </svg>
  );
}

/* ---------------------------------------------------------------------- logo */

export function Logo({ compact = false }) {
  return (
    <Link to="/" className="brand" aria-label="NOX ACADEMY — accueil">
      <span className="brand__mark">N</span>
      {!compact && (
        <span className="brand__name">
          <b>NOX</b>
          <span>Academy</span>
        </span>
      )}
    </Link>
  );
}

/* -------------------------------------------------------------------- header */

const LINKS = [
  { to: '/cours', label: 'Catalogue' },
  { to: '/roblox', label: 'Roblox Lab' },
  { to: '/premium', label: 'Premium' },
];

export function Header() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <header className="header">
      <div className="container header__inner">
        <Logo />
        <nav className="nav" aria-label="Navigation principale">
          {LINKS.map((link) => (
            <NavLink key={link.to} to={link.to}>
              {link.label}
            </NavLink>
          ))}
          {user && <NavLink to="/espace">Mon espace</NavLink>}
          {user && <NavLink to="/profil">Profil</NavLink>}
        </nav>
        <div className="header__actions">
          {user ? (
            <>
              <Link to="/espace" className="btn btn--ghost btn--sm btn--hide-mobile">
                Tableau de bord
              </Link>
              <Link to="/profil" className="avatar" aria-label={`Profil de ${user.name}`}>
                {user.avatar}
              </Link>
            </>
          ) : (
            <>
              <Link to="/connexion" className="btn btn--ghost btn--sm">
                Connexion
              </Link>
              <Link to="/inscription" className="btn btn--sm">
                Créer un compte
              </Link>
            </>
          )}
          <button
            type="button"
            className="menu-btn"
            aria-label="Ouvrir le menu"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <Icon name={open ? 'close' : 'menu'} size={18} />
          </button>
        </div>
      </div>
      {open && (
        <div className="container mobile-nav">
          {LINKS.map((link) => (
            <NavLink key={link.to} to={link.to}>
              {link.label}
            </NavLink>
          ))}
          {user ? (
            <>
              <NavLink to="/espace">Mon espace</NavLink>
              <NavLink to="/profil">Profil</NavLink>
            </>
          ) : (
            <>
              <NavLink to="/connexion">Connexion</NavLink>
              <NavLink to="/inscription">Créer un compte</NavLink>
            </>
          )}
        </div>
      )}
    </header>
  );
}

/* -------------------------------------------------------------------- footer */

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__grid">
          <div>
            <Logo />
            <p className="small muted" style={{ marginTop: 14, maxWidth: '32ch' }}>
              Apprenez le code, la création de jeux et le design avec des parcours structurés et des exercices
              corrigés.
            </p>
          </div>
          <div>
            <h5>Parcours</h5>
            <ul>
              <li>
                <Link to="/cours/python">Python</Link>
              </li>
              <li>
                <Link to="/cours/html">HTML</Link>
              </li>
              <li>
                <Link to="/cours/css">CSS</Link>
              </li>
              <li>
                <Link to="/cours/javascript">JavaScript</Link>
              </li>
            </ul>
          </div>
          <div>
            <h5>Spécialisations</h5>
            <ul>
              <li>
                <Link to="/cours/roblox">Roblox</Link>
              </li>
              <li>
                <Link to="/cours/unreal">Unreal Engine</Link>
              </li>
              <li>
                <Link to="/cours/design">Design graphique</Link>
              </li>
              <li>
                <Link to="/cours/modele-3d">Modélisation 3D</Link>
              </li>
            </ul>
          </div>
          <div>
            <h5>Compte</h5>
            <ul>
              <li>
                <Link to="/inscription">Inscription</Link>
              </li>
              <li>
                <Link to="/connexion">Connexion</Link>
              </li>
              <li>
                <Link to="/premium">NOX Premium</Link>
              </li>
              <li>
                <Link to="/espace">Tableau de bord</Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="footer__bottom">
          <span>© {new Date().getFullYear()} NOX ACADEMY. Tous droits réservés.</span>
          <span>Conçu pour apprendre à son rythme, sur ordinateur et mobile.</span>
        </div>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------- helpers */

export function ProgressBar({ value = 0, accent = false, label }) {
  const safe = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div>
      {label && (
        <div className="progress-label">
          <span>{label}</span>
          <span>{safe}%</span>
        </div>
      )}
      <div className={`progress${accent ? ' progress--accent' : ''}`} role="progressbar" aria-valuenow={safe} aria-valuemin={0} aria-valuemax={100}>
        <i style={{ width: `${safe}%` }} />
      </div>
    </div>
  );
}

export function Ring({ value = 0 }) {
  const safe = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="ring" style={{ '--value': safe }}>
      <span>{safe}%</span>
    </div>
  );
}

export function CourseCard({ course }) {
  const meta = [
    `${course.lessonCount} leçons`,
    course.level,
    `${course.duration} min`,
  ];
  return (
    <Link to={`/cours/${course.slug}`} className="course-card">
      <div className="course-card__top">
        <span className="icon-chip" data-accent={course.accent}>
          <Icon name={course.icon} size={20} />
        </span>
        <div style={{ minWidth: 0 }}>
          <h3>{course.title}</h3>
          <div className="tiny muted" style={{ marginTop: 3 }}>
            {course.category}
          </div>
        </div>
        <span className="spacer" />
        {course.isPremium && <span className="tag tag--premium">Premium</span>}
      </div>
      <p className="course-card__tagline">{course.tagline}</p>
      {course.progress && (course.progress.completedLessons > 0 || course.progress.quiz?.attempts > 0) ? (
        <ProgressBar value={course.progress.percent} accent label="Votre progression" />
      ) : null}
      <div className="course-card__meta">
        {meta.map((item) => (
          <span className="tag" key={item}>
            {item}
          </span>
        ))}
        {course.locked && (
          <span className="tag tag--lock">
            <Icon name="lock" size={11} /> Verrouillé
          </span>
        )}
        {course.progress?.finished && <span className="tag tag--ok">Terminé</span>}
      </div>
    </Link>
  );
}

export function Loader({ label = 'Chargement…' }) {
  return (
    <div className="loader">
      <div className="spinner" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorPanel({ message, onRetry }) {
  return (
    <div className="empty">
      <p style={{ marginBottom: 14 }}>{message}</p>
      {onRetry && (
        <button type="button" className="btn btn--ghost btn--sm" onClick={onRetry}>
          Réessayer
        </button>
      )}
    </div>
  );
}

export function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loader label="Vérification de votre session…" />;
  if (!user) {
    return <Navigate to="/connexion" replace state={{ from: location.pathname }} />;
  }
  return children;
}

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · NOX ACADEMY` : 'NOX ACADEMY';
  }, [title]);
}

export function useAsync(loader, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setState((prev) => ({ ...prev, loading: true, error: null }));
    loader()
      .then((data) => {
        if (alive) setState({ data, error: null, loading: false });
      })
      .catch((error) => {
        if (alive) setState({ data: null, error, loading: false });
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const reload = useMemo(() => () => setTick((value) => value + 1), []);
  return { ...state, reload };
}

export function formatDate(value) {
  if (!value) return '';
  const date = new Date(value.includes('T') ? value : value.replace(' ', 'T') + 'Z');
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}
