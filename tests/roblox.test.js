// Vérifications du NOX ROBLOX LAB.
//
// 1. Le moteur de validation doit accepter un projet qui remplit réellement les
//    objectifs des 25 défis (fichier .rbxlx analysé, exercice Lua, preuves).
// 2. Il doit refuser les contournements : terrain vierge non modifié, modèle
//    importé, preuves manquantes, code Lua laissé au modèle.
// 3. Le parcours HTTP doit débloquer les défis un par un et conserver
//    l'anti-copie entre deux soumissions.

import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { allChallenges, proofRules, robloxTracks, totalChallengeCount } from '../server/roblox/content.js';
import { buildStarterPlace } from '../server/roblox/rbxlx.js';
import { evaluateSubmission } from '../server/roblox/validator.js';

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

/* ------------------------------------------------- fixtures de construction */

const esc = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const cframe = (x, y, z) =>
  `<CoordinateFrame name="CFrame"><X>${x}</X><Y>${y}</Y><Z>${z}</Z>` +
  '<R00>1</R00><R01>0</R01><R02>0</R02><R10>0</R10><R11>1</R11><R12>0</R12>' +
  '<R20>0</R20><R21>0</R21><R22>1</R22></CoordinateFrame>';

// Extraits Luau proposés au générateur : ils servent à couvrir les motifs
// demandés par les exercices (aucun ne contient d'appel d'import interdit).
const LUA_SNIPPETS = [
  'local Players = game:GetService("Players")',
  'Players.PlayerAdded:Connect(function(player) end)',
  'print("bienvenue dans le jeu")',
  'local player = game.Players.LocalPlayer',
  'local part = Instance.new("Part")',
  'part.Parent = workspace',
  'part.Touched:Connect(function(hit) end)',
  'local humanoid = character:FindFirstChildOfClass("Humanoid")',
  'humanoid.WalkSpeed = 24',
  'local leaderstats = Instance.new("Folder")',
  'local coins = Instance.new("IntValue")',
  'coins.Name = "Coins"',
  'coins.Value = coins.Value + 1',
  'local gui = Instance.new("ScreenGui")',
  'local label = Instance.new("TextLabel")',
  'local button = Instance.new("TextButton")',
  'button.MouseButton1Click:Connect(function() end)',
  'local remote = Instance.new("RemoteEvent")',
  'remote.OnServerEvent:Connect(function(player, valeur) end)',
  'local store = DataStoreService:GetDataStore("Sauvegarde")',
  'store:SetAsync("joueur", 1)',
  'store:GetAsync("joueur")',
  'task.wait(1)',
  'for index, valeur in ipairs(liste) do end',
  'while true do task.wait(0.5) end',
  'if coins.Value >= 10 then end',
  'local spawnZone = Instance.new("SpawnLocation")',
  'local prompt = Instance.new("ProximityPrompt")',
  'local click = Instance.new("ClickDetector")',
  'local sound = Instance.new("Sound")',
  'local light = Instance.new("PointLight")',
  'local tween = TweenService:Create(part, info, but)',
  'local random = Random.new()',
  'math.random(1, 10)',
  'local debris = game:GetService("Debris")',
  'character:MoveTo(Vector3.new(0, 10, 0))',
  'workspace.Gravity = 196',
  'local module = require(script.Parent.Module)',
  'script.Parent:Destroy()',
  'local fonction = function(nombre) return nombre * 2 end',
  'local total = 0',
  'player.CharacterAdded:Connect(function(character) end)',
  'local team = Instance.new("Team")',
  'local badge = Instance.new("BadgeService")',
  'game:GetService("MarketplaceService")',
  'local floor = Instance.new("Part")',
  'floor.Anchored = true',
  'local isDead = false',
  'if isDead then return end',
  'local score = 0',
  'score = score + 5',
  'local sauvegarde = {}',
  'sauvegarde.niveau = 1',
  'player:Kick("partie terminée")',
  'local root = character:FindFirstChild("HumanoidRootPart")',
  'humanoid:TakeDamage(25)',
  'humanoid.Health = humanoid.Health - 10',
  'local info = TweenInfo.new(1, Enum.EasingStyle.Quad)',
  'local copie = modele:Clone()',
  'local ok, erreur = pcall(function() end)',
  'local strength = Instance.new("NumberValue")',
  'strength.Name = "Strength"',
  'local rebirths = Instance.new("IntValue")',
  'rebirths.Name = "Rebirths"',
  'character:PivotTo(CFrame.new(0, 5, 0))',
  'part.CFrame = CFrame.new(0, 12, 0)',
  'local Lighting = game:GetService("Lighting")',
  'Lighting.ClockTime = 14',
  'remote:FireServer(valeur)',
  'remote:FireAllClients(valeur)',
  'remote:FireClient(player, valeur)',
  'local shop = Instance.new("ScreenGui")',
  'shop.Name = "Shop"',
  'local play = Instance.new("TextButton")',
  'play.Name = "Play"',
  'Players.PlayerRemoving:Connect(function(player) end)',
  'local cash = Instance.new("NumberValue")',
  'cash.Name = "Cash"',
  'cash.Value = 0',
  'inventory.wood = 0',
  'inventory.stone = 0',
  'panneau.Visible = not panneau.Visible',
  'cash:GetPropertyChangedSignal("Value"):Connect(function() end)',
];

