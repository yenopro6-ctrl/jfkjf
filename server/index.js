import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { db, publicUser } from './db.js';
import { planFeatures, premiumPlans } from './content.js';
import { robloxBodyParser, robloxRouter } from './roblox/routes.js';
import { paymentsRouter } from './payments/routes.js';
import {
  attachUser,
  clearSessionCookie,
  createSession,
  currentUser,
  destroySession,
  hashPassword,
  initials,
  isValidEmail,
  normalizeEmail,
  passwordProblem,
  purgeExpiredSessions,
  rateLimit,
  requireAuth,
  setSessionCookie,
  verifyPassword,
} from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.disable('x-powered-by');
// Le fichier de place Roblox dépasse la limite JSON globale : analyseur dédié.
app.use('/api/roblox/tracks', robloxBodyParser);
/* Le webhook Stripe a besoin du corps brut : la signature HMAC porte sur les octets exacts. */
app.use('/api/billing/webhook', express.raw({ type: '*/*', limit: '1mb' }));

app.use(express.json({ limit: '64kb' }));

/* --------------------------------------------------------------- hardening */

app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'SAMEORIGIN');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  res.set(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "img-src 'self' data:",
      "style-src 'self' 'unsafe-inline'",
      "script-src 'self'",
      "connect-src 'self'",
      "frame-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
  );
  if (process.env.NODE_ENV === 'production') {
    res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

/** Refuse les mutations cross-origin (protection CSRF complémentaire à SameSite). */
app.use((req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (!origin) return next();
  try {
    const host = new URL(origin).host;
    if (host !== req.headers.host) {
      return res.status(403).json({ error: 'origine_non_autorisee' });
    }
  } catch {
    return res.status(403).json({ error: 'origine_non_autorisee' });
  }
  next();
});

app.use(attachUser);

app.use('/api/roblox', robloxRouter);
app.use('/api', paymentsRouter);

/* ------------------------------------------------------------------- helpers */

const nowIso = () => new Date().toISOString();

function courseRows() {
  return db.prepare('SELECT * FROM courses ORDER BY sort_order').all();
}

function lessonRowsForCourse(slug) {
  return db.prepare('SELECT * FROM lessons WHERE course_slug = ? ORDER BY sort_order').all(slug);
}

function quizRowForCourse(slug) {
  return db.prepare('SELECT * FROM quizzes WHERE course_slug = ?').get(slug);
}

function completedLessonIds(userId) {
  if (!userId) return new Set();
  const rows = db.prepare('SELECT lesson_id FROM lesson_progress WHERE user_id = ?').all(userId);
  return new Set(rows.map((row) => row.lesson_id));
}

function quizBests(userId) {
  if (!userId) return new Map();
  const rows = db
    .prepare(
      `SELECT quiz_id,
              MAX(CAST(score AS REAL) / total) AS best,
              MAX(passed) AS passed,
              COUNT(*) AS attempts
       FROM quiz_attempts WHERE user_id = ? GROUP BY quiz_id`,
    )
    .all(userId);
  return new Map(
    rows.map((row) => [
      row.quiz_id,
      {
        best: Math.round((row.best || 0) * 100),
        passed: Boolean(row.passed),
        attempts: row.attempts,
      },
    ]),
  );
}

function courseProgress(userId, slug, doneSet, bests) {
  const lessons = lessonRowsForCourse(slug);
  const quiz = quizRowForCourse(slug);
  const completed = lessons.filter((lesson) => doneSet.has(lesson.id)).length;
  const quizState = quiz ? bests.get(quiz.id) || { best: 0, passed: false, attempts: 0 } : null;
  const lessonPart = lessons.length ? completed / lessons.length : 0;
  const quizPart = quizState?.passed ? 1 : 0;
  const percent = Math.round(((lessonPart * 0.8 + quizPart * 0.2) / 1) * 100);
  return {
    completedLessons: completed,
    totalLessons: lessons.length,
    percent: Math.min(100, percent),
    quiz: quizState,
    finished: lessons.length > 0 && completed === lessons.length && Boolean(quizState?.passed),
  };
}

function canAccess(userRow, isPremiumCourse) {
  if (!isPremiumCourse) return true;
  return Boolean(userRow && userRow.plan === 'premium');
}

function publicCourse(row, userId, doneSet, bests) {
  const lessons = lessonRowsForCourse(row.slug);
  const quiz = quizRowForCourse(row.slug);
  const progress = courseProgress(userId, row.slug, doneSet, bests);
  return {
    slug: row.slug,
    title: row.title,
    tagline: row.tagline,
    description: row.description,
    category: row.category,
    level: row.level,
    isPremium: Boolean(row.is_premium),
    accent: row.accent,
    icon: row.icon,
    duration: row.duration_min,
    lessonCount: lessons.length,
    quizId: quiz?.id || null,
    locked: !canAccess(userId ? { plan: userId.plan } : null, Boolean(row.is_premium)),
    progress,
  };
}

function toPublicLesson(row, doneSet) {
  return {
    id: row.id,
    module: row.module_title,
    title: row.title,
    summary: row.summary,
    duration: row.duration_min,
    completed: doneSet.has(row.id),
  };
}

function findLessonWithCourse(id) {
  return db
    .prepare(
      `SELECT l.*, c.title AS course_title, c.is_premium, c.slug AS course_slug, c.accent
       FROM lessons l JOIN courses c ON c.slug = l.course_slug
       WHERE l.id = ?`,
    )
    .get(id);
}

function parseJson(value, fallback) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function premiumPayload() {
  return { error: 'premium_requis', message: 'Ce contenu fait partie de NOX Premium.' };
}

/* ---------------------------------------------------------------------- api */

app.get('/api/health', (_req, res) => {
  const courses = db.prepare('SELECT COUNT(*) AS n FROM courses').get().n;
  res.json({ status: 'ok', courses, time: nowIso() });
});

app.get('/api/plans', (_req, res) => {
  res.json({ plans: premiumPlans, features: planFeatures });
});

/* auth */

app.post('/api/auth/register', rateLimit({ max: 8 }), (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = normalizeEmail(req.body?.email);
  const password = String(req.body?.password || '');
  const goal = String(req.body?.goal || '').trim().slice(0, 120);

  if (name.length < 2 || name.length > 60) {
    return res.status(400).json({ error: 'nom_invalide', message: 'Indiquez un nom entre 2 et 60 caractères.' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'email_invalide', message: 'Adresse e-mail invalide.' });
  }
  const problem = passwordProblem(password);
  if (problem) return res.status(400).json({ error: 'mot_de_passe_faible', message: problem });

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'email_deja_utilise', message: 'Un compte existe déjà avec cet e-mail.' });
  }

  const info = db
    .prepare('INSERT INTO users (name, email, password_hash, goal, avatar) VALUES (?, ?, ?, ?, ?)')
    .run(name, email, hashPassword(password), goal || null, initials(name));

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
  purgeExpiredSessions();
  const { token, expires } = createSession(user.id);
  setSessionCookie(res, token, expires);
  res.status(201).json({ user: publicUser(user) });
});

