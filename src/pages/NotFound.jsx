import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../ui.jsx';

export default function NotFound() {
  useDocumentTitle('Page introuvable');
  return (
    <div className="page">
      <section className="section">
        <div className="container" style={{ maxWidth: 560, textAlign: 'center' }}>
          <span className="eyebrow" style={{ justifyContent: 'center' }}>Erreur 404</span>
          <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', marginTop: 12 }}>Cette page n’existe pas.</h1>
          <p className="muted" style={{ marginTop: 12 }}>
            Le lien est peut-être obsolète. Retrouvez les parcours depuis le catalogue ou votre espace membre.
          </p>
          <div className="hero__cta" style={{ justifyContent: 'center', marginTop: 22 }}>
            <Link className="btn" to="/cours">Voir le catalogue</Link>
            <Link className="btn btn--ghost" to="/">Retour à l’accueil</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