/**
 * Noms acceptés par un objectif namePattern : on essaie le nom d'exemple, ses
 * variantes numérotées, puis les littéraux du motif (ex. ^(Play|Shop)$).
 */
function namesForObjective(objective) {
  const regex = new RegExp(objective.pattern, 'i');
  const sample = objective.sampleName || '';
  const candidates = [];
  if (sample) candidates.push(sample);
  for (let index = 1; index <= 40; index += 1) {
    candidates.push(`${sample.replace(/\d+$/, '')}${index}`);
  }
  const literals = objective.pattern
    .replace(/^\^|\$$/g, '')
    .replace(/[()]/g, '')
    .split('|');
  for (const literal of literals) {
    const cleaned = literal.replace(/\\/g, '').trim();
    if (cleaned) candidates.push(cleaned);
  }

  const names = [];
  for (const candidate of candidates) {
    if (names.length >= objective.min) break;
    if (!candidate || names.includes(candidate)) continue;
    if (regex.test(candidate)) names.push(candidate);
  }
  if (names.length < objective.min) {
    throw new Error(`Impossible de nommer ${objective.min} objet(s) selon ${objective.pattern}`);
  }
  return names;
}

function firstMatchingSnippet(pattern) {
  let regex;
  try {
    regex = new RegExp(pattern, 'i');
  } catch {
    return null;
  }
  return LUA_SNIPPETS.find((snippet) => regex.test(snippet)) || null;
}

/**
 * Construit un fichier .rbxlx qui satisfait réellement les objectifs du défi,
 * comme le ferait un élève qui construit sa map dans Studio.
 */