app.post('/api/auth/login', rateLimit({ max: 10 }), (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = String(req.body?.password || '');

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'identifiants_invalides', message: 'E-mail ou mot de passe incorrect.' });
  }

  purgeExpiredSessions();
  const { token, expires } = createSession(user.id);
  setSessionCookie(res, token, expires);
  res.json({ user: publicUser(user) });
});

app.post('/api/auth/logout', (req, res) => {
  destroySession(req.sessionToken);
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  res.json({ user: currentUser(req) });
});

/* catalogue */

app.get('/api/catalog', (req, res) => {
  const doneSet = completedLessonIds(req.user?.id);
  const bests = quizBests(req.user?.id);
  const rows = courseRows();
  const list = rows.map((row) => publicCourse(row, req.user, doneSet, bests));
  const categories = [...new Set(list.map((course) => course.category))];
  res.json({
    user: currentUser(req),
    courses: list,
    categories,
    stats: {
      courses: list.length,
      freeCourses: list.filter((c) => !c.isPremium).length,
      premiumCourses: list.filter((c) => c.isPremium).length,
      lessons: db.prepare('SELECT COUNT(*) AS n FROM lessons').get().n,
      quizzes: db.prepare('SELECT COUNT(*) AS n FROM quizzes').get().n,
    },
    plans: premiumPlans,
    features: planFeatures,
  });
});

