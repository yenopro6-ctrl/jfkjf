import { Link } from 'react-router-dom';
import { Icon, useDocumentTitle } from '../ui.jsx';

/** Retour depuis la page Stripe quand l'utilisateur abandonne le paiement. */
export default function PremiumCancel() {
  useDocumentTitle('Paiement annulé');
  return (
    <div className="page">
      <section className="section section--tight">
        <div className="container">
          <div className="receipt">
            <span className="receipt__icon receipt__icon--wait">
              <Icon name="clock" size={26} />
            </span>
            <h1 className="receipt__title">Paiement annulé</h1>
            <p className="lead" style={{ marginTop: 10 }}>
              Vous avez quitté la page de paiement avant la fin. Aucun montant n’a été débité et votre compte reste
              inchangé.
            </p>
            <div className="receipt__actions">
              <Link className="btn" to="/premium">
                Revenir aux offres <Icon name="arrow" size={16} />
              </Link>
              <Link className="btn btn--ghost" to="/cours">
                Continuer en gratuit
              </Link>
            </div>
            <p className="tiny muted" style={{ textAlign: 'center', marginTop: 14 }}>
              Un paiement refusé par votre banque est signalé sur la page de confirmation et ne débloque jamais
              l’accès Premium.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
