import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { Icon, Loader, useDocumentTitle } from '../ui.jsx';
import { formatDate, openPortal } from '../payments/portal.js';

const MAX_ATTEMPTS = 10;
const RETRY_DELAY = 2500;

/**
 * Confirmation de paiement. L'activation n'est jamais décidée ici : la page
 * interroge le serveur, qui ne répond « actif » qu'après confirmation Stripe.
 */
export default function PremiumSuccess() {
  useDocumentTitle('Merci pour votre achat');
  const [params] = useSearchParams();
  const sessionId = params.get('session_id') || '';
  const { user, loading, refresh } = useAuth();
  const [view, setView] = useState({ phase: 'checking', membership: null, error: '' });
  const [portalError, setPortalError] = useState('');
  const [portalBusy, setPortalBusy] = useState(false);
  const attempts = useRef(0);

  const poll = useCallback(async () => {
    if (!sessionId) {
      setView({ phase: 'error', membership: null, error: 'Référence de paiement manquante.' });
      return;
    }
    try {
      const data = await api.billingSession(sessionId);
      const membership = data.membership || null;

      if (membership?.active) {
        setView({ phase: 'active', membership, error: '' });
        await refresh();
        return;
      }
      if (membership?.status === 'past_due' || data.session?.status === 'failed') {
        setView({ phase: 'refused', membership, error: '' });
        return;
      }
      if (data.session?.status === 'expired') {
        setView({ phase: 'refused', membership, error: '' });
        return;
      }
      setView({ phase: 'checking', membership, error: '' });
    } catch (error) {
      setView({ phase: 'error', membership: null, error: error.message });
    }
  }, [sessionId, refresh]);

  useEffect(() => {
    if (loading) return undefined;
    if (!user) {
      setView({
        phase: 'error',
        membership: null,
        error: 'Connectez-vous avec le compte utilisé pour le paiement afin de voir votre abonnement.',
      });
      return undefined;
    }

    let cancelled = false;
    let timer = null;

    const tick = async () => {
      attempts.current += 1;
      await poll();
      if (cancelled) return;
      if (attempts.current < MAX_ATTEMPTS) {
        timer = window.setTimeout(tick, RETRY_DELAY);
      } else {
        setView((previous) =>
          previous.phase === 'checking' ? { ...previous, phase: 'pending' } : previous,
        );
      }
    };

    tick();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [loading, user, poll]);

  async function manage() {
    setPortalError('');
    setPortalBusy(true);
    try {
      await openPortal();
    } catch (error) {
      setPortalError(error.message);
      setPortalBusy(false);
    }
  }

  function retryCheck() {
    attempts.current = 0;
    setView({ phase: 'checking', membership: view.membership, error: '' });
    poll();
  }

  const membership = view.membership;
  const renewal = formatDate(membership?.currentPeriodEnd);

  return (
    <div className="page">
      <section className="section section--tight">
        <div className="container">
          <div className="receipt">
            {view.phase === 'checking' && (
              <>
                <Loader label="Vérification du paiement auprès de Stripe…" />
                <p className="small muted" style={{ textAlign: 'center', marginTop: 12 }}>
                  Nous attendons la confirmation du prestataire. Votre accès Premium ne sera activé qu’après cette
                  confirmation.
                </p>
              </>
            )}

            {view.phase === 'active' && (
              <>
                <span className="receipt__icon receipt__icon--ok">
                  <Icon name="check" size={26} />
                </span>
                <h1 className="receipt__title">Merci pour votre achat !</h1>
                <p className="lead" style={{ marginTop: 10 }}>
                  Votre abonnement NOX ACADEMY Premium est maintenant activé.
                </p>

                <dl className="receipt__list">
                  <div>
                    <dt>Offre</dt>
                    <dd>
                      {membership?.plan === 'yearly' ? 'Annuel' : membership?.plan === 'monthly' ? 'Mensuel' : 'Premium'}
                      {membership?.priceLabel ? ` — ${membership.priceLabel}` : ''}
                    </dd>
                  </div>
                  <div>
                    <dt>Statut</dt>
                    <dd className="ok">Actif</dd>
                  </div>
                  <div>
                    <dt>Date de renouvellement</dt>
                    <dd>{renewal || 'Communiquée par Stripe dans votre espace de facturation'}</dd>
                  </div>
                  {membership?.cancelAtPeriodEnd && (
                    <div>
                      <dt>Résiliation</dt>
                      <dd>Programmée : l’accès Premium s’arrêtera à la fin de la période en cours.</dd>
                    </div>
                  )}
                </dl>

                {portalError && (
                  <div className="alert alert--error" role="alert" style={{ marginTop: 16 }}>
                    {portalError}
                  </div>
                )}

                <div className="receipt__actions">
                  <Link className="btn" to="/cours">
                    Explorer mes parcours <Icon name="arrow" size={16} />
                  </Link>
                  <button type="button" className="btn btn--ghost" onClick={manage} disabled={portalBusy}>
                    {portalBusy ? 'Ouverture…' : 'Gérer mon abonnement'}
                  </button>
                </div>
                <p className="tiny muted" style={{ textAlign: 'center', marginTop: 14 }}>
                  Résiliation, moyen de paiement et factures se gèrent sur la page sécurisée de Stripe. NOX ACADEMY
                  ne conserve aucune donnée bancaire.
                </p>
              </>
            )}

            {view.phase === 'pending' && (
              <>
                <span className="receipt__icon receipt__icon--wait">
                  <Icon name="clock" size={26} />
                </span>
                <h1 className="receipt__title">Paiement en cours de confirmation</h1>
                <p className="lead" style={{ marginTop: 10 }}>
                  Stripe n’a pas encore confirmé le paiement. Votre accès Premium sera activé dès réception de cette
                  confirmation — rien n’est débloqué avant.
                </p>
                <div className="receipt__actions">
                  <button type="button" className="btn" onClick={retryCheck}>
                    Vérifier à nouveau
                  </button>
                  <Link className="btn btn--ghost" to="/espace">
                    Mon espace
                  </Link>
                </div>
              </>
            )}

            {view.phase === 'refused' && (
              <>
                <span className="receipt__icon receipt__icon--error">
                  <Icon name="close" size={26} />
                </span>
                <h1 className="receipt__title">Le paiement n’a pas abouti</h1>
                <p className="lead" style={{ marginTop: 10 }}>
                  Aucun accès Premium n’a été activé : le prestataire n’a pas confirmé de paiement (refus de la banque,
                  paiement interrompu ou session expirée). Vous pouvez réessayer avec un autre moyen de paiement.
                </p>
                <div className="receipt__actions">
                  <Link className="btn" to="/premium">
                    Réessayer le paiement
                  </Link>
                  <Link className="btn btn--ghost" to="/cours">
                    Continuer en gratuit
                  </Link>
                </div>
              </>
            )}

            {view.phase === 'error' && (
              <>
                <span className="receipt__icon receipt__icon--error">
                  <Icon name="close" size={26} />
                </span>
                <h1 className="receipt__title">Confirmation indisponible</h1>
                <p className="lead" style={{ marginTop: 10 }}>{view.error}</p>
                <div className="receipt__actions">
                  <button type="button" className="btn" onClick={retryCheck}>
                    Réessayer
                  </button>
                  <Link className="btn btn--ghost" to="/premium">
                    Retour aux offres
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