app.get('/api/courses/:slug', (req, res) => {
  const row = db.prepare('SELECT * FROM courses WHERE slug = ?').get(req.params.slug);
  if (!row) return res.status(404).json({ error: 'cours_introuvable' });

  const doneSet = completedLessonIds(req.user?.id);
  const bests = quizBests(req.user?.id);
  const course = publicCourse(row, req.user, doneSet, bests);
  const lessons = lessonRowsForCourse(row.slug);
  const quiz = quizRowForCourse(row.slug);

  const modules = [];
  for (const lesson of lessons) {
    const publicLesson = toPublicLesson(lesson, doneSet);
    let group = modules.find((entry) => entry.title === lesson.module_title);
    if (!group) {
      group = { title: lesson.module_title, lessons: [] };
      modules.push(group);
    }
    group.lessons.push(publicLesson);
  }

  const firstIncomplete = lessons.find((lesson) => !doneSet.has(lesson.id)) || lessons[0] || null;

  res.json({
    user: currentUser(req),
    course,
    modules,
    nextLessonId: firstIncomplete?.id || null,
    quiz: quiz
      ? {
          id: quiz.id,
          title: quiz.title,
          passScore: quiz.pass_score,
          questionCount: db.prepare('SELECT COUNT(*) AS n FROM questions WHERE quiz_id = ?').get(quiz.id).n,
          best: bests.get(quiz.id) || { best: 0, passed: false, attempts: 0 },
        }
      : null,
  });
});

/* leçons */

app.get('/api/lessons/:id', (req, res) => {
  const lesson = findLessonWithCourse(req.params.id);
  if (!lesson) return res.status(404).json({ error: 'lecon_introuvable' });
  if (!canAccess(req.user, Boolean(lesson.is_premium))) {
    return res.status(403).json(premiumPayload());
  }

  const siblings = lessonRowsForCourse(lesson.course_slug);
  const index = siblings.findIndex((row) => row.id === lesson.id);
  const doneSet = completedLessonIds(req.user?.id);

  res.json({
    user: currentUser(req),
    lesson: {
      id: lesson.id,
      module: lesson.module_title,
      title: lesson.title,
      summary: lesson.summary,
      duration: lesson.duration_min,
      blocks: parseJson(lesson.content, []),
      completed: doneSet.has(lesson.id),
      courseSlug: lesson.course_slug,
      courseTitle: lesson.course_title,
      accent: lesson.accent,
      position: index + 1,
      total: siblings.length,
      prevId: index > 0 ? siblings[index - 1].id : null,
      nextId: index >= 0 && index < siblings.length - 1 ? siblings[index + 1].id : null,
    },
  });
});

app.post('/api/lessons/:id/progress', requireAuth, (req, res) => {
  const lesson = findLessonWithCourse(req.params.id);
  if (!lesson) return res.status(404).json({ error: 'lecon_introuvable' });
  if (!canAccess(req.user, Boolean(lesson.is_premium))) {
    return res.status(403).json(premiumPayload());
  }

  const completed = req.body?.completed !== false;
  if (completed) {
    db.prepare('INSERT OR IGNORE INTO lesson_progress (user_id, lesson_id) VALUES (?, ?)').run(
      req.user.id,
      lesson.id,
    );
  } else {
    db.prepare('DELETE FROM lesson_progress WHERE user_id = ? AND lesson_id = ?').run(
      req.user.id,
      lesson.id,
    );
  }

  const doneSet = completedLessonIds(req.user.id);
  const bests = quizBests(req.user.id);
  res.json({
    ok: true,
    completed: doneSet.has(lesson.id),
    progress: courseProgress(req.user.id, lesson.course_slug, doneSet, bests),
  });
});

/* quiz */

