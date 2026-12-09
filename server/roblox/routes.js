import express from 'express';
import { db } from '../db.js';
import { rateLimit, requireAuth } from '../auth.js';
import {
  allChallenges,
  badges,
  findChallenge,
  findTrack,
  levels,
  proofRules,
  robloxTracks,
  starterTemplates,
  totalChallengeCount,
} from './content.js';
import { buildStarterPlace, starterFileNames } from './rbxlx.js';
import { badgesFor, evaluateSubmission, levelForXp } from './validator.js';

/**
 * API du NOX ROBLOX LAB.
 * Chaque validation exige : fichier .rbxlx construit par l'élève, code Lua,
 * captures d'écran et explication. Le déblocage est séquentiel.
 */

export const robloxRouter = express.Router();
/** Analyseur dédié : un fichier de place dépasse la limite JSON globale. */
export const robloxBodyParser = express.json({ limit: '16mb' });

const MAX_PLACE_BYTES = 8 * 1024 * 1024;
const MAX_SCREENSHOTS = 6;

const challengeKeyOf = (trackSlug, challengeSlug) => `${trackSlug}/${challengeSlug}`;

function validatedRows(userId) {
  if (!userId) return new Map();
  const rows = db.prepare('SELECT * FROM roblox_progress WHERE user_id = ?').all(userId);
  return new Map(rows.map((row) => [row.challenge_key, row]));
}

function submissionRows(userId) {
  if (!userId) return [];
  return db
    .prepare('SELECT * FROM roblox_submissions WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 40')
    .all(userId);
}

function trackProgress(track, validated) {
  const done = track.challenges.filter((challenge) =>
    validated.has(challengeKeyOf(track.slug, challenge.slug)),
  );
  return {
    validatedCount: done.length,
    challengeCount: track.challenges.length,
    percent: Math.round((done.length / track.challenges.length) * 100),
    completed: done.length === track.challenges.length,
  };
}

/** Un défi est ouvert si le précédent est validé (le premier l'est toujours). */
function isUnlocked(track, index, validated) {
  if (index <= 0) return true;
  const previous = track.challenges[index - 1];
  return validated.has(challengeKeyOf(track.slug, previous.slug));
}

function progressPayload(userId) {
  const validated = validatedRows(userId);
  const xp = [...validated.values()].reduce((sum, row) => sum + (row.xp || 0), 0);
  const level = levelForXp(xp, levels);
  const nextLevel = levels.find((item) => item.minXp > xp) || null;

  const completedTracks = robloxTracks
    .filter((track) => trackProgress(track, validated).completed)
    .map((track) => track.slug);

  const luaValidated = allChallenges.filter((challenge) => {
    if (!challenge.luaExercise) return false;
    return validated.has(challengeKeyOf(challenge.trackSlug, challenge.slug));
  }).length;

  const earned = badgesFor(
    { validatedCount: validated.size, luaCount: luaValidated, completedTracks },
    badges,
  );
  const earnedIds = new Set(earned.map((badge) => badge.id));

  return {
    xp,
    validated: validated.size,
    totalChallenges: totalChallengeCount,
    luaValidated,
    level,
    nextLevel,
    completedTracks,
    badges: badges.map((badge) => ({
      ...badge,
      earned: earnedIds.has(badge.id),
      current:
        badge.requirement.type === 'validated'
          ? validated.size
          : badge.requirement.type === 'lua'
            ? luaValidated
            : completedTracks.includes(badge.requirement.track)
              ? 1
              : 0,
      target:
        badge.requirement.type === 'track'
          ? 1
          : badge.requirement.count,
    })),
  };
}

function trackSummary(track, validated) {
  const progress = trackProgress(track, validated);
  const next = track.challenges.find(
    (challenge) => !validated.has(challengeKeyOf(track.slug, challenge.slug)),
  );
  return {
    slug: track.slug,
    title: track.title,
    tagline: track.tagline,
    description: track.description,
    project: track.project,
    level: track.level,
    accent: track.accent,
    icon: track.icon,
    starter: track.starter,
    starterName: starterTemplates[track.starter]?.name || 'Terrain vierge',
    ...progress,
    nextChallenge: next ? { slug: next.slug, title: next.title } : null,
  };
}

/* ------------------------------------------------------------------ lecture */

robloxRouter.get('/overview', (req, res) => {
  const validated = validatedRows(req.user?.id);
  res.json({
    tracks: robloxTracks.map((track) => trackSummary(track, validated)),
    progress: progressPayload(req.user?.id),
    starters: Object.entries(starterTemplates).map(([key, template]) => ({
      key,
      name: template.name,
      description: template.description,
      fileName: starterFileNames[key] || `${key}.rbxlx`,
    })),
    proofRules: {
      minScreenshots: proofRules.minScreenshots,
      minExplanation: proofRules.minExplanation,
    },
    levels,
    authenticated: Boolean(req.user),
  });
});

