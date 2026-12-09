import crypto from 'node:crypto';
import { analyzePlace, fingerprintOf } from './rbxlx.js';
import { proofRules } from './content.js';

/**
 * Moteur de validation du NOX ROBLOX LAB.
 *
 * Trois familles de contrôles, toutes obligatoires :
 *  1. Objectifs du défi — mesurés dans le fichier .rbxlx réellement envoyé.
 *  2. Preuves de réalisation — captures d'écran authentiques + explication personnelle.
 *  3. Anti-copie — imports de modèles refusés, empreintes dupliquées refusées,
 *     scripts recopiés détectés, code Lua identique au modèle refusé.
 */

const MIN_SCREENSHOT_BYTES = 8000;

export function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function hashOf(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

/** Normalise un source Lua pour comparer deux scripts (espaces et commentaires ignorés). */
export function normalizeLua(source) {
  return String(source || '')
    .replace(/--\[\[[\s\S]*?\]\]/g, ' ')
    .replace(/--[^\n]*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectImage(buffer) {
  if (!buffer || buffer.length < MIN_SCREENSHOT_BYTES) return null;
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return 'png';
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpeg';
  if (buffer.length > 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return 'webp';
  }
  return null;
}

/* ------------------------------------------------------- objectifs du défi */

function evaluateObjective(objective, analysis) {
  const stats = analysis.stats;

  switch (objective.type) {
    case 'partCount': {
      const ok = stats.parts >= objective.min;
      return {
        ok,
        detail: ok
          ? `${stats.parts} pièces détectées (minimum ${objective.min}).`
          : `${stats.parts} pièce(s) détectée(s) sur ${objective.min} attendues. Construisez davantage de pièces vous-même.`,
      };
    }
    case 'namePattern': {
      const regex = new RegExp(objective.pattern, 'i');
      const matches = analysis.instances.filter((instance) => regex.test(instance.name));
      const ok = matches.length >= objective.min;
      const sample = objective.sampleName || 'Nom1';
      return {
        ok,
        detail: ok
          ? `${matches.length} instance(s) nommée(s) correctement (${matches
              .slice(0, 4)
              .map((m) => m.name)
              .join(', ')}).`
          : `${matches.length} instance(s) sur ${objective.min} attendues. Nommez-les vous-même (ex. ${sample}, puis ${sample.replace(/\d+$/, (n) => String(Number(n) + 1))}…).`,
      };
    }
    case 'classCount': {
      const count = stats.classCounts[objective.className] || 0;
      const ok = count >= objective.min;
      return {
        ok,
        detail: ok
          ? `${count} ${objective.className} détecté(s).`
          : `${count} ${objective.className} sur ${objective.min} attendu(s).`,
      };
    }
    case 'modelCount': {
      const ok = stats.models >= objective.min;
      return {
        ok,
        detail: ok ? `${stats.models} Model(s) détecté(s).` : `${stats.models} Model(s) sur ${objective.min} attendu(s).`,
      };
    }
    case 'scriptCount': {
      const ok = stats.scripts >= objective.min;
      return {
        ok,
        detail: ok ? `${stats.scripts} script(s) détecté(s).` : `${stats.scripts} script(s) sur ${objective.min} attendu(s).`,
      };
    }
    case 'heightVariety': {
      const ok = stats.heights >= objective.min;
      return {
        ok,
        detail: ok
          ? `${stats.heights} niveaux de hauteur différents.`
          : `${stats.heights} hauteur(s) sur ${objective.min} attendues : variez la hauteur de vos plateformes.`,
      };
    }
    case 'uiElements': {
      const count = stats.classCounts[objective.className] || 0;
      const ok = count >= objective.min;
      return {
        ok,
        detail: ok
          ? `${count} ${objective.className} dans l’interface.`
          : `${count} ${objective.className} sur ${objective.min} attendu(s).`,
      };
    }
    case 'terrain': {
      const ok = stats.terrainScore >= objective.min;
      return {
        ok,
        detail: ok
          ? 'Terrain sculpté détecté (données voxel présentes).'
          : 'Aucun terrain sculpté détecté : utilisez l’éditeur Terrain de Studio pour créer du relief.',
      };
    }
    case 'scriptPattern': {
      const regex = new RegExp(objective.pattern, 'i');
      const ok = regex.test(analysis.sourceAll);
      return {
        ok,
        detail: ok
          ? `Code détecté : ${objective.label}.`
          : `Introuvable dans vos scripts : ${objective.label} (ex. ${objective.example || objective.pattern}).`,
      };
    }
    default:
      return { ok: false, detail: `Objectif inconnu : ${objective.type}.` };
  }
}

/* --------------------------------------------------------------- anti-copie */

function scanForbidden(source) {
  const hits = [];
  for (const rule of proofRules.forbiddenPatterns) {
    if (new RegExp(rule.pattern, 'i').test(source)) hits.push(rule.label);
  }
  return hits;
}

/* ------------------------------------------------------------------- moteur */

export function evaluateSubmission({
  challenge,
  placeXml,
  luaCode = '',
  screenshots = [],
  explanation = '',
  evidence = {},
}) {
  const checks = [];
  const blockers = [];
  const antiCopyNotes = [];

  const push = (id, label, ok, detail, category = 'objectif') => {
    checks.push({ id, label, passed: Boolean(ok), detail, category });
    return Boolean(ok);
  };

  /* 1. Le fichier de place doit être exploitable */
  const analysis = analyzePlace(placeXml);
  if (!analysis.ok) {
    return {
      passed: false,
      score: 0,
      maxScore: 1,
      checks: [],
      blockers: analysis.errors,
      antiCopy: { passed: false, notes: analysis.errors },
      stats: null,
      fingerprint: null,
      scriptHashes: [],
      luaHash: null,
    };
  }

  const starterKey = challenge.starter;
  const starterXml = evidence.starterXml || null;
  const starterFingerprint = starterXml ? fingerprintOf(starterXml) : null;

  /* 2. Anti-copie : imports de modèles / maps téléchargées */
  const forbiddenPlace = scanForbidden(analysis.sourceAll);
  const forbiddenLua = scanForbidden(luaCode);
  const forbidden = [...new Set([...forbiddenPlace, ...forbiddenLua])];
  if (forbidden.length) {
    blockers.push(
      `Import de contenu existant détecté : ${forbidden.join(' ; ')}. Le NOX ROBLOX LAB exige une construction personnelle — supprimez ces appels et construisez votre map vous-même.`,
    );
    antiCopyNotes.push(...forbidden);
  }

  /* 3. Anti-copie : terrain de départ non modifié */
  if (starterFingerprint && analysis.fingerprint === starterFingerprint) {
    blockers.push(
      'Le fichier envoyé est identique au terrain vierge fourni : aucune construction n’a été réalisée.',
    );
    antiCopyNotes.push('Fichier identique au terrain de départ.');
  }

  /* 4. Anti-copie : projet déjà soumis / déjà validé */
  const otherFingerprints = Array.isArray(evidence.otherFingerprints) ? evidence.otherFingerprints : [];
  if (otherFingerprints.includes(analysis.fingerprint)) {
    blockers.push(
      'Ce projet exact a déjà été soumis (par vous ou par un autre élève). Chaque élève doit construire sa propre map : modifiez et reconstruisez votre projet.',
    );
    antiCopyNotes.push('Empreinte de place déjà rencontrée.');
  }

  /* 5. Anti-copie : scripts recopiés tels quels depuis un autre projet validé */
  const scriptHashes = analysis.scripts
    .map((script) => normalizeLua(script.source))
    .filter((source) => source.length > 400)
    .map((source) => hashOf(source));
  const otherScriptHashes = Array.isArray(evidence.otherScriptHashes) ? evidence.otherScriptHashes : [];
  const copiedScripts = scriptHashes.filter((hash) => otherScriptHashes.includes(hash));
  if (copiedScripts.length) {
    blockers.push(
      'Un de vos scripts est identique, caractère pour caractère, à un script déjà validé par un autre élève. Réécrivez-le vous-même.',
    );
    antiCopyNotes.push('Script identique à une soumission validée existante.');
  }

  /* 6. Anti-copie : code Lua identique au modèle fourni */
  const normalizedLua = normalizeLua(luaCode);
  const normalizedStarter = normalizeLua(challenge.luaExercise?.starterCode || '');
  if (normalizedStarter && normalizedLua && normalizedLua === normalizedStarter) {
    blockers.push('Le code Lua envoyé est encore le modèle de départ, sans vos lignes. Complétez l’exercice.');
    antiCopyNotes.push('Code Lua identique au modèle.');
  }
  const luaHash = normalizedLua ? hashOf(normalizedLua) : null;
  const otherLuaHashes = Array.isArray(evidence.otherLuaHashes) ? evidence.otherLuaHashes : [];
  if (luaHash && otherLuaHashes.includes(luaHash)) {
    blockers.push('Votre code Lua est identique à celui d’un autre élève déjà validé. Écrivez votre propre version.');
    antiCopyNotes.push('Code Lua identique à une soumission existante.');
  }

  /* 7. Objectifs du défi */
  const objectiveChecks = [];
  for (const objective of challenge.objectives) {
    const result = evaluateObjective(objective, analysis);
    objectiveChecks.push({ ...objective, ...result });
    push(objective.id, objective.label, result.ok, result.detail);
  }

  /* 8. Exercice de programmation Lua */
  const lua = challenge.luaExercise;
  if (lua) {
    const lines = luaCode
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('--')).length;
    push(
      'lua-lines',
      `Exercice Lua : au moins ${lua.minLines} lignes de code utiles`,
      lines >= lua.minLines,
      lines >= lua.minLines
        ? `${lines} lignes de code utiles.`
        : `${lines} ligne(s) utile(s) sur ${lua.minLines} attendues.`,
      'lua',
    );
    for (const [index, pattern] of (lua.patterns || []).entries()) {
      const regex = new RegExp(pattern.pattern, 'i');
      const ok = regex.test(luaCode);
      push(`lua-${index}`, `Exercice Lua : ${pattern.label}`, ok, ok ? 'Détecté dans votre code.' : 'Non détecté dans votre code.', 'lua');
    }
  }

  /* 9. Preuves de réalisation : captures */
  const shotHashes = [];
  const validShots = [];
  for (const shot of screenshots) {
    if (!shot || !shot.data) continue;
    let buffer;
    try {
      buffer = Buffer.from(String(shot.data).replace(/^data:[^;]+;base64,/, ''), 'base64');
    } catch {
      buffer = null;
    }
    const kind = detectImage(buffer);
    if (!kind) continue;
    if (buffer.length > proofRules.maxScreenshotBytes) continue;
    const hash = hashOf(buffer);
    if (shotHashes.includes(hash)) continue;
    shotHashes.push(hash);
    validShots.push({ name: shot.name || `capture-${validShots.length + 1}.${kind}`, kind, bytes: buffer.length, hash });
  }

  const requiredShots = challenge.proof?.minScreenshots ?? 2;
  push(
    'proof-screenshots',
    `${requiredShots} captures d’écran authentiques de votre projet`,
    validShots.length >= requiredShots,
    validShots.length >= requiredShots
      ? `${validShots.length} capture(s) valide(s) reçue(s).`
      : `${validShots.length} capture(s) valide(s) sur ${requiredShots} : joignez des captures PNG ou JPG distinctes de votre jeu dans Studio (explorateur et rendu visibles).`,
    'preuve',
  );

  /* 10. Preuves de réalisation : explication personnelle */
  const explanationText = String(explanation || '').trim();
  const normalizedExplanation = normalizeText(explanationText);
  const minExplanation = challenge.proof?.minExplanation ?? 200;
  const keywords = challenge.proof?.keywords || [];
  const matchedKeywords = keywords.filter((keyword) => normalizedExplanation.includes(normalizeText(keyword)));
  const explanationOk = explanationText.length >= minExplanation && matchedKeywords.length >= 2;

  push(
    'proof-explanation',
    `Explication personnelle de ${minExplanation} caractères minimum`,
    explanationText.length >= minExplanation,
    explanationText.length >= minExplanation
      ? `${explanationText.length} caractères rédigés.`
      : `${explanationText.length} caractère(s) sur ${minExplanation} : décrivez vos choix de construction et vos scripts.`,
    'preuve',
  );

  push(
    'proof-keywords',
    'Vocabulaire technique du défi employé dans l’explication',
    matchedKeywords.length >= 2,
    matchedKeywords.length >= 2
      ? `Termes retrouvés : ${matchedKeywords.slice(0, 4).join(', ')}.`
      : `Employez au moins 2 termes attendus (${keywords.slice(0, 5).join(', ')}).`,
    'preuve',
  );

  /* 11. Cohérence : le projet doit être une vraie place Roblox construite */
  push(
    'proof-real-place',
    'Projet Roblox exploitable et construit par l’élève',
    analysis.stats.parts > 0 && analysis.stats.uniqueNames > 2,
    analysis.stats.parts > 0 && analysis.stats.uniqueNames > 2
      ? `${analysis.stats.parts} pièces, ${analysis.stats.uniqueNames} noms d’instances distincts, ${analysis.stats.scripts} script(s).`
      : 'Le projet ne contient pas assez d’éléments construits : repartez du terrain vierge fourni.',
    'preuve',
  );

  const failed = checks.filter((check) => !check.passed);
  const passed = failed.length === 0 && blockers.length === 0;
  const score = checks.filter((check) => check.passed).length;

  return {
    passed,
    score,
    maxScore: checks.length,
    checks,
    objectiveChecks,
    blockers,
    antiCopy: { passed: blockers.length === 0, notes: antiCopyNotes },
    stats: analysis.stats,
    fingerprint: analysis.fingerprint,
    scriptHashes,
    luaHash,
    screenshots: validShots,
    explanationOk,
    xp: passed ? challenge.xp : 0,
  };
}

/** Niveau atteint pour un total d'XP (voir levels dans content.js). */
export function levelForXp(xp, levels) {
  let current = levels[0];
  for (const level of levels) {
    if (xp >= level.minXp) current = level;
  }
  return current;
}

export function badgesFor({ validatedCount, luaCount, completedTracks }, badges) {
  return badges.filter((badge) => {
    const rule = badge.requirement;
    if (rule.type === 'validated') return validatedCount >= rule.count;
    if (rule.type === 'lua') return luaCount >= rule.count;
    if (rule.type === 'track') return completedTracks.includes(rule.track);
    return false;
  });
}
