import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { courses } from './content.js';

const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
fs.mkdirSync(dataDir, { recursive: true });

export const dbPath = path.join(dataDir, 'nox-academy.db');
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'free',
  goal TEXT,
  avatar TEXT NOT NULL DEFAULT 'NX',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS courses (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  tagline TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  level TEXT NOT NULL,
  is_premium INTEGER NOT NULL DEFAULT 0,
  accent TEXT NOT NULL,
  icon TEXT NOT NULL,
  duration_min INTEGER NOT NULL,
  sort_order INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS lessons (
  id TEXT PRIMARY KEY,
  course_slug TEXT NOT NULL REFERENCES courses(slug) ON DELETE CASCADE,
  module_title TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  duration_min INTEGER NOT NULL,
  content TEXT NOT NULL,
  sort_order INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_lessons_course ON lessons(course_slug, sort_order);

CREATE TABLE IF NOT EXISTS quizzes (
  id TEXT PRIMARY KEY,
  course_slug TEXT NOT NULL REFERENCES courses(slug) ON DELETE CASCADE,
  title TEXT NOT NULL,
  pass_score INTEGER NOT NULL DEFAULT 70
);

CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  quiz_id TEXT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  prompt TEXT NOT NULL,
  options TEXT NOT NULL,
  correct_index INTEGER NOT NULL,
  explanation TEXT NOT NULL,
  sort_order INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_questions_quiz ON questions(quiz_id, sort_order);

CREATE TABLE IF NOT EXISTS lesson_progress (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  completed_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quiz_id TEXT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  total INTEGER NOT NULL,
  passed INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_attempts_user ON quiz_attempts(user_id, created_at);

CREATE TABLE IF NOT EXISTS subscriptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  price_label TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions(user_id, created_at);
`);

db.exec(`
CREATE TABLE IF NOT EXISTS roblox_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  track_slug TEXT NOT NULL,
  challenge_slug TEXT NOT NULL,
  status TEXT NOT NULL,
  score INTEGER NOT NULL DEFAULT 0,
  max_score INTEGER NOT NULL DEFAULT 0,
  xp INTEGER NOT NULL DEFAULT 0,
  fingerprint TEXT,
  script_hashes TEXT NOT NULL DEFAULT '[]',
  lua_hash TEXT,
  stats TEXT NOT NULL DEFAULT '{}',
  checks TEXT NOT NULL DEFAULT '[]',
  blockers TEXT NOT NULL DEFAULT '[]',
  explanation TEXT,
  place_name TEXT,
  place_bytes INTEGER NOT NULL DEFAULT 0,
  screenshots INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_roblox_sub_user ON roblox_submissions(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_roblox_sub_fingerprint ON roblox_submissions(fingerprint);

CREATE TABLE IF NOT EXISTS roblox_progress (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  challenge_key TEXT NOT NULL,
  track_slug TEXT NOT NULL,
  challenge_slug TEXT NOT NULL,
  xp INTEGER NOT NULL DEFAULT 0,
  validated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, challenge_key)
);
CREATE INDEX IF NOT EXISTS idx_roblox_progress_user ON roblox_progress(user_id);
`);

/** Insère / met à jour le catalogue sans perdre la progression des membres. */
function seed() {
  const upsertCourse = db.prepare(`
    INSERT INTO courses (slug, title, tagline, description, category, level, is_premium, accent, icon, duration_min, sort_order)
    VALUES (@slug, @title, @tagline, @description, @category, @level, @isPremium, @accent, @icon, @duration, @sortOrder)
    ON CONFLICT(slug) DO UPDATE SET
      title = excluded.title, tagline = excluded.tagline, description = excluded.description,
      category = excluded.category, level = excluded.level, is_premium = excluded.is_premium,
      accent = excluded.accent, icon = excluded.icon, duration_min = excluded.duration_min,
      sort_order = excluded.sort_order
  `);
  const upsertLesson = db.prepare(`
    INSERT INTO lessons (id, course_slug, module_title, title, summary, duration_min, content, sort_order)
    VALUES (@id, @courseSlug, @module, @title, @summary, @duration, @content, @sortOrder)
    ON CONFLICT(id) DO UPDATE SET
      course_slug = excluded.course_slug, module_title = excluded.module_title, title = excluded.title,
      summary = excluded.summary, duration_min = excluded.duration_min, content = excluded.content,
      sort_order = excluded.sort_order
  `);
  const upsertQuiz = db.prepare(`
    INSERT INTO quizzes (id, course_slug, title, pass_score)
    VALUES (@id, @courseSlug, @title, @passScore)
    ON CONFLICT(id) DO UPDATE SET
      course_slug = excluded.course_slug, title = excluded.title, pass_score = excluded.pass_score
  `);
  const upsertQuestion = db.prepare(`
    INSERT INTO questions (id, quiz_id, prompt, options, correct_index, explanation, sort_order)
    VALUES (@id, @quizId, @prompt, @options, @correct, @explanation, @sortOrder)
    ON CONFLICT(id) DO UPDATE SET
      quiz_id = excluded.quiz_id, prompt = excluded.prompt, options = excluded.options,
      correct_index = excluded.correct_index, explanation = excluded.explanation, sort_order = excluded.sort_order
  `);

  const run = db.transaction(() => {
    for (const course of courses) {
      upsertCourse.run({
        slug: course.slug,
        title: course.title,
        tagline: course.tagline,
        description: course.description,
        category: course.category,
        level: course.level,
        isPremium: course.isPremium ? 1 : 0,
        accent: course.accent,
        icon: course.icon,
        duration: course.duration,
        sortOrder: course.sortOrder,
      });

      course.lessons.forEach((lesson, index) => {
        upsertLesson.run({
          id: lesson.id,
          courseSlug: course.slug,
          module: lesson.module,
          title: lesson.title,
          summary: lesson.summary,
          duration: lesson.duration,
          content: JSON.stringify(lesson.content),
          sortOrder: index,
        });
      });

      upsertQuiz.run({
        id: course.quiz.id,
        courseSlug: course.slug,
        title: course.quiz.title,
        passScore: course.quiz.passScore,
      });

      course.quiz.questions.forEach((question, index) => {
        upsertQuestion.run({
          id: question.id,
          quizId: course.quiz.id,
          prompt: question.prompt,
          options: JSON.stringify(question.options),
          correct: question.correct,
          explanation: question.explanation,
          sortOrder: index,
        });
      });
    }
  });

  run();
}

seed();

export function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    plan: row.plan,
    goal: row.goal || '',
    avatar: row.avatar || 'NX',
    createdAt: row.created_at,
    isPremium: row.plan === 'premium',
  };
}