app.get('/api/quizzes/:id', (req, res) => {
  const quiz = db
    .prepare(
      `SELECT q.*, c.is_premium, c.title AS course_title, c.slug AS course_slug
       FROM quizzes q JOIN courses c ON c.slug = q.course_slug WHERE q.id = ?`,
    )
    .get(req.params.id);
  if (!quiz) return res.status(404).json({ error: 'quiz_introuvable' });
  if (!canAccess(req.user, Boolean(quiz.is_premium))) {
    return res.status(403).json(premiumPayload());
  }

  const questions = db
    .prepare('SELECT id, prompt, options FROM questions WHERE quiz_id = ? ORDER BY sort_order')
    .all(quiz.id)
    .map((row) => ({ id: row.id, prompt: row.prompt, options: parseJson(row.options, []) }));

  const bests = quizBests(req.user?.id);
  res.json({
    user: currentUser(req),
    quiz: {
      id: quiz.id,
      title: quiz.title,
      passScore: quiz.pass_score,
      courseTitle: quiz.course_title,
      courseSlug: quiz.course_slug,
      questions,
      best: bests.get(quiz.id) || { best: 0, passed: false, attempts: 0 },
    },
  });
});

app.post('/api/quizzes/:id/attempt', requireAuth, (req, res) => {
  const quiz = db
    .prepare(
      `SELECT q.*, c.is_premium FROM quizzes q JOIN courses c ON c.slug = q.course_slug WHERE q.id = ?`,
    )
    .get(req.params.id);
  if (!quiz) return res.status(404).json({ error: 'quiz_introuvable' });
  if (!canAccess(req.user, Boolean(quiz.is_premium))) {
    return res.status(403).json(premiumPayload());
  }

  const answers = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
  const questions = db
    .prepare('SELECT * FROM questions WHERE quiz_id = ? ORDER BY sort_order')
    .all(quiz.id);

  let score = 0;
  const corrections = questions.map((question) => {
    const given = Number(answers[question.id]);
    const correct = Number.isInteger(given) && given === question.correct_index;
    if (correct) score += 1;
    return {
      questionId: question.id,
      given: Number.isInteger(given) ? given : null,
      correctIndex: question.correct_index,
      correct,
      explanation: question.explanation,
    };
  });

  const total = questions.length;
  const percent = total ? Math.round((score / total) * 100) : 0;
  const passed = percent >= quiz.pass_score;

  db.prepare(
    'INSERT INTO quiz_attempts (user_id, quiz_id, score, total, passed) VALUES (?, ?, ?, ?, ?)',
  ).run(req.user.id, quiz.id, score, total, passed ? 1 : 0);

  const doneSet = completedLessonIds(req.user.id);
  const bests = quizBests(req.user.id);

  res.json({
    ok: true,
    score,
    total,
    percent,
    passed,
    passScore: quiz.pass_score,
    corrections,
    progress: courseProgress(req.user.id, quiz.course_slug, doneSet, bests),
  });
});

/* tableau de bord */

app.get('/api/dashboard', requireAuth, (req, res) => {
  const doneSet = completedLessonIds(req.user.id);
  const bests = quizBests(req.user.id);
  const rows = courseRows();
  const courses = rows.map((row) => publicCourse(row, req.user, doneSet, bests));

  const started = courses.filter((course) => course.progress.completedLessons > 0 || course.progress.quiz.attempts > 0);
  const totalLessons = courses.reduce((sum, course) => sum + course.progress.totalLessons, 0);
  const completedLessons = doneSet.size;

  const activity = db
    .prepare(
      `SELECT 'lecon' AS kind, l.title AS label, c.title AS course, p.completed_at AS at
       FROM lesson_progress p
       JOIN lessons l ON l.id = p.lesson_id
       JOIN courses c ON c.slug = l.course_slug
       WHERE p.user_id = ?
       UNION ALL
       SELECT 'quiz' AS kind, q.title AS label, c.title AS course, a.created_at AS at
       FROM quiz_attempts a
       JOIN quizzes q ON q.id = a.quiz_id
       JOIN courses c ON c.slug = q.course_slug
       WHERE a.user_id = ?
       ORDER BY at DESC LIMIT 8`,
    )
    .all(req.user.id, req.user.id);

  const attempts = db
    .prepare('SELECT score, total FROM quiz_attempts WHERE user_id = ?')
    .all(req.user.id);
  const averageScore = attempts.length
    ? Math.round(
        (attempts.reduce((sum, attempt) => sum + attempt.score / attempt.total, 0) / attempts.length) * 100,
      )
    : 0;

  let continueCourse = null;
  let continueLessonId = null;
  for (const row of rows) {
    const lessons = lessonRowsForCourse(row.slug);
    const pending = lessons.find((lesson) => !doneSet.has(lesson.id));
    if (pending && canAccess(req.user, Boolean(row.is_premium))) {
      continueCourse = courses.find((course) => course.slug === row.slug);
      continueLessonId = pending.id;
      break;
    }
  }

  const subscription = db
    .prepare('SELECT * FROM subscriptions WHERE user_id = ? ORDER BY id DESC LIMIT 1')
    .get(req.user.id);

  res.json({
    user: currentUser(req),
    stats: {
      totalLessons,
      completedLessons,
      overallPercent: totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0,
      coursesStarted: started.length,
      coursesFinished: courses.filter((course) => course.progress.finished).length,
      quizzesPassed: [...bests.values()].filter((entry) => entry.passed).length,
      quizAttempts: attempts.length,
      averageScore,
      minutesLearned: courses.reduce((sum, course) => {
        const ratio = course.progress.percent / 100;
        return sum + Math.round(course.duration * ratio);
      }, 0),
    },
    courses,
    continueLearning: continueCourse ? { course: continueCourse, lessonId: continueLessonId } : null,
    activity,
    subscription: subscription || null,
    plans: premiumPlans,
  });
});

