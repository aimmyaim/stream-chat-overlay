'use strict';

const fs = require('fs');
const path = require('path');

const CONFIG_PATH = path.join(__dirname, 'config.json');

const THEMES = ['glass', 'solid', 'light', 'none', 'neon', 'bubble', 'terminal', 'comic', 'minimal', 'candy', 'sunset', 'ocean', 'retro', 'miami', 'custom'];
const FONTS = [
  'system', 'inter', 'poppins', 'montserrat', 'oswald', 'bebas', 'space', 'rubik',
  'jetbrains', 'pressstart', 'caveat', 'barlow', 'archivo', 'nunito', 'lobster', 'serif'
];
const FONT_ALIASES = {
  rounded: 'nunito',
  mono: 'jetbrains'
};
const ALIGNS = ['left', 'center', 'right'];
const DIRECTIONS = ['bottom', 'top'];
const WIDTH_MODES = ['fit', 'full', 'fixed'];
const PLATFORM_STYLES = ['badge', 'dot', 'text'];
const NAME_LAYOUTS = ['inline', 'header', 'bubble', 'box', 'floating', 'outside', 'free'];
const NAME_POSITIONS = [
  'top-left', 'top-center', 'top-right',
  'middle-left', 'middle-center', 'middle-right',
  'bottom-left', 'bottom-center', 'bottom-right'
];
const NAME_COLOR_MODES = ['platform', 'custom', 'inherit'];
const SHADOWS = ['none', 'soft', 'glow', 'hard'];
const TEXT_SHADOWS = ['none', 'soft', 'strong'];
const ANIMATIONS_IN = [
  'fade', 'slide-up', 'slide-down', 'slide-left', 'slide-right',
  'pop', 'zoom', 'blur', 'flip', 'bounce', 'none'
];
const ANIMATIONS_OUT = ['fade', 'slide', 'scale', 'blur', 'none'];
const EVENT_KINDS = ['follow', 'gift', 'subscribe', 'raid', 'cheer', 'like', 'share', 'member'];

