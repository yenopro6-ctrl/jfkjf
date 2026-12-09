export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(path, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Connexion au serveur impossible. Vérifiez votre réseau.', 0, 'network');
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message =
      data?.message ||
      (response.status === 401
        ? 'Connectez-vous pour continuer.'
        : response.status === 403
          ? 'Accès réservé aux membres Premium.'
          : 'Une erreur est survenue.');
    throw new ApiError(message, response.status, data?.error || 'erreur');
  }

  return data;
}

export const api = {
  me: () => request('/api/auth/me'),
  register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  catalog: () => request('/api/catalog'),
  course: (slug) => request(`/api/courses/${encodeURIComponent(slug)}`),
  lesson: (id) => request(`/api/lessons/${encodeURIComponent(id)}`),
  setLessonProgress: (id, completed) =>
    request(`/api/lessons/${encodeURIComponent(id)}/progress`, {
      method: 'POST',
      body: { completed },
    }),
  quiz: (id) => request(`/api/quizzes/${encodeURIComponent(id)}`),
  submitQuiz: (id, answers) =>
    request(`/api/quizzes/${encodeURIComponent(id)}/attempt`, { method: 'POST', body: { answers } }),
  dashboard: () => request('/api/dashboard'),
  updateProfile: (payload) => request('/api/profile', { method: 'PATCH', body: payload }),
  subscription: () => request('/api/subscription'),
  requestPremium: (plan) => request('/api/subscription', { method: 'POST', body: { plan } }),
  plans: () => request('/api/plans'),
};