/* profil */

app.patch('/api/profile', requireAuth, (req, res) => {
  const name = String(req.body?.name ?? req.user.name).trim();
  const goal = String(req.body?.goal ?? req.user.goal ?? '').trim().slice(0, 120);
  const avatar = String(req.body?.avatar ?? req.user.avatar ?? '').trim().toUpperCase().slice(0, 2);

  if (name.length < 2 || name.length > 60) {
    return res.status(400).json({ error: 'nom_invalide', message: 'Indiquez un nom entre 2 et 60 caractères.' });
  }

  db.prepare('UPDATE users SET name = ?, goal = ?, avatar = ? WHERE id = ?').run(
    name,
    goal || null,
    avatar || initials(name),
    req.user.id,
  );
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: publicUser(updated) });
});

/* abonnement premium (préparation) */

app.get('/api/subscription', requireAuth, (req, res) => {
  const subscription = db
    .prepare('SELECT * FROM subscriptions WHERE user_id = ? ORDER BY id DESC LIMIT 1')
    .get(req.user.id);
  res.json({ subscription: subscription || null, plans: premiumPlans });
});

app.post('/api/subscription', requireAuth, (req, res) => {
  const planId = String(req.body?.plan || '');
  const plan = premiumPlans.find((entry) => entry.id === planId);
  if (!plan) {
    return res.status(400).json({ error: 'offre_invalide', message: 'Choisissez une offre Premium valide.' });
  }

  const pending = db
    .prepare("SELECT * FROM subscriptions WHERE user_id = ? AND status = 'pending' ORDER BY id DESC LIMIT 1")
    .get(req.user.id);
  if (pending) {
    return res.status(200).json({ subscription: pending, alreadyPending: true });
  }

  const info = db
    .prepare('INSERT INTO subscriptions (user_id, plan, status, price_label) VALUES (?, ?, ?, ?)')
    .run(req.user.id, plan.id, 'pending', `${plan.price} ${plan.period}`);

  const subscription = db.prepare('SELECT * FROM subscriptions WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ subscription });
});

/* -------------------------------------------------------------- static app */

const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(
    express.static(distDir, {
      index: false,
      setHeaders(res, filePath) {
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.set('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    }),
  );
}

app.use((req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
  const indexFile = path.join(distDir, 'index.html');
  if (fs.existsSync(indexFile)) {
    return res.sendFile(indexFile);
  }
  res
    .status(503)
    .type('text/plain')
    .send("Interface non compilée. Lancez `npm run build` puis `npm start`.");
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'route_inconnue' });
});

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'json_invalide' });
  }
  console.error('[nox] erreur serveur:', err?.message);
  res.status(500).json({ error: 'erreur_serveur' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`NOX ACADEMY prêt sur http://0.0.0.0:${PORT}`);
});

export default app;