robloxRouter.get('/tracks/:trackSlug', (req, res) => {
  const track = findTrack(req.params.trackSlug);
  if (!track) return res.status(404).json({ error: 'parcours_inconnu' });

  const validated = validatedRows(req.user?.id);
  const challenges = track.challenges.map((challenge, index) => {
    const key = challengeKeyOf(track.slug, challenge.slug);
    const row = validated.get(key);
    return {
      slug: challenge.slug,
      title: challenge.title,
      summary: challenge.summary,
      minutes: challenge.minutes,
      xp: challenge.xp,
      order: index + 1,
      objectiveCount: challenge.objectives.length,
      validated: Boolean(row),
      validatedAt: row?.validated_at || null,
      unlocked: isUnlocked(track, index, validated),
    };
  });

  res.json({
    track: {
      ...trackSummary(track, validated),
      challenges,
      starter: starterTemplates[track.starter] || null,
      starterDownload: `/api/roblox/starter/${track.starter}`,
    },
    progress: progressPayload(req.user?.id),
  });
});

robloxRouter.get('/tracks/:trackSlug/challenges/:challengeSlug', (req, res) => {
  const track = findTrack(req.params.trackSlug);
  if (!track) return res.status(404).json({ error: 'parcours_inconnu' });
  const challenge = findChallenge(track.slug, req.params.challengeSlug);
  if (!challenge) return res.status(404).json({ error: 'defi_inconnu' });

  const index = track.challenges.findIndex((item) => item.slug === challenge.slug);
  const validated = validatedRows(req.user?.id);
  const unlocked = isUnlocked(track, index, validated);
  const validatedRow = validated.get(challengeKeyOf(track.slug, challenge.slug));

  const previousSubmission = req.user
    ? db
        .prepare(
          'SELECT * FROM roblox_submissions WHERE user_id = ? AND track_slug = ? AND challenge_slug = ? ORDER BY created_at DESC, id DESC LIMIT 1',
        )
        .get(req.user.id, track.slug, challenge.slug)
    : null;

  res.json({
    track: {
      slug: track.slug,
      title: track.title,
      project: track.project,
      accent: track.accent,
      starter: track.starter,
      starterName: starterTemplates[track.starter]?.name || 'Terrain vierge',
      starterDownload: `/api/roblox/starter/${track.starter}`,
    },
    challenge: {
      ...challenge,
      order: index + 1,
      total: track.challenges.length,
      nextChallengeSlug: track.challenges[index + 1]?.slug || null,
    },
    unlocked,
    validated: Boolean(validatedRow),
    validatedAt: validatedRow?.validated_at || null,
    previousSubmission: previousSubmission
      ? {
          status: previousSubmission.status,
          score: previousSubmission.score,
          maxScore: previousSubmission.max_score,
          createdAt: previousSubmission.created_at,
          checks: JSON.parse(previousSubmission.checks || '[]'),
          blockers: JSON.parse(previousSubmission.blockers || '[]'),
        }
      : null,
    progress: progressPayload(req.user?.id),
  });
});

/* ------------------------------------------------------- terrain de départ */

robloxRouter.get('/starter/:templateKey', requireAuth, (req, res) => {
  const key = req.params.templateKey;
  if (!starterTemplates[key]) return res.status(404).json({ error: 'modele_inconnu' });

  const xml = buildStarterPlace(key);
  res.set('Content-Type', 'application/xml; charset=utf-8');
  res.set('Content-Disposition', `attachment; filename="${starterFileNames[key] || `${key}.rbxlx`}"`);
  res.send(xml);
});

/* ------------------------------------------------------------- soumissions */

robloxRouter.get('/submissions', requireAuth, (req, res) => {
  const rows = submissionRows(req.user.id);
  res.json({
    submissions: rows.map((row) => ({
      id: row.id,
      trackSlug: row.track_slug,
      challengeSlug: row.challenge_slug,
      status: row.status,
      score: row.score,
      maxScore: row.max_score,
      xp: row.xp,
      placeName: row.place_name,
      screenshots: row.screenshots,
      createdAt: row.created_at,
      blockers: JSON.parse(row.blockers || '[]'),
    })),
    progress: progressPayload(req.user.id),
  });
});

