import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { Icon } from '../ui.jsx';

/**
 * Fenêtre de paiement : elle ne collecte aucune donnée bancaire.
 * La saisie de la carte se fait sur la page hébergée par Stripe, vers laquelle
 * on redirige après création de la session côté serveur.
 */
export default function PaymentDialog({ open, status, initialPlan, onClose }) {
  const [planId, setPlanId] = useState(initialPlan || 'yearly');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const closeRef = useRef(null);
  const panelRef = useRef(null);

  const plans = status?.plans || [];
  const enabled = Boolean(status?.enabled);
  const selected = plans.find((plan) => plan.id === planId) || plans[0];

  useEffect(() => {
    if (!open) return undefined;
    setProblem('');
    setBusy(false);
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => closeRef.current?.focus(), 30);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(timer);
    };
  }, [open, onClose]);

  if (!open) return null;

  async function pay() {
    if (!enabled || !selected) return;
    setBusy(true);
    setProblem('');
    try {
      const session = await api.startCheckout(selected.id);
      if (!session?.url) throw new Error('Le prestataire n’a pas renvoyé de page de paiement.');
      window.location.assign(session.url);
    } catch (error) {
      setProblem(error.message);
      setBusy(false);
    }
  }

  const methods = status?.paymentMethods?.length ? status.paymentMethods : ['Carte bancaire'];

  return (
    <div className="pay-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <div
        className="pay-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pay-title"
        ref={panelRef}
      >
        <button type="button" className="pay-dialog__close" onClick={onClose} ref={closeRef} aria-label="Fermer">
          <Icon name="close" size={16} />
        </button>

        <header className="pay-dialog__head">
          <span className="badge-premium">
            <Icon name="crown" size={14} /> NOX Premium
          </span>
          <h2 id="pay-title">Passez à Premium</h2>
          <p className="small muted">
            Paiement sécurisé, sans engagement. Résiliable à tout moment.
          </p>
        </header>

        <div className="pay-plans" role="radiogroup" aria-label="Choisir une offre">
          {plans.map((plan) => (
            <button
              type="button"
              key={plan.id}
              role="radio"
              aria-checked={plan.id === planId}
              className={`pay-plan${plan.id === planId ? ' pay-plan--active' : ''}`}
              onClick={() => setPlanId(plan.id)}
            >
              {plan.highlight && <span className="pay-plan__flag">Le plus choisi</span>}
              <span className="pay-plan__name">{plan.name}</span>
              <span className="pay-plan__price">{plan.price}</span>
              <span className="pay-plan__period">{plan.period}</span>
              <span className="pay-plan__note">{plan.note}</span>
            </button>
          ))}
        </div>

        {selected && (
          <div className="pay-summary">
            <div className="row row--between">
              <span className="small muted">Total aujourd’hui</span>
              <strong>{selected.price}</strong>
            </div>
            <div className="row row--between">
              <span className="small muted">Renouvellement</span>
              <span className="small">{status?.renewalNotice}</span>
            </div>
          </div>
        )}

        <div className="pay-methods">
          <span className="small strong">Moyens de paiement</span>
          <div className="pay-methods__list">
            {methods.map((method) => (
              <span className="pay-method" key={method}>
                {method}
              </span>
            ))}
          </div>
          <p className="tiny muted" style={{ marginTop: 8 }}>
            Les moyens réellement proposés (carte, portefeuilles, prélèvement SEPA…) sont affichés et activés par
            Stripe selon votre pays et votre appareil.
          </p>
        </div>

        {!enabled && (
          <div className="alert alert--info">
            <Icon name="clock" size={16} />
            <span>
              {status?.reasonLabel || 'Le paiement en ligne n’est pas encore activé.'} Aucun débit ne peut avoir
              lieu pour le moment.
            </span>
          </div>
        )}

        {problem && (
          <div className="alert alert--error" role="alert">
            {problem}
          </div>
        )}

        <div className="pay-secure">
          <Icon name="lock" size={15} />
          <span>
            Vous serez redirigé vers la page de paiement sécurisée de Stripe. NOX ACADEMY ne reçoit ni ne stocke
            jamais votre numéro de carte bancaire.
          </span>
        </div>

        <div className="pay-actions">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
            Annuler
          </button>
          <button type="button" className="btn" onClick={pay} disabled={!enabled || busy}>
            {busy ? 'Ouverture du paiement…' : 'Continuer vers le paiement sécurisé'}
            {!busy && <Icon name="arrow" size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
}
