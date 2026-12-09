// Parcours de bout en bout de l'API NOX ACADEMY.
// Lance un serveur isolé (base temporaire) et vérifie inscription, accès cours,
// progression, verrouillage Premium, quiz, abonnement et déconnexion.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PORT = 3411;
const BASE = `http://127.0.0.1:${PORT}`;
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nox-test-'));
const failures = [];
let passed = 0;

function check(name, condition, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`  ✓ ${name}`);
  } else {
    failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
    console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

const server = spawn(process.execPath, ['server/index.js'], {
  env: { ...process.env, PORT: String(PORT), DATA_DIR: dataDir, NODE_ENV: 'production' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', (chunk) => {
  serverLog += chunk.toString();
});
server.stderr.on('data', (chunk) => {
  serverLog += chunk.toString();
});

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(`${BASE}/api/health`);
      if (response.ok) return;
    } catch {
      /* pas encore prêt */
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Serveur non disponible.\n${serverLog}`);
}

const jar = new Map();
function cookieHeader() {
  return [...jar.entries()].map(([key, value]) => `${key}=${value}`).join('; ');
}
function storeCookies(response) {
  const raw = response.headers.getSetCookie?.() || [];
  for (const line of raw) {
    const [pair] = line.split(';');
    const index = pair.indexOf('=');
    const name = pair.slice(0, index).trim();
    const value = pair.slice(index + 1).trim();
    if (value === '' || /expires=Thu, 01 Jan 1970/i.test(line)) jar.delete(name);
    else jar.set(name, value);
  }
}

async function call(route, { method = 'GET', body } = {}) {
  const response = await fetch(`${BASE}${route}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(jar.size ? { cookie: cookieHeader() } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'manual',
  });
  storeCookies(response);
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: response.status, json, text };
}