robloxRouter.post(
  '/tracks/:trackSlug/challenges/:challengeSlug/submit',
  rateLimit({ max: 25, windowMs: 10 * 60 * 1000 }),
  requireAuth,
  (req, res) => {
    const track = findTrack(req.params.trackSlug);
    if (!track) return res.status(404).json({ error: 'parcours_inconnu' });
    const challenge = findChallenge(track.slug, req.params.challengeSlug);
    if (!challenge) return res.status(404).json({ error: 'defi_inconnu' });

    const index = track.challenges.findIndex((item) => item.slug === challenge.slug);
    const validated = validatedRows(req.user.id);
    if (!isUnlocked(track, index, validated)) {
      return res.status(403).json({
        error: 'defi_verrouille',
        message: 'Validez le défi précédent pour débloquer celui-ci.',
      });
    }

    const place = req.body?.place;
    if (!place || typeof place.data !== 'string' || !place.data) {
      return res.status(400).json({ error: 'fichier_manquant', message: 'Joignez votre fichier .rbxlx exporté.' });
    }

    let buffer;
    try {
      buffer = Buffer.from(String(place.data).replace(/^data:[^;]+;base64,/, ''), 'base64');
    } catch {
      return res.status(400).json({ error: 'fichier_illisible' });
    }
    if (!buffer.length) return res.status(400).json({ error: 'fichier_vide' });
    if (buffer.length > MAX_PLACE_BYTES) {
      return res.status(413).json({ error: 'fichier_trop_gros', message: 'Le fichier doit faire moins de 8 Mo.' });
    }
    if (buffer[0] === 0x50 && buffer[1] === 0x4b) {
      return res.status(400).json({
        error: 'format_binaire',
        message: 'Les fichiers .rbxl (binaire) ne sont pas analysables. Utilisez File → Save to File As → .rbxlx.',
      });
    }

    const placeXml = buffer.toString('utf8');
    if (!placeXml.trim().startsWith('<')) {
      return res.status(400).json({ error: 'format_invalide', message: 'Exportez votre place au format .rbxlx (XML).' });
    }

    const screenshots = Array.isArray(req.body?.screenshots)
      ? req.body.screenshots.slice(0, MAX_SCREENSHOTS).map((shot) => ({
          name: String(shot?.name || '').slice(0, 120),
          data: String(shot?.data || ''),
        }))
      : [];

    const explanation = String(req.body?.explanation || '').slice(0, 6000);
    const luaCode = String(req.body?.luaCode || '').slice(0, 40000);

    /* Preuves anti-copie : empreintes et scripts déjà validés sur la plateforme. */
    const validatedSubmissions = db
      .prepare("SELECT user_id, fingerprint, script_hashes, lua_hash FROM roblox_submissions WHERE status = 'validated'")
      .all();

    const otherFingerprints = validatedSubmissions.map((row) => row.fingerprint).filter(Boolean);
    const otherScriptHashes = [];
    const otherLuaHashes = [];
    for (const row of validatedSubmissions) {
      if (row.user_id === req.user.id) continue;
      try {
        for (const hash of JSON.parse(row.script_hashes || '[]')) otherScriptHashes.push(hash);
      } catch {
        /* ignore */
      }
      if (row.lua_hash) otherLuaHashes.push(row.lua_hash);
    }

    const result = evaluateSubmission({
      challenge,
      placeXml,
      luaCode,
      screenshots,
      explanation,
      evidence: {
        otherFingerprints,
        otherScriptHashes,
        otherLuaHashes,
        starterXml: buildStarterPlace(track.starter),
      },
    });

    const info = db
      .prepare(
        `INSERT INTO roblox_submissions
          (user_id, track_slug, challenge_slug, status, score, max_score, xp, fingerprint,
           script_hashes, lua_hash, stats, checks, blockers, explanation, place_name, place_bytes, screenshots)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        req.user.id,
        track.slug,
        challenge.slug,
        result.passed ? 'validated' : 'rejected',
        result.score,
        result.maxScore,
        result.passed ? challenge.xp : 0,
        result.fingerprint,
        JSON.stringify(result.scriptHashes || []),
        result.luaHash,
        JSON.stringify(result.stats || {}),
        JSON.stringify(result.checks || []),
        JSON.stringify(result.blockers || []),
        explanation.slice(0, 2000),
        String(place.name || 'projet.rbxlx').replace(/[\\/]/g, '_').slice(0, 120),
        buffer.length,
        result.screenshots?.length || 0,
      );

    if (result.passed) {
      db.prepare(
        `INSERT INTO roblox_progress (user_id, challenge_key, track_slug, challenge_slug, xp)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(user_id, challenge_key) DO UPDATE SET validated_at = datetime('now'), xp = excluded.xp`,
      ).run(req.user.id, challengeKeyOf(track.slug, challenge.slug), track.slug, challenge.slug, challenge.xp);
    }

    const nextChallenge = track.challenges[index + 1] || null;
    const trackDone = track.challenges.every((item) =>
      item.slug === challenge.slug
        ? result.passed
        : validated.has(challengeKeyOf(track.slug, item.slug)),
    );

    res.status(result.passed ? 201 : 422).json({
      submissionId: info.lastInsertRowid,
      passed: result.passed,
      score: result.score,
      maxScore: result.maxScore,
      checks: result.checks,
      blockers: result.blockers,
      antiCopy: result.antiCopy,
      stats: result.stats,
      xpAwarded: result.passed ? challenge.xp : 0,
      nextChallenge: result.passed && nextChallenge
        ? { slug: nextChallenge.slug, title: nextChallenge.title }
        : null,
      trackCompleted: result.passed && trackDone,
      progress: progressPayload(req.user.id),
    });
  },
);

export default robloxRouter;
