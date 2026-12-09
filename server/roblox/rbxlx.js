import crypto from 'node:crypto';
import { starterTemplates } from './content.js';

/**
 * Analyse de fichiers de place Roblox (.rbxlx, XML) sans dépendance externe.
 * On reconstruit l'arbre d'instances et les propriétés utiles (Name, Source,
 * CFrame, size) pour vérifier ce que l'élève a réellement construit.
 */

const MAX_XML_BYTES = 8 * 1024 * 1024;
const MAX_INSTANCES = 6000;

const PART_CLASSES = new Set([
  'Part',
  'WedgePart',
  'CornerWedgePart',
  'TrussPart',
  'MeshPart',
  'PartOperation',
  'UnionOperation',
  'NegateOperation',
  'SpawnLocation',
  'Seat',
  'VehicleSeat',
]);

const SCRIPT_CLASSES = new Set(['Script', 'LocalScript', 'ModuleScript']);

const ENTITIES = {
  '&lt;': '<',
  '&gt;': '>',
  '&amp;': '&',
  '&quot;': '"',
  '&apos;': "'",
  '&#39;': "'",
};

function decodeEntities(text) {
  if (!text || text.indexOf('&') === -1) return text || '';
  return text.replace(/&(lt|gt|amp|quot|apos|#39);/g, (m) => ENTITIES[m] || m);
}

function isSpace(ch) {
  return ch === ' ' || ch === '\n' || ch === '\r' || ch === '\t';
}

function isNameChar(ch) {
  return /[A-Za-z0-9_:.\-]/.test(ch);
}

/**
 * Analyseur XML tolérant, limité aux balises et au texte.
 * @returns {{ok: boolean, errors: string[], tree?: object}}
 */
export function parseXml(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return { ok: false, errors: ['Le fichier est vide.'] };
  }
  if (text.length > MAX_XML_BYTES) {
    return { ok: false, errors: ['Le fichier dépasse la taille maximale autorisée (8 Mo).'] };
  }

  const root = { tag: '#root', attrs: {}, children: [], text: '' };
  const stack = [root];
  let index = 0;
  const length = text.length;

  const top = () => stack[stack.length - 1];

  while (index < length) {
    const nextTag = text.indexOf('<', index);
    if (nextTag === -1) {
      top().text += decodeEntities(text.slice(index));
      break;
    }
    if (nextTag > index) {
      top().text += decodeEntities(text.slice(index, nextTag));
    }
    index = nextTag;

    if (text.startsWith('<![CDATA[', index)) {
      const end = text.indexOf(']]>', index);
      if (end === -1) return { ok: false, errors: ['CDATA non terminé dans le fichier.'] };
      top().text += text.slice(index + 9, end);
      index = end + 3;
      continue;
    }
    if (text.startsWith('<!--', index)) {
      const end = text.indexOf('-->', index);
      if (end === -1) return { ok: false, errors: ['Commentaire XML non terminé.'] };
      index = end + 3;
      continue;
    }
    if (text.startsWith('<?', index)) {
      const end = text.indexOf('?>', index);
      index = end === -1 ? length : end + 2;
      continue;
    }
    if (text.startsWith('<!', index)) {
      const end = text.indexOf('>', index);
      index = end === -1 ? length : end + 1;
      continue;
    }

    let cursor = index + 1;
    let closing = false;
    if (text[cursor] === '/') {
      closing = true;
      cursor += 1;
    }
    const nameStart = cursor;
    while (cursor < length && isNameChar(text[cursor])) cursor += 1;
    const tagName = text.slice(nameStart, cursor);
    if (!tagName) {
      index += 1;
      continue;
    }

    const attrs = {};
    let selfClosing = false;
    while (cursor < length) {
      while (cursor < length && isSpace(text[cursor])) cursor += 1;
      if (cursor >= length) break;
      if (text[cursor] === '>') {
        cursor += 1;
        break;
      }
      if (text[cursor] === '/' && text[cursor + 1] === '>') {
        selfClosing = true;
        cursor += 2;
        break;
      }
      const attrStart = cursor;
      while (cursor < length && !isSpace(text[cursor]) && text[cursor] !== '=' && text[cursor] !== '>' && text[cursor] !== '/') {
        cursor += 1;
      }
      const attrName = text.slice(attrStart, cursor);
      while (cursor < length && isSpace(text[cursor])) cursor += 1;
      if (text[cursor] === '=') {
        cursor += 1;
        while (cursor < length && isSpace(text[cursor])) cursor += 1;
        const quote = text[cursor];
        if (quote === '"' || quote === "'") {
          const endQuote = text.indexOf(quote, cursor + 1);
          if (endQuote === -1) return { ok: false, errors: ['Attribut XML non terminé.'] };
          attrs[attrName] = decodeEntities(text.slice(cursor + 1, endQuote));
          cursor = endQuote + 1;
        }
      }
    }
    index = cursor;

    if (closing) {
      for (let depth = stack.length - 1; depth > 0; depth -= 1) {
        if (stack[depth].tag === tagName) {
          stack.length = depth;
          break;
        }
      }
      continue;
    }

    const node = { tag: tagName, attrs, children: [], text: '' };
    top().children.push(node);
    if (!selfClosing) stack.push(node);
  }

  return { ok: true, errors: [], tree: root };
}

/* ------------------------------------------------------------- propriétés */

function vectorFrom(node) {
  const out = {};
  for (const child of node.children) {
    const key = child.tag.toLowerCase();
    if (key === 'x' || key === 'y' || key === 'z') out[key] = Number(child.text) || 0;
  }
  return out;
}

function extractValue(node) {
  switch (node.tag) {
    case 'bool':
      return node.text.trim() === 'true';
    case 'int':
    case 'int64':
    case 'token':
    case 'float':
    case 'double':
      return Number(node.text) || 0;
    case 'Vector3':
    case 'Vector2':
      return vectorFrom(node);
    case 'CoordinateFrame':
    case 'CFrame': {
      const out = vectorFrom(node);
      for (const child of node.children) {
        const key = child.tag.toUpperCase();
        if (/^R\d\d$/.test(key)) out[key.toLowerCase()] = Number(child.text) || 0;
      }
      return out;
    }
    case 'Color3uint8':
    case 'Color3':
      return node.text.trim();
    default:
      return node.text;
  }
}

function propertiesOf(itemNode) {
  const props = {};
  const propsNode = itemNode.children.find((child) => child.tag === 'Properties');
  if (!propsNode) return props;
  for (const prop of propsNode.children) {
    const name = prop.attrs.name;
    if (!name) continue;
    props[name] = extractValue(prop);
  }
  return props;
}

/* --------------------------------------------------------------- instances */

function collectInstances(tree) {
  const instances = [];
  const walk = (node, parentClass, parentPath) => {
    for (const child of node.children) {
      // Le document .rbxlx enveloppe les instances dans <roblox> : on descend
      // dans tout conteneur non-Item au lieu de l'ignorer.
      if (child.tag !== 'Item') {
        walk(child, parentClass, parentPath);
        if (instances.length > MAX_INSTANCES) return;
        continue;
      }
      const className = child.attrs.class || 'Instance';
      const props = propertiesOf(child);
      const name = typeof props.Name === 'string' && props.Name ? props.Name : className;
      const path = `${parentPath}/${name}`;
      const instance = { className, name, path, parentClass, props, source: '' };
      if (SCRIPT_CLASSES.has(className)) {
        instance.source = typeof props.Source === 'string' ? props.Source : '';
      }
      instances.push(instance);
      if (instances.length > MAX_INSTANCES) return;
      walk(child, className, path);
      if (instances.length > MAX_INSTANCES) return;
    }
  };
  walk(tree, 'DataModel', '');
  return instances;
}

function positionY(instance) {
  const cframe = instance.props.CFrame || instance.props.Position;
  if (!cframe) return null;
  if (typeof cframe === 'object' && typeof cframe.y === 'number') return cframe.y;
  return null;
}

function terrainBytes(instances) {
  let total = 0;
  for (const instance of instances) {
    if (instance.className !== 'Terrain') continue;
    for (const value of Object.values(instance.props)) {
      if (typeof value === 'string' && value.length > 64) total += value.length;
    }
  }
  return total;
}

/**
 * Parse et résume une place Roblox.
 */
export function analyzePlace(xml) {
  const parsed = parseXml(xml);
  if (!parsed.ok) return { ok: false, errors: parsed.errors };

  const root = parsed.tree;
  if (!root.children.some((child) => child.tag.toLowerCase() === 'roblox')) {
    return {
      ok: false,
      errors: [
        'Ce fichier n’est pas une place Roblox .rbxlx. Dans Studio : File → Save to File As → choisissez « Roblox Location Files (.rbxlx) ».',
      ],
    };
  }

  const instances = collectInstances(root);
  if (!instances.length) {
    return { ok: false, errors: ['Aucune instance détectée : le fichier semble vide ou corrompu.'] };
  }

  const classCounts = {};
  const names = [];
  const scripts = [];
  const parts = [];
  const models = [];

  for (const instance of instances) {
    classCounts[instance.className] = (classCounts[instance.className] || 0) + 1;
    names.push(instance.name);
    if (SCRIPT_CLASSES.has(instance.className)) scripts.push(instance);
    if (PART_CLASSES.has(instance.className)) parts.push(instance);
    if (instance.className === 'Model') models.push(instance);
  }

  const heights = new Set();
  for (const part of parts) {
    const y = positionY(part);
    if (y === null) continue;
    heights.add(Math.round(y / 2));
  }

  const sourceAll = scripts.map((script) => script.source).join('\n');
  const uniqueNames = new Set(names);

  const stats = {
    instances: instances.length,
    parts: parts.length,
    scripts: scripts.length,
    models: models.length,
    classCounts,
    uniqueNames: uniqueNames.size,
    heights: heights.size,
    terrainScore: Math.floor(terrainBytes(instances) / 1000),
    sourceLength: sourceAll.length,
  };

  return {
    ok: true,
    errors: [],
    stats,
    instances,
    scripts,
    parts,
    sourceAll,
    fingerprint: fingerprintOf(xml),
  };
}

/** Empreinte normalisée du fichier (détecte une resoumission à l'identique). */
export function fingerprintOf(xml) {
  const normalized = String(xml)
    .replace(/referent="[^"]*"/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

/* ------------------------------------------------------- terrains vierges */

const escapeXml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const IDENTITY_FRAME = (x, y, z) =>
  `<CoordinateFrame name="CFrame"><X>${x}</X><Y>${y}</Y><Z>${z}</Z>` +
  '<R00>1</R00><R01>0</R01><R02>0</R02><R10>0</R10><R11>1</R11><R12>0</R12>' +
  '<R20>0</R20><R21>0</R21><R22>1</R22></CoordinateFrame>';

/**
 * Construit un fichier .rbxlx vierge ouvrable dans Roblox Studio.
 */
export function buildStarterPlace(templateKey) {
  const template = starterTemplates[templateKey] || starterTemplates['terrain-vierge'];
  let referent = 1;
  const nextRef = () => `RBX${(referent += 1)}`;

  const baseplate = `
    <Item class="Part" referent="${nextRef()}">
      <Properties>
        <string name="Name">Baseplate</string>
        <bool name="Anchored">true</bool>
        <bool name="CanCollide">true</bool>
        <Vector3 name="size"><X>256</X><Y>2</Y><Z>256</Z></Vector3>
        ${IDENTITY_FRAME(0, -1, 0)}
        <token name="Material">816</token>
      </Properties>
    </Item>`;

  const spawn = `
    <Item class="SpawnLocation" referent="${nextRef()}">
      <Properties>
        <string name="Name">SpawnLocation</string>
        <bool name="Anchored">true</bool>
        <bool name="CanCollide">true</bool>
        <Vector3 name="size"><X>12</X><Y>1</Y><Z>12</Z></Vector3>
        ${IDENTITY_FRAME(0, 1, 0)}
        <token name="Material">816</token>
      </Properties>
    </Item>`;

  const terrain = `
    <Item class="Terrain" referent="${nextRef()}">
      <Properties>
        <string name="Name">Terrain</string>
      </Properties>
    </Item>`;

  const folderItems = (template.folders || [])
    .map(
      (folder) => `
    <Item class="Folder" referent="${nextRef()}">
      <Properties>
        <string name="Name">${escapeXml(folder)}</string>
      </Properties>
    </Item>`,
    )
    .join('');

  const services = (template.folders || [])
    .filter((folder) => ['ServerScriptService', 'StarterGui', 'ReplicatedStorage', 'ServerStorage'].includes(folder))
    .map(
      (service) => `
  <Item class="${service}" referent="${nextRef()}">
    <Properties>
      <string name="Name">${service}</string>
    </Properties>
    <Item class="Folder" referent="${nextRef()}">
      <Properties>
        <string name="Name">${service === 'StarterGui' ? 'VotreInterface' : 'VosScripts'}</string>
      </Properties>
    </Item>
  </Item>`,
    )
    .join('');

  const extraFolders = (template.folders || [])
    .filter((folder) => !['ServerScriptService', 'StarterGui', 'ReplicatedStorage', 'ServerStorage'].includes(folder))
    .map(
      (folder) => `
    <Item class="Folder" referent="${nextRef()}">
      <Properties>
        <string name="Name">${escapeXml(folder)}</string>
      </Properties>
    </Item>`,
    )
    .join('');

  return `<?xml version="1.0" encoding="utf-8"?>
<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4">
  <External>null</External>
  <External>nil</External>
  <Meta name="ExplicitAutoJoints">true</Meta>
  <Item class="Workspace" referent="RBX0">
    <Properties>
      <string name="Name">Workspace</string>
    </Properties>${baseplate}${spawn}${terrain}${extraFolders}
  </Item>
  <Item class="Lighting" referent="${nextRef()}">
    <Properties>
      <string name="Name">Lighting</string>
    </Properties>
  </Item>${services}
</roblox>
`;
}

export const starterFileNames = {
  'terrain-vierge': 'nox-terrain-vierge.rbxlx',
  'parcelle-tycoon': 'nox-parcelle-tycoon.rbxlx',
  'sim-base': 'nox-monde-simulator.rbxlx',
  'survie-base': 'nox-terrain-survie.rbxlx',
  'jeu-base': 'nox-projet-vierge.rbxlx',
};