const DEFAULT_CONFIG = {
  port: 4848,
  twitch: {
    channels: []
  },
  tiktok: {
    usernames: [],
    signApiKey: ''
  },
  overlay: {
    preset: 'glass',
    fontFamily: 'inter',
    fontSize: 20,
    maxMessages: 8,
    messageLifetime: 20,
    showPlatform: true,
    platformStyle: 'badge',
    showTimestamps: false,
    showViewerCount: false,
    align: 'left',
    direction: 'bottom',
    stagePadding: 16,
    gap: 8,
    widthMode: 'fit',
    maxWidth: 720,
    width: 420,
    message: {
      background: '#0a0c12',
      backgroundOpacity: 58,
      gradient: false,
      background2: '#8b5cf6',
      gradientAngle: 135,
      textColor: '#f3f5fa',
      textOpacity: 100,
      borderColor: '#ffffff',
      borderOpacity: 9,
      borderWidth: 1,
      radius: 12,
      paddingX: 12,
      paddingY: 8,
      blur: 10,
      shadow: 'soft',
      shadowColor: '#000000',
      shadowOpacity: 28
    },
    name: {
      layout: 'inline',
      position: 'top-left',
      x: 0,
      y: 0,
      colorMode: 'platform',
      color: '#8b5cf6',
      textOpacity: 100,
      background: '#ffffff',
      backgroundOpacity: 0,
      borderColor: '#ffffff',
      borderOpacity: 0,
      borderWidth: 0,
      radius: 8,
      paddingX: 8,
      paddingY: 3,
      size: 100,
      weight: 700,
      letterSpacing: 0,
      uppercase: false,
      prefix: '',
      showRoles: true
    },
    text: {
      size: 100,
      weight: 400,
      opacity: 100,
      lineHeight: 140,
      align: 'left',
      shadow: 'none'
    },
    animation: {
      enter: 'slide-up',
      exit: 'fade',
      speed: 260
    },
    events: {
      follow: true,
      gift: true,
      subscribe: true,
      raid: true,
      cheer: true,
      like: false,
      share: false,
      member: false
    }
  }
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function toList(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') return value.split(/[\n,]+/);
  return [];
}

function normalizeTwitchChannel(raw) {
  let name = String(raw == null ? '' : raw).trim().toLowerCase();
  if (!name) return '';
  const urlMatch = name.match(/twitch\.tv\/([a-z0-9_]+)/);
  if (urlMatch) {
    name = urlMatch[1];
  } else {
    const slash = name.lastIndexOf('/');
    if (slash !== -1) name = name.slice(slash + 1);
  }
  name = name.replace(/^#/, '').split(/[?#]/)[0];
  return /^[a-z0-9_]{2,25}$/.test(name) ? name : '';
}

function normalizeTikTokUsername(raw) {
  let name = String(raw == null ? '' : raw).trim();
  if (!name) return '';
  const at = name.lastIndexOf('@');
  if (at !== -1) name = name.slice(at + 1);
  name = name.split(/[/?#]/)[0].toLowerCase();
  return /^[a-z0-9._]{2,32}$/.test(name) ? name : '';
}

function clampInt(value, min, max, fallback) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function clampNumber(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function normalizeColor(value, fallback) {
  if (typeof value !== 'string') return fallback;
  let hex = value.trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(hex)) {
    hex = `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`;
  }
  return /^#[0-9a-f]{6}$/.test(hex) ? hex : fallback;
}

function pickEnum(value, list, fallback) {
  return list.includes(value) ? value : fallback;
}

function normalizePreset(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const key = value.trim().toLowerCase();
  return THEMES.includes(key) ? key : fallback;
}

function normalizeFont(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const key = FONT_ALIASES[value] || value;
  return FONTS.includes(key) ? key : fallback;
}

function normalizeMessage(input, out) {
  const m = isObject(input) ? input : {};
  if (m.background !== undefined) out.background = normalizeColor(m.background, out.background);
  if (m.backgroundOpacity !== undefined) out.backgroundOpacity = clampInt(m.backgroundOpacity, 0, 100, out.backgroundOpacity);
  if (typeof m.gradient === 'boolean') out.gradient = m.gradient;
  if (m.background2 !== undefined) out.background2 = normalizeColor(m.background2, out.background2);
  if (m.gradientAngle !== undefined) out.gradientAngle = clampInt(m.gradientAngle, 0, 360, out.gradientAngle);
  if (m.textColor !== undefined) out.textColor = normalizeColor(m.textColor, out.textColor);
  if (m.textOpacity !== undefined) out.textOpacity = clampInt(m.textOpacity, 0, 100, out.textOpacity);
  if (m.borderColor !== undefined) out.borderColor = normalizeColor(m.borderColor, out.borderColor);
  if (m.borderOpacity !== undefined) out.borderOpacity = clampInt(m.borderOpacity, 0, 100, out.borderOpacity);
  if (m.borderWidth !== undefined) out.borderWidth = clampInt(m.borderWidth, 0, 8, out.borderWidth);
  if (m.radius !== undefined) out.radius = clampInt(m.radius, 0, 60, out.radius);
  if (m.paddingX !== undefined) out.paddingX = clampInt(m.paddingX, 0, 40, out.paddingX);
  if (m.paddingY !== undefined) out.paddingY = clampInt(m.paddingY, 0, 40, out.paddingY);
  if (m.blur !== undefined) out.blur = clampInt(m.blur, 0, 40, out.blur);
  if (m.shadow !== undefined) out.shadow = pickEnum(m.shadow, SHADOWS, out.shadow);
  if (m.shadowColor !== undefined) out.shadowColor = normalizeColor(m.shadowColor, out.shadowColor);
  if (m.shadowOpacity !== undefined) out.shadowOpacity = clampInt(m.shadowOpacity, 0, 100, out.shadowOpacity);
}

function normalizeName(input, out) {
  const n = isObject(input) ? input : {};
  if (n.layout !== undefined) out.layout = pickEnum(n.layout, NAME_LAYOUTS, out.layout);
  if (n.position !== undefined) out.position = pickEnum(n.position, NAME_POSITIONS, out.position);
  if (n.x !== undefined) out.x = clampInt(n.x, 0, 100, out.x);
  if (n.y !== undefined) out.y = clampInt(n.y, 0, 100, out.y);
  if (n.colorMode !== undefined) out.colorMode = pickEnum(n.colorMode, NAME_COLOR_MODES, out.colorMode);
  if (n.color !== undefined) out.color = normalizeColor(n.color, out.color);
  if (n.textOpacity !== undefined) out.textOpacity = clampInt(n.textOpacity, 0, 100, out.textOpacity);
  if (n.background !== undefined) out.background = normalizeColor(n.background, out.background);
  if (n.backgroundOpacity !== undefined) out.backgroundOpacity = clampInt(n.backgroundOpacity, 0, 100, out.backgroundOpacity);
  if (n.borderColor !== undefined) out.borderColor = normalizeColor(n.borderColor, out.borderColor);
  if (n.borderOpacity !== undefined) out.borderOpacity = clampInt(n.borderOpacity, 0, 100, out.borderOpacity);
  if (n.borderWidth !== undefined) out.borderWidth = clampInt(n.borderWidth, 0, 8, out.borderWidth);
  if (n.radius !== undefined) out.radius = clampInt(n.radius, 0, 80, out.radius);
  if (n.paddingX !== undefined) out.paddingX = clampInt(n.paddingX, 0, 40, out.paddingX);
  if (n.paddingY !== undefined) out.paddingY = clampInt(n.paddingY, 0, 40, out.paddingY);
  if (n.size !== undefined) out.size = clampInt(n.size, 60, 180, out.size);
  if (n.weight !== undefined) out.weight = clampInt(n.weight, 300, 900, out.weight);
  if (n.letterSpacing !== undefined) out.letterSpacing = clampInt(n.letterSpacing, -5, 20, out.letterSpacing);
  if (typeof n.uppercase === 'boolean') out.uppercase = n.uppercase;
  if (n.prefix !== undefined) {
    out.prefix = typeof n.prefix === 'string' ? n.prefix.trim().slice(0, 4) : out.prefix;
  }
  if (typeof n.showRoles === 'boolean') out.showRoles = n.showRoles;
}

function normalizeText(input, out) {
  const t = isObject(input) ? input : {};
  if (t.size !== undefined) out.size = clampInt(t.size, 60, 180, out.size);
  if (t.weight !== undefined) out.weight = clampInt(t.weight, 300, 900, out.weight);
  if (t.opacity !== undefined) out.opacity = clampInt(t.opacity, 0, 100, out.opacity);
  if (t.lineHeight !== undefined) out.lineHeight = clampInt(t.lineHeight, 100, 220, out.lineHeight);
  if (t.align !== undefined) out.align = pickEnum(t.align, ALIGNS, out.align);
  if (t.shadow !== undefined) out.shadow = pickEnum(t.shadow, TEXT_SHADOWS, out.shadow);
}

function normalizeAnimation(input, out) {
  const a = isObject(input) ? input : {};
  if (a.enter !== undefined) out.enter = pickEnum(a.enter, ANIMATIONS_IN, out.enter);
  if (a.exit !== undefined) out.exit = pickEnum(a.exit, ANIMATIONS_OUT, out.exit);
  if (a.speed !== undefined) out.speed = clampInt(a.speed, 80, 1000, out.speed);
}

function normalizeConfig(input, base) {
  const src = isObject(input) ? input : {};
  const out = clone(base || DEFAULT_CONFIG);

  if (src.port !== undefined) {
    const port = Number(src.port);
    if (Number.isInteger(port) && port >= 1024 && port <= 65535) out.port = port;
  }

  if (isObject(src.twitch) && src.twitch.channels !== undefined) {
    out.twitch.channels = [...new Set(
      toList(src.twitch.channels).map(normalizeTwitchChannel).filter(Boolean)
    )].slice(0, 10);
  }

  if (isObject(src.tiktok)) {
    if (src.tiktok.usernames !== undefined) {
      out.tiktok.usernames = [...new Set(
        toList(src.tiktok.usernames).map(normalizeTikTokUsername).filter(Boolean)
      )].slice(0, 10);
    }
    if (src.tiktok.signApiKey !== undefined) {
      out.tiktok.signApiKey = typeof src.tiktok.signApiKey === 'string'
        ? src.tiktok.signApiKey.trim()
        : '';
    }
  }

  const o = isObject(src.overlay) ? src.overlay : {};
  const ov = out.overlay;

  if (o.preset !== undefined) ov.preset = normalizePreset(o.preset, ov.preset);
  else if (o.theme !== undefined) ov.preset = normalizePreset(o.theme, ov.preset);
  if (o.fontFamily !== undefined) ov.fontFamily = normalizeFont(o.fontFamily, ov.fontFamily);
  if (o.fontSize !== undefined) ov.fontSize = clampInt(o.fontSize, 10, 56, ov.fontSize);
  if (o.maxMessages !== undefined) ov.maxMessages = clampInt(o.maxMessages, 1, 50, ov.maxMessages);
  if (o.messageLifetime !== undefined) ov.messageLifetime = clampInt(o.messageLifetime, 0, 600, ov.messageLifetime);
  if (typeof o.showPlatform === 'boolean') ov.showPlatform = o.showPlatform;
  if (o.platformStyle !== undefined) ov.platformStyle = pickEnum(o.platformStyle, PLATFORM_STYLES, ov.platformStyle);
  if (typeof o.showTimestamps === 'boolean') ov.showTimestamps = o.showTimestamps;
  if (typeof o.showViewerCount === 'boolean') ov.showViewerCount = o.showViewerCount;
  if (o.align !== undefined) ov.align = pickEnum(o.align, ALIGNS, ov.align);
  if (o.direction !== undefined) ov.direction = pickEnum(o.direction, DIRECTIONS, ov.direction);
  if (o.stagePadding !== undefined) ov.stagePadding = clampInt(o.stagePadding, 0, 80, ov.stagePadding);
  if (o.gap !== undefined) ov.gap = clampInt(o.gap, 0, 40, ov.gap);
  if (o.widthMode !== undefined) ov.widthMode = pickEnum(o.widthMode, WIDTH_MODES, ov.widthMode);
  if (o.maxWidth !== undefined) ov.maxWidth = clampInt(o.maxWidth, 200, 1200, ov.maxWidth);
  if (o.width !== undefined) ov.width = clampInt(o.width, 160, 1200, ov.width);

  normalizeMessage(o.message, ov.message);
  normalizeName(o.name, ov.name);
  normalizeText(o.text, ov.text);
  normalizeAnimation(o.animation, ov.animation);

  if (isObject(o.events)) {
    for (const kind of EVENT_KINDS) {
      if (typeof o.events[kind] === 'boolean') ov.events[kind] = o.events[kind];
    }
  }

  return out;
}

function loadConfig() {
  try {
    if (!fs.existsSync(CONFIG_PATH)) {
      const fresh = clone(DEFAULT_CONFIG);
      saveConfig(fresh);
      return fresh;
    }
    // Strip a UTF-8 BOM — editors like Notepad add one and JSON.parse rejects it.
    const text = fs.readFileSync(CONFIG_PATH, 'utf8').replace(/^\uFEFF/, '');
    const raw = JSON.parse(text);
    return normalizeConfig(raw, DEFAULT_CONFIG);
  } catch (err) {
    try {
      fs.copyFileSync(CONFIG_PATH, `${CONFIG_PATH}.broken`);
    } catch (_) {
      /* ignore */
    }
    const fresh = clone(DEFAULT_CONFIG);
    saveConfig(fresh);
    return fresh;
  }
}

function saveConfig(config) {
  const tmp = `${CONFIG_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(config, null, 2), 'utf8');
  fs.renameSync(tmp, CONFIG_PATH);
}

module.exports = {
  CONFIG_PATH,
  DEFAULT_CONFIG,
  EVENT_KINDS,
  loadConfig,
  saveConfig,
  normalizeConfig
};