function buildPlaceXml(challenge) {
  const items = [];
  let referent = 0;
  const add = (className, name, extraProps = '') => {
    referent += 1;
    items.push(
      `<Item class="${className}" referent="RBX${referent}"><Properties>` +
        `<string name="Name">${esc(name)}</string>${extraProps}</Properties></Item>`,
    );
  };

  let partTarget = 4;
  let heightTarget = 1;
  let scriptTarget = 1;
  const scriptPatterns = [];

  for (const objective of challenge.objectives) {
    if (objective.type === 'partCount') partTarget = Math.max(partTarget, objective.min);
    if (objective.type === 'heightVariety') heightTarget = Math.max(heightTarget, objective.min);
    if (objective.type === 'scriptCount') scriptTarget = Math.max(scriptTarget, objective.min);
    if (objective.type === 'scriptPattern') scriptPatterns.push(objective);
  }

  const partTotal = Math.max(partTarget, heightTarget);
  for (let index = 0; index < partTotal; index += 1) {
    // Hauteurs toutes différentes (round(y/2) distinct) pour couvrir heightVariety.
    add('Part', `Piece${index + 1}`, cframe(index * 4, index * 2, 0));
  }

  for (const objective of challenge.objectives) {
    if (objective.type === 'namePattern') {
      const names = namesForObjective(objective);
      names.forEach((name, index) => add('Part', name, cframe(index * 3, index * 2, 6)));
    }
    if (objective.type === 'classCount' || objective.type === 'uiElements') {
      for (let index = 1; index <= objective.min; index += 1) {
        add(objective.className, `${objective.className}${index}`);
      }
    }
    if (objective.type === 'modelCount') {
      for (let index = 1; index <= objective.min; index += 1) {
        add('Model', `Modele${index}`);
      }
    }
    if (objective.type === 'terrain') {
      add('Terrain', 'Terrain', `<string name="SmoothGrid">${'voxel'.repeat(1600)}</string>`);
    }
  }

  const scriptLines = ['-- Construit par l’élève'];
  for (const objective of scriptPatterns) {
    const snippet = firstMatchingSnippet(objective.pattern);
    if (!snippet) {
      throw new Error(`Aucun extrait de script ne correspond à ${objective.label} (${objective.pattern})`);
    }
    scriptLines.push(snippet);
  }
  scriptLines.push('print("projet personnel")');

  for (let index = 0; index < scriptTarget; index += 1) {
    add(
      'Script',
      `Script${index + 1}`,
      `<ProtectedString name="Source">${esc(scriptLines.join('\n'))}</ProtectedString>`,
    );
  }

  return (
    '<?xml version="1.0" encoding="utf-8"?>\n<roblox version="4">\n' +
    `<Item class="Workspace" referent="RBXW"><Properties><string name="Name">Workspace</string></Properties>` +
    items.join('') +
    '</Item>\n</roblox>\n'
  );
}

function usefulLines(source) {
  return String(source)
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('--')).length;
}

function buildLua(challenge) {
  const exercise = challenge.luaExercise;
  if (!exercise) return '';
  const lines = [exercise.starterCode.trim(), '-- version personnelle de l’élève'];
  for (const pattern of exercise.patterns || []) {
    const snippet = firstMatchingSnippet(pattern.pattern);
    if (!snippet) {
      throw new Error(`Aucun extrait Lua ne correspond à « ${pattern.label} » (${pattern.pattern})`);
    }
    lines.push(snippet);
  }
  let guard = 0;
  while (usefulLines(lines.join('\n')) < exercise.minLines && guard < 50) {
    guard += 1;
    lines.push(`local valeur${guard} = ${guard} * 3`);
  }
  return lines.join('\n');
}

function buildExplanation(challenge) {
  const keywords = challenge.proof?.keywords || [];
  const minimum = challenge.proof?.minExplanation ?? 200;
  const sentences = [
    'J’ai construit ce projet moi-même dans Roblox Studio à partir du terrain vierge fourni.',
    'J’ai commencé par poser la baseplate puis j’ai ajouté chaque pièce à la main, en vérifiant la hauteur de chaque plateforme.',
    'J’ai nommé mes objets un par un pour pouvoir les retrouver dans l’Explorateur et j’ai ajouté un point d’apparition (spawn) pour le joueur.',
    'J’ai écrit mon script en commentant chaque étape, puis je l’ai testé en mode Play pour corriger les erreurs.',
    'J’ai exporté la place en .rbxlx depuis File → Save to File As pour envoyer mon travail.',
  ];
  let text = sentences.join(' ');
  while (text.length < minimum + 20) {
    text += ' J’ai également ajusté les couleurs et vérifié le rendu en jeu.';
  }
  return `${text} ${keywords.slice(0, 3).join(', ')}.`;
}