async function main() {
  await waitForServer();
  console.log('\nNOX ACADEMY — parcours API\n');

  const health = await call('/api/health');
  check('santé du serveur', health.status === 200 && health.json?.status === 'ok');

  const catalog = await call('/api/catalog');
  const courses = catalog.json?.courses || [];
  check('catalogue public accessible', catalog.status === 200 && courses.length === 8, `${courses.length} cours`);
  check(
    'cours gratuits et Premium distingués',
    courses.filter((course) => !course.isPremium).length === 4 &&
      courses.filter((course) => course.isPremium).length === 4,
  );
  const premiumSlugs = courses.filter((course) => course.isPremium).map((course) => course.slug);
  check(
    'parcours demandés présents',
    ['python', 'html', 'css', 'javascript', 'roblox', 'unreal', 'design', 'modele-3d'].every((slug) =>
      courses.some((course) => course.slug === slug),
    ),
  );

  const weak = await call('/api/auth/register', {
    method: 'POST',
    body: { name: 'Test Nox', email: 'faible@nox.test', password: 'abc' },
  });
  check('mot de passe faible refusé', weak.status === 400);

  const email = `eleve-${Date.now()}@nox.test`;
  const register = await call('/api/auth/register', {
    method: 'POST',
    body: { name: 'Amina Diallo', email, password: 'NoxAcademy2026', goal: 'Apprendre à programmer' },
  });
  check('inscription acceptée', register.status === 201 && register.json?.user?.email === email);
  check('cookie de session posé', jar.has('nox_session'));
  check('mot de passe jamais renvoyé', !JSON.stringify(register.json).includes('NoxAcademy2026'));

  const me = await call('/api/auth/me');
  check('session reconnue', me.status === 200 && me.json?.user?.name === 'Amina Diallo');
  check('compte gratuit par défaut', me.json?.user?.plan === 'free');

  const python = await call('/api/courses/python');
  const lessonId = python.json?.modules?.[0]?.lessons?.[0]?.id;
  check('cours Python détaillé', python.status === 200 && Boolean(lessonId));
  const lesson = await call(`/api/lessons/${lessonId}`);
  check(
    'leçon gratuite lisible avec contenu',
    lesson.status === 200 && Array.isArray(lesson.json?.lesson?.blocks) && lesson.json.lesson.blocks.length > 0,
  );
  check(
    'exercice interactif présent',
    lesson.json?.lesson?.blocks?.some((block) => block.t === 'exercise'),
  );

  const progress = await call(`/api/lessons/${lessonId}/progress`, { method: 'POST', body: { completed: true } });
  check('progression enregistrée', progress.status === 200 && progress.json?.progress?.percent > 0);

  const dashboard = await call('/api/dashboard');
  check(
    'tableau de bord à jour',
    dashboard.status === 200 && dashboard.json?.stats?.completedLessons >= 1,
    `completedLessons=${dashboard.json?.stats?.completedLessons}`,
  );
  check('reprise de parcours calculée', Boolean(dashboard.json?.continueLearning?.lessonId));

  const lockedSlug = premiumSlugs[0];
  const lockedLesson = await call('/api/courses/' + lockedSlug);
  check('cours Premium marqué verrouillé', lockedLesson.json?.course?.locked === true);
  const lockedId = lockedLesson.json?.modules?.[0]?.lessons?.[0]?.id;
  const denied = await call(`/api/lessons/${lockedId}`);
  check('contenu Premium refusé côté API', denied.status === 403 && denied.json?.error === 'premium_requis');

  const quiz = await call(`/api/quizzes/${python.json?.quiz?.id}`);
  const questions = quiz.json?.quiz?.questions || [];
  check('quiz du cours accessible', quiz.status === 200 && questions.length >= 3);
  check('bonnes réponses non exposées avant tentative', questions.every((q) => q.correctIndex === undefined));

  const answers = {};
  for (const question of questions) answers[question.id] = 0;
  const attempt = await call(`/api/quizzes/${python.json?.quiz?.id}/attempt`, {
    method: 'POST',
    body: { answers },
  });
  check(
    'quiz corrigé et enregistré',
    attempt.status === 200 &&
      typeof attempt.json?.score === 'number' &&
      Array.isArray(attempt.json?.corrections) &&
      attempt.json.corrections.length === questions.length,
  );
  const best = await call(`/api/quizzes/${python.json?.quiz?.id}`);
  check('meilleur score conservé', best.json?.quiz?.best?.attempts >= 1);

  const subscription = await call('/api/subscription', { method: 'POST', body: { plan: 'yearly' } });
  check(
    'demande Premium enregistrée',
    subscription.status === 201 && subscription.json?.subscription?.status === 'pending',
  );
  const duplicate = await call('/api/subscription', { method: 'POST', body: { plan: 'monthly' } });
  check('pas de doublon de demande', duplicate.status === 200 && duplicate.json?.alreadyPending === true);

  const profile = await call('/api/profile', { method: 'PATCH', body: { name: 'Amina D.', goal: 'Créer un jeu Roblox' } });
  check('profil modifiable', profile.status === 200 && profile.json?.user?.name === 'Amina D.');

  const logout = await call('/api/auth/logout', { method: 'POST' });
  check('déconnexion', logout.status === 200 && !jar.has('nox_session'));
  const afterLogout = await call('/api/dashboard');
  check('session fermée côté serveur', afterLogout.status === 401);

  const badLogin = await call('/api/auth/login', {
    method: 'POST',
    body: { email, password: 'MauvaisMotDePasse1' },
  });
  check('mauvais mot de passe rejeté', badLogin.status === 401);

  const login = await call('/api/auth/login', { method: 'POST', body: { email, password: 'NoxAcademy2026' } });
  check('reconnexion réussie', login.status === 200 && jar.has('nox_session'));

  const spa = await fetch(`${BASE}/cours`);
  const spaText = await spa.text();
  check('application servie (SPA)', spa.status === 200 && /<div id="root">/.test(spaText));

  console.log(`\n${passed} vérifications réussies, ${failures.length} échec(s).`);
  if (failures.length > 0) {
    console.log('\nÉchecs :');
    for (const failure of failures) console.log(` - ${failure}`);
    if (serverLog) console.log(`\nJournal serveur :\n${serverLog.slice(-2000)}`);
  }
  return failures.length === 0;
}

let ok = false;
try {
  ok = await main();
} catch (error) {
  console.error('Échec du parcours :', error.message);
} finally {
  server.kill('SIGTERM');
  fs.rmSync(dataDir, { recursive: true, force: true });
}
process.exit(ok ? 0 : 1);
