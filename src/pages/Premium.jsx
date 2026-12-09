import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { ErrorPanel, Icon, Loader, useAsync, useDocumentTitle } from '../ui.jsx';
import PaymentDialog from '../payments/PaymentDialog.jsx';
import { formatDate, openPortal } from '../payments/portal.js';

const FAQ = [
  {
    q: 'Quand mon abonnement sera-t-il activé ?',
    a: 'Immédiatement après la confirmation du paiement par Stripe. Vous recevez une page de confirmation et votre accès Premium s’active automatiquement.',
  },
  {
    q: 'Puis-je annuler à tout moment ?',
    a: 'Oui. L’offre mensuelle est sans engagement. L’offre annuelle inclut deux mois offerts par rapport au mensuel.',
  },
  {
    q: 'Que se passe-t-il si je reste gratuit ?',
    a: 'Vous conservez l’accès permanent aux quatre parcours gratuits, aux quiz, aux exercices et au suivi de progression.',
  },
];

export default function Premium() {
  useDocumentTitle('NOX Premium');
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(
    async () => {
      const plans = await api.plans();
      const billing = await api.billingStatus();
      if (!user) return { ...plans, subscription: null, billing };
      const subscription = await api.subscription();
      return { ...plans, subscription: subscription.subscription, billing };
    },
    [user?.id],
  );

  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');
  const [dialogPlan, setDialogPlan] = useState(null);
  const [portalBusy, setPortalBusy] = useState(false);

  const closeDialog = useCallback(() => setDialogPlan(null), []);

  function openCheckout(planId) {
    if (!user) {
      window.location.assign('/inscription');
      return;
    }
    setProblem('');
    setNotice('');
    setDialogPlan(planId);
  }

  async function manageSubscription() {
    setProblem('');
    setPortalBusy(true);
    try {
      await openPortal();
    } catch (portalError) {
      setProblem(portalError.message);
      setPortalBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="page">
        <div className="container">
          <Loader label="Chargement des offres…" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <div className="container">
          <ErrorPanel message={error.message} onRetry={reload} />
        </div>
      </div>
    );
  }

  const { plans, features, subscription, billing } = data;
  const displayPlans = billing?.plans?.length ? billing.plans : plans;
  const membership = billing?.membership || null;
  const isPremium = user?.plan === 'premium' || Boolean(membership?.active);
  const renewalDate = formatDate(membership?.currentPeriodEnd);
  const pendingPlan = subscription?.status === 'pending'
    ? plans.find((plan) => plan.id === subscription.plan)
    : null;

  return (
    <div className="page">
      <section className="section section--tight">
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 700, margin: '0 auto' }}>
            <span className="badge-premium">
              <Icon name="crown" size={14} /> NOX Premium
            </span>
            <h1 style={{ fontSize: 'clamp(1.9rem, 4vw, 2.9rem)', marginTop: 16 }}>
              Passez au niveau supérieur.
            </h1>
            <p className="lead" style={{ marginTop: 12 }}>
              Débloquez Roblox, Unreal Engine, le design graphique et la 3D, avec des projets guidés et des
              ressources téléchargeables.
            </p>
            {!isPremium && (
              <div style={{ marginTop: 22 }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() =>
                    openCheckout(displayPlans.find((plan) => plan.highlight)?.id || displayPlans[0]?.id)
                  }
                >
                  Passer à Premium <Icon name="arrow" size={16} />
                </button>
                {billing && !billing.enabled && (
                  <p className="tiny muted" style={{ marginTop: 10 }}>
                    {billing.reasonLabel} Aucun débit ne peut avoir lieu pour le moment.
                  </p>
                )}
              </div>
            )}
          </div>

          {isPremium && (
            <div className="alert alert--ok" style={{ marginTop: 24 }}>
              <Icon name="check" size={16} /> Votre compte est Premium : tous les parcours sont accessibles.
            </div>
          )}

          {pendingPlan && (
            <div className="alert alert--info" style={{ marginTop: 24 }}>
              <Icon name="clock" size={16} /> Demande <strong>{pendingPlan.name}</strong> (
              {pendingPlan.price} {pendingPlan.period}) enregistrée. Activation dès l’ouverture des paiements.
            </div>
          )}

          {membership && membership.status !== 'none' && (
            <div className={`card membership${membership.active ? ' membership--active' : ''}`} style={{ marginTop: 24 }}>
              <div className="row row--between" style={{ flexWrap: 'wrap', gap: 14 }}>
                <div>
                  <span className="membership__label">
                    {membership.active ? 'Abonnement Premium actif' : 'Abonnement Premium'}
                  </span>
                  <p className="membership__plan">
                    {membership.plan === 'yearly'
                      ? 'Offre annuelle'
                      : membership.plan === 'monthly'
                        ? 'Offre mensuelle'
                        : 'Offre Premium'}
                    {membership.priceLabel ? ` — ${membership.priceLabel}` : ''}
                  </p>
                  <p className="small muted" style={{ marginTop: 6 }}>
                    {membership.active
                      ? membership.cancelAtPeriodEnd
                        ? `Résiliation programmée : l’accès Premium se termine le ${renewalDate || 'à la fin de la période en cours'}.`
                        : `Prochain renouvellement le ${renewalDate || 'date communiquée par Stripe'}.`
                      : membership.status === 'past_due'
                        ? 'Le dernier paiement a été refusé. Mettez à jour votre moyen de paiement pour retrouver l’accès Premium.'
                        : membership.status === 'canceled'
                          ? 'Abonnement résilié. Vous pouvez vous réabonner à tout moment.'
                          : 'Aucun paiement confirmé pour le moment.'}
                  </p>
                </div>
                <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
                  {membership.canManage && (
                    <button type="button" className="btn btn--ghost" onClick={manageSubscription} disabled={portalBusy}>
                      {portalBusy ? 'Ouverture…' : 'Gérer mon abonnement'}
                    </button>
                  )}
                  {!membership.active && (
                    <button type="button" className="btn" onClick={() => openCheckout(membership.plan || 'monthly')}>
                      {membership.status === 'past_due' ? 'Réessayer le paiement' : 'Passer à Premium'}
                    </button>
                  )}
                </div>
              </div>
              {membership.status === 'past_due' && (
                <p className="tiny muted" style={{ marginTop: 10 }}>
                  Aucun accès Premium n’est accordé tant que le prestataire n’a pas confirmé un paiement.
                </p>
              )}
            </div>
          )}

          <div className="plans" style={{ marginTop: 30 }}>
            <div className="plan">
              <span className="plan__name">Gratuit</span>
              <div className="plan__price">
                0 €<span className="plan__period">pour toujours</span>
              </div>
              <p className="plan__note">Le socle pour apprendre à coder sérieusement.</p>
              <ul className="plan__list">
                {features
                  .filter((feature) => feature.free)
                  .map((feature) => (
                    <li key={feature.label}>
                      <Icon name="check" size={15} /> {feature.label}
                    </li>
                  ))}
              </ul>
              <Link className="btn btn--ghost btn--block" to={user ? '/cours' : '/inscription'}>
                {user ? 'Accéder aux cours' : 'Commencer gratuitement'}
              </Link>
            </div>

            {displayPlans.map((plan) => (
              <div className={`plan${plan.highlight ? ' plan--featured' : ''}`} key={plan.id}>
                {plan.highlight && <span className="plan__flag">Le plus choisi</span>}
                <span className="plan__name">{plan.name}</span>
                <div className="plan__price">
                  {plan.price}
                  <span className="plan__period">{plan.period}</span>
                </div>
                <p className="plan__note">{plan.note}</p>
                <ul className="plan__list">
                  {features
                    .filter((feature) => feature.premium)
                    .map((feature) => (
                      <li key={feature.label}>
                        <Icon name="check" size={15} /> {feature.label}
                      </li>
                    ))}
                </ul>
                <button
                  type="button"
                  className="btn btn--block"
                  onClick={() => openCheckout(plan.id)}
                  disabled={isPremium}
                >
                  {isPremium ? 'Déjà membre Premium' : `Passer à Premium — ${plan.name.toLowerCase()}`}
                </button>
              </div>
            ))}
          </div>

          {notice && <div className="alert alert--ok" style={{ marginTop: 18 }}>{notice}</div>}
          {problem && <div className="alert alert--error" style={{ marginTop: 18 }}>{problem}</div>}

          <div className="card card--flat" style={{ marginTop: 34 }}>
            <div className="row row--between" style={{ flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h2 style={{ fontSize: '1.2rem' }}>Comparer les offres</h2>
                <p className="small muted" style={{ marginTop: 6 }}>
                  Ce qui est inclus selon votre compte.
                </p>
              </div>
              <Link className="link small" to="/cours">
                Voir les parcours →
              </Link>
            </div>
            <div className="feature-table" style={{ marginTop: 18 }}>
              <div className="feature-table__head">
                <span>Inclus</span>
                <span>Gratuit</span>
                <span>Premium</span>
              </div>
              {features.map((feature) => (
                <div className="feature-table__row" key={feature.label}>
                  <span>{feature.label}</span>
                  <span>{feature.free ? <Icon name="check" size={15} /> : <span className="muted">—</span>}</span>
                  <span>{feature.premium ? <Icon name="check" size={15} /> : <span className="muted">—</span>}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="stack" style={{ marginTop: 30, gap: 12 }}>
            <h2 style={{ fontSize: '1.2rem' }}>Questions fréquentes</h2>
            {FAQ.map((item) => (
              <div className="card card--flat" key={item.q}>
                <p className="strong">{item.q}</p>
                <p className="small muted" style={{ marginTop: 6 }}>{item.a}</p>
              </div>
            ))}
          </div>

          <div className="cta-band" style={{ marginTop: 34 }}>
            <div>
              <h2 style={{ fontSize: '1.35rem' }}>Prêt à créer vos propres jeux et univers ?</h2>
              <p className="small" style={{ color: 'rgba(255,255,255,.72)', marginTop: 6 }}>
                Commencez par les fondamentaux gratuits, puis ouvrez les parcours avancés.
              </p>
            </div>
            <Link className="btn btn--light" to={user ? '/cours' : '/inscription'}>
              {user ? 'Explorer le catalogue' : 'Créer mon compte'}
              <Icon name="arrow" size={16} />
            </Link>
          </div>
        </div>
      </section>

      <PaymentDialog
        open={Boolean(dialogPlan)}
        status={billing}
        initialPlan={dialogPlan || 'monthly'}
        onClose={closeDialog}
      />
    </div>
  );
}