/** Capture PNG factice mais distincte et de taille suffisante pour le contrôle de preuve. */
function fakeScreenshot(seed) {
  const buffer = Buffer.alloc(9000);
  buffer.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  let state = crypto.createHash('sha256').update(String(seed)).digest();
  for (let index = 8; index < buffer.length; index += 1) {
    if ((index - 8) % 32 === 0) state = crypto.createHash('sha256').update(state).digest();
    buffer[index] = state[(index - 8) % 32];
  }
  return `data:image/png;base64,${buffer.toString('base64')}`;
}

function validSubmission(challenge) {
  return {
    challenge,
    placeXml: buildPlaceXml(challenge),
    luaCode: buildLua(challenge),
    screenshots: Array.from(
      { length: Math.min(Math.max(challenge.proof?.minScreenshots ?? 2, 2), proofRules.maxScreenshots) },
      (_, index) => ({
        name: `studio-${index + 1}.png`,
        data: fakeScreenshot(`${challenge.slug}-${index}`),
      }),
    ),
    explanation: buildExplanation(challenge),
    evidence: {
      starterXml: buildStarterPlace(challenge.starter),
      otherFingerprints: [],
      otherScriptHashes: [],
      otherLuaHashes: [],
    },
  };
}

/* ------------------------------------------------------- 1. moteur de validation */

function testValidator() {
  console.log('\nMoteur de validation — 25 défis\n');
  check('5 parcours et 25 défis annoncés', robloxTracks.length === 5 && totalChallengeCount === 25);

  let accepted = 0;
  for (const challenge of allChallenges) {
    let result;
    try {
      result = evaluateSubmission(validSubmission(challenge));
    } catch (error) {
      check(`${challenge.trackSlug}/${challenge.slug} : projet conforme accepté`, false, error.message);
      continue;
    }
    const failedChecks = (result.checks || []).filter((item) => !item.passed).map((item) => item.label);
    check(
      `${challenge.trackSlug}/${challenge.slug} : projet conforme accepté`,
      result.passed === true,
      result.passed ? '' : `score ${result.score}/${result.maxScore} · bloquants: ${result.blockers.join(' | ')} · contrôles: ${failedChecks.join(' | ')}`,
    );
    if (result.passed) accepted += 1;
  }
  check('les 25 défis sont validables', accepted === totalChallengeCount, `${accepted}/${totalChallengeCount}`);

  /* Anti-copie : terrain vierge renvoyé tel quel */
  const first = allChallenges[0];
  const starterResult = evaluateSubmission({
    challenge: first,
    placeXml: buildStarterPlace(first.starter),
    luaCode: buildLua(first),
    screenshots: [
      { name: 'a.png', data: fakeScreenshot('starter-a') },
      { name: 'b.png', data: fakeScreenshot('starter-b') },
    ],
    explanation: buildExplanation(first),
    evidence: { starterXml: buildStarterPlace(first.starter) },
  });
  check(
    'terrain vierge non modifié refusé',
    starterResult.passed === false &&
      starterResult.blockers.some((blocker) => /terrain vierge|aucune construction/i.test(blocker)),
    starterResult.blockers.join(' | '),
  );

  /* Anti-copie : modèle importé du catalogue */
  const importXml = buildPlaceXml(first).replace(
    '<Item class="Workspace"',
    `<Item class="Script" referent="RBXIMP"><Properties><string name="Name">Import</string>` +
      `<ProtectedString name="Source">${esc('local modele = InsertService:LoadAsset(1234)')}</ProtectedString>` +
      '</Properties></Item><Item class="Workspace"',
  );
  const importResult = evaluateSubmission({
    ...validSubmission(first),
    placeXml: importXml,
  });
  check(
    'projet importé du catalogue refusé',
    importResult.passed === false &&
      importResult.blockers.some((blocker) => /Import de contenu existant/i.test(blocker)),
    importResult.blockers.join(' | '),
  );

  /* Anti-copie : code Lua laissé au modèle */
  const luaStarterResult = evaluateSubmission({
    ...validSubmission(first),
    luaCode: first.luaExercise.starterCode,
  });
  check(
    'code Lua identique au modèle refusé',
    luaStarterResult.passed === false &&
      luaStarterResult.blockers.some((blocker) => /modèle de départ/i.test(blocker)),
    luaStarterResult.blockers.join(' | '),
  );

  /* Preuves manquantes */
  const noProof = evaluateSubmission({
    ...validSubmission(first),
    screenshots: [],
    explanation: 'trop court',
  });
  check(
    'preuves manquantes refusées',
    noProof.passed === false &&
      noProof.checks.some((item) => item.id === 'proof-screenshots' && !item.passed) &&
      noProof.checks.some((item) => item.id === 'proof-explanation' && !item.passed),
  );

  /* Projet insuffisant : place vide de construction */
  const emptyResult = evaluateSubmission({
    ...validSubmission(first),
    placeXml: '<?xml version="1.0" encoding="utf-8"?><roblox version="4"><Item class="Workspace" referent="RBXW"><Properties><string name="Name">Workspace</string></Properties></Item></roblox>',
  });
  check('projet sans construction refusé', emptyResult.passed === false);

  /* Fichier qui n'est pas une place Roblox */
  const notAPlace = evaluateSubmission({ ...validSubmission(first), placeXml: 'bonjour' });
  check(
    'fichier non Roblox refusé avec message clair',
    notAPlace.passed === false && notAPlace.blockers.length > 0,
    notAPlace.blockers.join(' | '),
  );

  /* Le plafond de captures est respecté (3 par soumission) */
  check('plafond de captures cohérent', proofRules.maxScreenshots >= 2);
}

