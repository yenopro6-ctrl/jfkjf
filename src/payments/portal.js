import { api } from '../api.js';

/** Ouvre le portail Stripe de gestion d'abonnement (résiliation, moyen de paiement, factures). */
export async function openPortal() {
  const response = await api.billingPortal();
  if (!response?.url) {
    throw new Error('Le portail de gestion d’abonnement est indisponible pour le moment.');
  }
  window.location.assign(response.url);
}

export function formatDate(iso) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
}