/* --------------------------------------------------------- 2. parcours HTTP */

const PORT = 3412;
const BASE = `http://127.0.0.1:${PORT}`;

async function testHttpFlow() {
  console.log('\nParcours HTTP — déblocage et anti-copie\n');
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nox-roblox-'));
  const server = spawn(process.execPath, ['server/index.js'], {
    env: { ...process.env, PORT: String(PORT), DATA_DIR: dataDir, NODE_ENV: 'production' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  server.stdout.on('data', (chunk) => {
    log += chunk.toString();
  });
  server.stderr.on('data', (chunk) => {
    log += chunk.toString();
  });

  const jar = new Map();
  const cookieHeader = () => [...jar.entries()].map(([key, value]) => `${key}=${value}`).join('; ');
  const storeCookies = (response) => {
    for (const line of response.headers.getSetCookie?.() || []) {
      const [pair] = line.split(';');
      const index = pair.indexOf('=');
      const name = pair.slice(0, index).trim();
      const value = pair.slice(index + 1).trim();
      if (value === '') jar.delete(name);
      else jar.set(name, value);
    }
  };
  const call = async (route, { method = 'GET', body } = {}) => {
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
  };

  try {
    let ready = false;
    for (let attempt = 0; attempt < 60 && !ready; attempt += 1) {
      try {
        const response = await fetch(`${BASE}/api/health`);
        ready = response.ok;
      } catch {
        /* pas encore prêt */
      }
      if (!ready) await new Promise((resolve) => setTimeout(resolve, 250));
    }
    check('serveur de test disponible', ready, log.slice(-500));
    if (!ready) return;

    const overview = await call('/api/roblox/overview');
    check(
      'vue d’ensemble du laboratoire',
      overview.status === 200 &&
        overview.json?.tracks?.length === 5 &&
        overview.json?.progress?.totalChallenges === 25 &&
        overview.json?.starters?.length >= 3,
      `${overview.json?.tracks?.length} parcours / ${overview.json?.progress?.totalChallenges} défis`,
    );

    const anonymousStarter = await fetch(`${BASE}/api/roblox/starter/terrain-vierge`, { redirect: 'manual' });
    check('terrain vierge protégé par authentification', anonymousStarter.status === 401);

    const email = `roblox-${Date.now()}@nox.test`;
    const register = await call('/api/auth/register', {
      method: 'POST',
      body: { name: 'Élève Roblox', email, password: 'NoxAcademy2026' },
    });
    check('compte élève créé', register.status === 201, `statut ${register.status}`);

    const starterDownload = await call('/api/roblox/starter/terrain-vierge');
    check(
      'terrain vierge téléchargeable (.rbxlx)',
      starterDownload.status === 200 && starterDownload.text.includes('<roblox'),
    );

    const track = robloxTracks[0];
    const trackView = await call(`/api/roblox/tracks/${track.slug}`);
    check(
      'parcours lisible avec défis',
      trackView.status === 200 && trackView.json?.track?.challenges?.length === track.challenges.length,
    );
    check(
      'premier défi ouvert, suivants verrouillés',
      trackView.json?.track?.challenges?.[0]?.unlocked === true &&
        trackView.json?.track?.challenges?.[1]?.unlocked === false,
    );

    const firstChallenge = track.challenges[0];
    const payload = (challenge) => {
      const submission = validSubmission(challenge);
      return {
        place: { name: `${challenge.slug}.rbxlx`, data: `data:application/xml;base64,${Buffer.from(submission.placeXml).toString('base64')}` },
        screenshots: submission.screenshots,
        luaCode: submission.luaCode,
        explanation: submission.explanation,
      };
    };

    const submit = await call(
      `/api/roblox/tracks/${track.slug}/challenges/${firstChallenge.slug}/submit`,
      { method: 'POST', body: payload(firstChallenge) },
    );
    check(
      'projet conforme validé par l’API',
      submit.status === 201 && submit.json?.passed === true,
      `statut ${submit.status} · ${(submit.json?.blockers || []).join(' | ')}`,
    );
    check(
      'XP et déblocage enregistrés',
      submit.json?.progress?.validated >= 1 && submit.json?.progress?.xp >= firstChallenge.xp,
      `validated=${submit.json?.progress?.validated} xp=${submit.json?.progress?.xp}`,
    );

    const afterSubmit = await call(`/api/roblox/tracks/${track.slug}`);
    check(
      'défi suivant débloqué après validation',
      afterSubmit.json?.track?.challenges?.[1]?.unlocked === true,
    );

    const locked = await call(
      `/api/roblox/tracks/${track.slug}/challenges/${track.challenges[2].slug}/submit`,
      { method: 'POST', body: payload(track.challenges[2]) },
    );
    check('défi non débloqué refusé côté API', locked.status === 403, `statut ${locked.status}`);

    const duplicate = await call(
      `/api/roblox/tracks/${track.slug}/challenges/${track.challenges[1].slug}/submit`,
      { method: 'POST', body: payload(firstChallenge) },
    );
    check(
      'projet déjà soumis refusé (anti-copie)',
      duplicate.status === 422 &&
        (duplicate.json?.blockers || []).some((blocker) => /déjà été soumis/i.test(blocker)),
      `statut ${duplicate.status} · ${(duplicate.json?.blockers || []).join(' | ')}`,
    );

    const submissions = await call('/api/roblox/submissions');
    check(
      'historique des soumissions conservé',
      submissions.status === 200 && submissions.json?.submissions?.length >= 2,
      `${submissions.json?.submissions?.length} soumissions`,
    );

    const overviewAfter = await call('/api/roblox/overview');
    const badges = overviewAfter.json?.progress?.badges || [];
    check(
      'badges calculés après validation',
      badges.some((badge) => badge.earned) && overviewAfter.json?.progress?.level?.level >= 1,
    );
  } finally {
    server.kill('SIGTERM');
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
}

let ok = false;
try {
  testValidator();
  await testHttpFlow();
  ok = failures.length === 0;
} catch (error) {
  failures.push(`exception : ${error.message}`);
  console.error('Échec du parcours Roblox :', error.message);
}

console.log(`\n${passed} vérifications réussies, ${failures.length} échec(s).`);
if (failures.length > 0) {
  console.log('\nÉchecs :');
  for (const failure of failures) console.log(` - ${failure}`);
}
process.exit(ok && failures.length === 0 ? 0 : 1);
