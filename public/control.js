(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);

  const STATE_TEXT = {
    idle: 'Idle',
    connecting: 'Connecting',
    connected: 'Live',
    reconnecting: 'Reconnecting',
    offline: 'Offline',
    error: 'Error',
    disconnected: 'Off',
    removed: 'Removed'
  };

  const BASE_STYLE = {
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
    }
  };

  const RAW_PRESETS = [
    {
      key: 'glass',
      label: 'Glass',
      style: {}
    },
    {
      key: 'midnight',
      label: 'Midnight',
      style: {
        fontFamily: 'montserrat',
        message: {
          background: '#14161d',
          backgroundOpacity: 100,
          textColor: '#f3f5fa',
          borderColor: '#2a2f3a',
          borderOpacity: 100,
          borderWidth: 1,
          radius: 10,
          paddingX: 13,
          paddingY: 9,
          blur: 0,
          shadow: 'soft',
          shadowColor: '#000000',
          shadowOpacity: 36
        },
        name: { weight: 800 },
        animation: { enter: 'pop', exit: 'fade', speed: 220 }
      }
    },
    {
      key: 'frost',
      label: 'Frost',
      style: {
        fontFamily: 'inter',
        message: {
          background: '#ffffff',
          backgroundOpacity: 94,
          textColor: '#15171c',
          borderColor: '#000000',
          borderOpacity: 8,
          borderWidth: 1,
          radius: 14,
          paddingX: 13,
          paddingY: 9,
          blur: 6,
          shadow: 'soft',
          shadowColor: '#000000',
          shadowOpacity: 14
        },
        text: { shadow: 'none' },
        animation: { enter: 'slide-up', exit: 'fade', speed: 240 }
      }
    },
    {
      key: 'neon',
      label: 'Neon arcade',
      style: {
        fontFamily: 'space',
        fontSize: 19,
        platformStyle: 'text',
        message: {
          background: '#080b16',
          backgroundOpacity: 80,
          textColor: '#e9fbff',
          borderColor: '#22d3ee',
          borderOpacity: 60,
          borderWidth: 1,
          radius: 14,
          paddingX: 14,
          paddingY: 9,
          blur: 8,
          shadow: 'glow',
          shadowColor: '#22d3ee',
          shadowOpacity: 55
        },
        name: {
          layout: 'bubble',
          position: 'top-left',
          colorMode: 'custom',
          color: '#22d3ee',
          background: '#22d3ee',
          backgroundOpacity: 16,
          borderColor: '#22d3ee',
          borderOpacity: 50,
          borderWidth: 1,
          radius: 80,
          paddingX: 10,
          paddingY: 4,
          size: 85,
          letterSpacing: 4,
          uppercase: true
        },
        text: { lineHeight: 145 },
        animation: { enter: 'slide-left', exit: 'fade', speed: 220 }
      }
    },
    {
      key: 'bubble',
      label: 'Bubblegum',
      style: {
        fontFamily: 'poppins',
        fontSize: 19,
        message: {
          background: '#2a1020',
          backgroundOpacity: 72,
          textColor: '#ffeaf5',
          borderColor: '#ff8fc7',
          borderOpacity: 30,
          radius: 22,
          paddingX: 14,
          paddingY: 9,
          blur: 8,
          shadow: 'soft',
          shadowColor: '#ff2d8d',
          shadowOpacity: 30
        },
        name: {
          layout: 'bubble',
          position: 'top-left',
          colorMode: 'custom',
          color: '#ffd1e8',
          background: '#ff2d8d',
          backgroundOpacity: 85,
          borderColor: '#ff9ed0',
          borderOpacity: 40,
          borderWidth: 1,
          radius: 80,
          paddingX: 10,
          paddingY: 4,
          size: 85
        },
        text: { lineHeight: 145 },
        animation: { enter: 'pop', exit: 'scale', speed: 260 }
      }
    },
    {
      key: 'terminal',
      label: 'Terminal',
      style: {
        fontFamily: 'jetbrains',
        fontSize: 17,
        platformStyle: 'text',
        message: {
          background: '#050805',
          backgroundOpacity: 92,
          textColor: '#b7ffb0',
          borderColor: '#2bff88',
          borderOpacity: 35,
          radius: 4,
          paddingX: 12,
          paddingY: 8,
          blur: 0,
          shadow: 'glow',
          shadowColor: '#2bff88',
          shadowOpacity: 20
        },
        name: {
          layout: 'box',
          position: 'top-left',
          colorMode: 'custom',
          color: '#2bff88',
          background: '#2bff88',
          backgroundOpacity: 8,
          borderColor: '#2bff88',
          borderOpacity: 30,
          borderWidth: 1,
          radius: 4,
          paddingX: 8,
          paddingY: 3,
          size: 82,
          letterSpacing: 2,
          uppercase: true,
          prefix: '>',
          showRoles: false
        },
        text: { lineHeight: 150, shadow: 'soft' },
        animation: { enter: 'fade', exit: 'fade', speed: 120 }
      }
    },
    {
      key: 'comic',
      label: 'Comic pop',
      style: {
        fontFamily: 'bebas',
        fontSize: 24,
        message: {
          background: '#ffe14d',
          backgroundOpacity: 100,
          textColor: '#111111',
          borderColor: '#111111',
          borderOpacity: 100,
          borderWidth: 3,
          radius: 8,
          paddingX: 14,
          paddingY: 9,
          blur: 0,
          shadow: 'hard',
          shadowColor: '#111111',
          shadowOpacity: 100
        },
        name: {
          layout: 'box',
          position: 'top-left',
          colorMode: 'custom',
          color: '#ffffff',
          background: '#111111',
          backgroundOpacity: 100,
          borderColor: '#111111',
          borderOpacity: 100,
          borderWidth: 0,
          radius: 4,
          paddingX: 8,
          paddingY: 2,
          size: 75,
          weight: 400,
          letterSpacing: 4,
          uppercase: true,
          showRoles: false
        },
        text: { lineHeight: 130, shadow: 'none' },
        animation: { enter: 'pop', exit: 'scale', speed: 260 }
      }
    },
    {
      key: 'minimal',
      label: 'Minimal',
      style: {
        fontFamily: 'inter',
        fontSize: 21,
        platformStyle: 'dot',
        message: {
          background: '#000000',
          backgroundOpacity: 0,
          textColor: '#ffffff',
          borderColor: '#000000',
          borderOpacity: 0,
          borderWidth: 0,
          radius: 0,
          paddingX: 4,
          paddingY: 3,
          blur: 0,
          shadow: 'none',
          shadowOpacity: 0
        },
        name: {
          colorMode: 'custom',
          color: '#a78bfa',
          backgroundOpacity: 0,
          borderOpacity: 0,
          borderWidth: 0,
          paddingX: 0,
          paddingY: 0,
          showRoles: false
        },
        text: { shadow: 'strong' },
        animation: { enter: 'fade', exit: 'fade', speed: 200 }
      }
    },
    {
      key: 'candy',
      label: 'Candy',
      style: {
        fontFamily: 'nunito',
        fontSize: 19,
        message: {
          background: '#ff8ac9',
          backgroundOpacity: 90,
          gradient: true,
          background2: '#8b5cf6',
          gradientAngle: 135,
          textColor: '#ffffff',
          borderColor: '#ffffff',
          borderOpacity: 35,
          borderWidth: 1,
          radius: 18,
          paddingX: 14,
          paddingY: 9,
          blur: 4,
          shadow: 'glow',
          shadowColor: '#ff6bb5',
          shadowOpacity: 35
        },
        name: {
          layout: 'bubble',
          position: 'top-left',
          colorMode: 'custom',
          color: '#ffffff',
          background: '#ffffff',
          backgroundOpacity: 20,
          borderColor: '#ffffff',
          borderOpacity: 50,
          borderWidth: 1,
          radius: 80,
          paddingX: 10,
          paddingY: 4,
          size: 85,
          weight: 800
        },
        text: { lineHeight: 145 },
        animation: { enter: 'pop', exit: 'scale', speed: 260 }
      }
    },
    {
      key: 'sunset',
      label: 'Sunset',
      style: {
        fontFamily: 'rubik',
        platformStyle: 'text',
        message: {
          background: '#ff7a18',
          backgroundOpacity: 92,
          gradient: true,
          background2: '#af002d',
          gradientAngle: 135,
          textColor: '#fff7f0',
          borderColor: '#ffd6a5',
          borderOpacity: 30,
          radius: 14,
          paddingX: 14,
          paddingY: 9,
          blur: 4,
          shadow: 'soft',
          shadowColor: '#000000',
          shadowOpacity: 30
        },
        name: {
          layout: 'header',
          position: 'top-left',
          colorMode: 'custom',
          color: '#ffe3c2',
          background: '#000000',
          backgroundOpacity: 25,
          borderColor: '#000000',
          borderOpacity: 0,
          borderWidth: 0,
          radius: 8,
          paddingX: 8,
          paddingY: 3,
          size: 80,
          letterSpacing: 2,
          uppercase: true
        },
        text: { lineHeight: 145, shadow: 'soft' },
        animation: { enter: 'slide-up', exit: 'fade', speed: 240 }
      }
    },
    {
      key: 'ocean',
      label: 'Ocean',
      style: {
        fontFamily: 'nunito',
        message: {
          background: '#0f4c81',
          backgroundOpacity: 90,
          gradient: true,
          background2: '#22d3ee',
          gradientAngle: 135,
          textColor: '#f0fbff',
          borderColor: '#bff4ff',
          borderOpacity: 35,
          radius: 16,
          paddingX: 14,
          paddingY: 9,
          blur: 6,
          shadow: 'soft',
          shadowColor: '#001b33',
          shadowOpacity: 40
        },
        name: {
          layout: 'bubble',
          position: 'top-left',
          colorMode: 'custom',
          color: '#e6ffff',
          background: '#ffffff',
          backgroundOpacity: 18,
          borderColor: '#ffffff',
          borderOpacity: 30,
          borderWidth: 1,
          radius: 80,
          paddingX: 10,
          paddingY: 4,
          size: 84,
          weight: 800
        },
        text: { lineHeight: 145 },
        animation: { enter: 'slide-up', exit: 'fade', speed: 240 }
      }
    },
    {
      key: 'retro',
      label: 'Retro pixel',
      style: {
        fontFamily: 'pressstart',
        fontSize: 12,
        platformStyle: 'text',
        message: {
          background: '#1b1033',
          backgroundOpacity: 96,
          textColor: '#ffd9ff',
          borderColor: '#ff4fd8',
          borderOpacity: 70,
          borderWidth: 2,
          radius: 0,
          paddingX: 14,
          paddingY: 10,
          blur: 0,
          shadow: 'hard',
          shadowColor: '#ff4fd8',
          shadowOpacity: 100
        },
        name: {
          layout: 'box',
          position: 'top-left',
          colorMode: 'custom',
          color: '#22f4ee',
          background: '#000000',
          backgroundOpacity: 60,
          borderColor: '#22f4ee',
          borderOpacity: 60,
          borderWidth: 1,
          radius: 0,
          paddingX: 8,
          paddingY: 4,
          size: 75,
          weight: 400,
          letterSpacing: 0,
          uppercase: true,
          showRoles: false
        },
        text: { lineHeight: 170, shadow: 'none' },
        animation: { enter: 'pop', exit: 'none', speed: 180 }
      }
    },
    {
      key: 'miami',
      label: 'Miami',
      style: {
        fontFamily: 'lobster',
        fontSize: 26,
        message: {
          background: '#ff2d95',
          backgroundOpacity: 90,
          gradient: true,
          background2: '#00e5ff',
          gradientAngle: 100,
          textColor: '#ffffff',
          borderColor: '#ffffff',
          borderOpacity: 50,
          radius: 20,
          paddingX: 16,
          paddingY: 10,
          blur: 6,
          shadow: 'glow',
          shadowColor: '#ff2d95',
          shadowOpacity: 45
        },
        name: {
          layout: 'floating',
          position: 'top-right',
          colorMode: 'custom',
          color: '#ffffff',
          background: '#000000',
          backgroundOpacity: 45,
          borderColor: '#ffffff',
          borderOpacity: 40,
          borderWidth: 1,
          radius: 12,
          paddingX: 10,
          paddingY: 4,
          size: 70,
          weight: 400,
          showRoles: false
        },
        text: { lineHeight: 135, shadow: 'soft' },
        animation: { enter: 'pop', exit: 'scale', speed: 260 }
      }
    }
  ];

  function deepMerge(base, patch) {
    const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    if (!patch || typeof patch !== 'object') return out;
    for (const [key, value] of Object.entries(patch)) {
      if (
        value && typeof value === 'object' && !Array.isArray(value) &&
        out[key] && typeof out[key] === 'object' && !Array.isArray(out[key])
      ) {
        out[key] = deepMerge(out[key], value);
      } else {
        out[key] = Array.isArray(value) ? value.slice() : value;
      }
    }
    return out;
  }

  const PRESETS = RAW_PRESETS.map((preset) => ({
    key: preset.key,
    label: preset.label,
    style: deepMerge(BASE_STYLE, preset.style)
  }));

  const RANGE_IDS = [
    'fontSize', 'maxMessages', 'messageLifetime', 'maxWidth', 'fixedWidth',
    'stagePadding', 'gap', 'msgBgOpacity', 'msgAngle',
    'msgBorderOpacity', 'msgBorderWidth', 'msgRadius', 'msgBlur', 'msgPadX',
    'msgPadY', 'msgShadowOpacity', 'nameTextOpacity', 'nameSize', 'nameBgOpacity',
    'nameBorderOpacity', 'nameBorderWidth', 'nameRadius', 'namePadX', 'namePadY',
    'nameSpacing', 'textSize', 'textOpacity', 'textLineHeight', 'animSpeed'
  ];

  const SELECT_IDS = [
    'fontFamily', 'align', 'direction', 'widthMode', 'platformStyle', 'msgShadow',
    'nameLayout', 'nameColorMode', 'nameWeight', 'textWeight',
    'textAlign', 'textShadow', 'animEnter', 'animExit'
  ];

  const CHECK_IDS = [
    'showPlatform', 'showTimestamps', 'showViewerCount', 'msgGradient',
    'nameUppercase', 'nameShowRoles'
  ];

  const COLOR_IDS = [
    'msgBg', 'msgBg2', 'msgText', 'msgBorder', 'msgShadowColor', 'nameColor',
    'nameBg', 'nameBorder'
  ];

  let state = {
    config: null,
    status: { twitch: { state: 'idle', detail: '' }, tiktok: {} },
    viewers: { tiktok: {} },
    port: 4848
  };

  let savedConnections = { channels: [], usernames: [], signApiKeySet: false };
  let keyCleared = false;
  let styleTimer = null;
  let toastTimer = null;
  let ws = null;
  let activePreset = 'glass';
  let namePosition = 'top-left';
  let nameX = 0;
  let nameY = 0;
  let lastLifetime = 20;

  const NAME_ANCHORS = {
    'top-left': [0, 0],
    'top-center': [50, 0],
    'top-right': [100, 0],
    'middle-left': [0, 50],
    'middle-center': [50, 50],
    'middle-right': [100, 50],
    'bottom-left': [0, 100],
    'bottom-center': [50, 100],
    'bottom-right': [100, 100]
  };

  /* -------------------------------------------------------------- helpers --- */

  function toast(message, isError) {
    const el = $('toast');
    el.textContent = message;
    el.classList.toggle('error', Boolean(isError));
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  function flash(el, text, ok) {
    el.textContent = text;
    el.classList.toggle('ok', Boolean(ok));
    clearTimeout(el._timer);
    el._timer = setTimeout(() => {
      el.textContent = el.dataset.default || '';
      el.classList.remove('ok');
    }, 1600);
  }

  async function post(url, body) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    let data = {};
    try {
      data = await res.json();
    } catch (_) {
      /* ignore */
    }
    if (!res.ok || data.ok === false) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  function splitList(value) {
    return String(value || '')
      .split(/[\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function stateLabel(value) {
    return STATE_TEXT[value] || value || 'Unknown';
  }

  function setRange(id, value) {
    const el = $(id);
    if (!el) return;
    el.value = String(value);
  }

  function syncLifetimeUI() {
    const slider = $('messageLifetime');
    const foreverBox = $('messagesForever');
    if (!slider || !foreverBox) return;

    const value = Number(slider.value);
    const isForever = !Number.isFinite(value) || value <= 0;

    if (!isForever) lastLifetime = value;

    foreverBox.checked = isForever;
    slider.disabled = isForever;
    $('lifetimeVal').textContent = isForever ? 'Forever' : `${value}s`;
  }

  function setColor(id, value) {
    const el = $(id);
    if (!el) return;
    if (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) el.value = value;
  }

  function setCheck(id, value) {
    const el = $(id);
    if (el) el.checked = Boolean(value);
  }

  function setSelect(id, value) {
    const el = $(id);
    if (!el) return;
    el.value = String(value);
  }

  function num(id) {
    return Number($(id).value);
  }

  function clampPercent(value) {
    const n = Math.round(Number(value));
    return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0;
  }

  function nearestPosition(x, y) {
    let best = 'top-left';
    let bestDistance = Infinity;
    for (const [position, [ax, ay]] of Object.entries(NAME_ANCHORS)) {
      const distance = (x - ax) ** 2 + (y - ay) ** 2;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = position;
      }
    }
    return best;
  }

  /* --------------------------------------------------------------- presets --- */

  function presetSwatch(style) {
    const m = style.message;
    if (m.gradient) {
      return `linear-gradient(${m.gradientAngle}deg, ${m.background}, ${m.background2})`;
    }
    if (m.backgroundOpacity < 10) return '#151827';
    return m.background;
  }

  function renderPresets() {
    const grid = $('presetGrid');
    grid.textContent = '';
    for (const preset of PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset';
      btn.dataset.preset = preset.key;
      btn.title = `Apply ${preset.label}`;

      const swatch = document.createElement('span');
      swatch.className = 'preset-swatch';
      swatch.style.background = presetSwatch(preset.style);
      swatch.style.setProperty('--preset-accent', preset.style.name.color);

      const dot = document.createElement('i');
      swatch.appendChild(dot);

      const label = document.createElement('span');
      label.className = 'preset-label';
      label.textContent = preset.label;

      btn.appendChild(swatch);
      btn.appendChild(label);
      grid.appendChild(btn);
    }
    updatePresetSelection();
  }

  function updatePresetSelection() {
    for (const btn of $('presetGrid').children) {
      btn.classList.toggle('active', btn.dataset.preset === activePreset);
    }
  }

  function markCustom() {
    if (activePreset !== 'custom') {
      activePreset = 'custom';
      updatePresetSelection();
    }
  }

  function applyPreset(key) {
    if (!state.config) return;
    const preset = PRESETS.find((item) => item.key === key);
    if (!preset) return;

    const current = state.config.overlay;
    const overlay = deepMerge(current, preset.style);
    overlay.preset = preset.key;
    overlay.maxMessages = current.maxMessages;
    overlay.messageLifetime = current.messageLifetime;
    overlay.showTimestamps = current.showTimestamps;
    overlay.showViewerCount = current.showViewerCount;
    overlay.events = current.events;

    state.config.overlay = overlay;
    activePreset = preset.key;
    fillAppearance(overlay);
    saveAppearance();
    toast(`${preset.label} preset applied`);
  }

  function resetStyle() {
    if (!state.config) return;
    const current = state.config.overlay;
    const overlay = deepMerge(BASE_STYLE, { preset: 'glass' });
    overlay.events = current.events;
    state.config.overlay = overlay;
    activePreset = 'glass';
    fillAppearance(overlay);
    saveAppearance();
    toast('Style reset to defaults');
  }

  /* ---------------------------------------------------------------- form --- */

  function fillConnections(config) {
    $('twitchChannels').value = config.twitch.channels.join(', ');
    $('tiktokUsernames').value = config.tiktok.usernames.map((u) => '@' + u).join(', ');
    updateKeyPlaceholder(config.tiktok.signApiKeySet);
  }

  function fillAppearance(o) {
    activePreset = o.preset || 'custom';
    namePosition = o.name.position || 'top-left';
    const anchor = NAME_ANCHORS[namePosition] || NAME_ANCHORS['top-left'];
    if (o.name.layout === 'free') {
      nameX = clampPercent(o.name.x);
      nameY = clampPercent(o.name.y);
    } else {
      nameX = anchor[0];
      nameY = anchor[1];
    }

    setSelect('fontFamily', o.fontFamily);
    setRange('fontSize', o.fontSize);
    setRange('maxMessages', o.maxMessages);
    setRange('messageLifetime', o.messageLifetime);
    syncLifetimeUI();
    setSelect('align', o.align);
    setSelect('direction', o.direction);
    setSelect('widthMode', o.widthMode);
    setRange('maxWidth', o.maxWidth);
    setRange('fixedWidth', o.width);
    setRange('stagePadding', o.stagePadding);
    setRange('gap', o.gap);
    setSelect('platformStyle', o.platformStyle);
    setCheck('showPlatform', o.showPlatform);
    setCheck('showTimestamps', o.showTimestamps);
    setCheck('showViewerCount', o.showViewerCount);

    const m = o.message;
    setColor('msgBg', m.background);
    setRange('msgBgOpacity', m.backgroundOpacity);
    setCheck('msgGradient', m.gradient);
    setColor('msgBg2', m.background2);
    setRange('msgAngle', m.gradientAngle);
    setColor('msgText', m.textColor);
    setColor('msgBorder', m.borderColor);
    setRange('msgBorderOpacity', m.borderOpacity);
    setRange('msgBorderWidth', m.borderWidth);
    setRange('msgRadius', m.radius);
    setRange('msgBlur', m.blur);
    setRange('msgPadX', m.paddingX);
    setRange('msgPadY', m.paddingY);
    setSelect('msgShadow', m.shadow);
    setColor('msgShadowColor', m.shadowColor);
    setRange('msgShadowOpacity', m.shadowOpacity);

    const n = o.name;
    setSelect('nameLayout', n.layout);
    setSelect('nameColorMode', n.colorMode);
    setColor('nameColor', n.color);
    setRange('nameTextOpacity', n.textOpacity);
    setRange('nameSize', n.size);
    setColor('nameBg', n.background);
    setRange('nameBgOpacity', n.backgroundOpacity);
    setColor('nameBorder', n.borderColor);
    setRange('nameBorderOpacity', n.borderOpacity);
    setRange('nameBorderWidth', n.borderWidth);
    setRange('nameRadius', n.radius);
    setRange('namePadX', n.paddingX);
    setRange('namePadY', n.paddingY);
    setSelect('nameWeight', n.weight);
    setRange('nameSpacing', n.letterSpacing);
    $('namePrefix').value = n.prefix || '';
    setCheck('nameUppercase', n.uppercase);
    setCheck('nameShowRoles', n.showRoles);

    const t = o.text;
    setRange('textSize', t.size);
    setSelect('textWeight', t.weight);
    setRange('textOpacity', t.opacity);
    setRange('textLineHeight', t.lineHeight);
    setSelect('textAlign', t.align);
    setSelect('textShadow', t.shadow);

    setSelect('animEnter', o.animation.enter);
    setSelect('animExit', o.animation.exit);
    setRange('animSpeed', o.animation.speed);

    for (const box of document.querySelectorAll('.ev-check')) {
      box.checked = Boolean(o.events && o.events[box.dataset.kind]);
    }

    updateRangeLabels();
    updateGradientRow();
    setLeverPosition(nameX, nameY);
    updateNameHint();
    updateNameColorState();
    updatePresetSelection();
  }

  function updateRangeLabels() {
    $('fontSizeVal').textContent = `${$('fontSize').value}px`;
    $('maxMessagesVal').textContent = $('maxMessages').value;
    syncLifetimeUI();
    $('maxWidthVal').textContent = `${$('maxWidth').value}px`;
    $('fixedWidthVal').textContent = `${$('fixedWidth').value}px`;
    $('stagePaddingVal').textContent = `${$('stagePadding').value}px`;
    $('gapVal').textContent = `${$('gap').value}px`;
    $('msgBgOpacityVal').textContent = `${$('msgBgOpacity').value}%`;
    $('msgAngleVal').textContent = `${$('msgAngle').value}°`;
    $('msgBorderOpacityVal').textContent = `${$('msgBorderOpacity').value}%`;
    $('msgBorderWidthVal').textContent = `${$('msgBorderWidth').value}px`;
    $('msgRadiusVal').textContent = `${$('msgRadius').value}px`;
    $('msgBlurVal').textContent = `${$('msgBlur').value}px`;
    $('msgPadXVal').textContent = `${$('msgPadX').value}px`;
    $('msgPadYVal').textContent = `${$('msgPadY').value}px`;
    $('msgShadowOpacityVal').textContent = `${$('msgShadowOpacity').value}%`;
    $('nameTextOpacityVal').textContent = `${$('nameTextOpacity').value}%`;
    $('nameSizeVal').textContent = `${$('nameSize').value}%`;
    $('nameBgOpacityVal').textContent = `${$('nameBgOpacity').value}%`;
    $('nameBorderOpacityVal').textContent = `${$('nameBorderOpacity').value}%`;
    $('nameBorderWidthVal').textContent = `${$('nameBorderWidth').value}px`;
    $('nameRadiusVal').textContent = `${$('nameRadius').value}px`;
    $('namePadXVal').textContent = `${$('namePadX').value}px`;
    $('namePadYVal').textContent = `${$('namePadY').value}px`;
    $('nameSpacingVal').textContent = `${(Number($('nameSpacing').value) / 100).toFixed(2)}em`;
    $('textSizeVal').textContent = `${$('textSize').value}%`;
    $('textOpacityVal').textContent = `${$('textOpacity').value}%`;
    $('textLineHeightVal').textContent = `${$('textLineHeight').value}%`;
    $('animSpeedVal').textContent = `${$('animSpeed').value}ms`;
  }

  function updateKeyPlaceholder(hasKey) {
    const input = $('signApiKey');
    input.placeholder = hasKey
      ? 'Saved key — type to replace'
      : 'Only needed if TikTok rate-limits you';
  }

  function updateGradientRow() {
    $('gradientRow').hidden = !$('msgGradient').checked;
  }

  function updateNameHint() {
    const layout = $('nameLayout').value;
    const lever = $('nameLever');

    lever.setAttribute('aria-disabled', 'false');
    lever.tabIndex = 0;
    $('nameX').disabled = false;
    $('nameY').disabled = false;
    $('namePosCenter').disabled = false;

    if (layout === 'inline') {
      $('namePositionHint').textContent = 'Inline has no separate name box. Drag the lever or use a quick anchor to switch to free placement.';
    } else if (layout === 'free') {
      $('namePositionHint').textContent = 'Free placement — drag the lever, use the sliders, or tap a quick anchor.';
    } else {
      $('namePositionHint').textContent = 'Quick anchors keep this layout. Drag the lever for continuous free placement.';
    }

    for (const btn of document.querySelectorAll('.pos-btn')) {
      btn.disabled = false;
    }
  }

  function updateNameColorState() {
    $('nameColor').disabled = $('nameColorMode').value !== 'custom';
  }

  function updatePositionButtons() {
    for (const btn of document.querySelectorAll('.pos-btn')) {
      const anchor = NAME_ANCHORS[btn.dataset.pos];
      btn.classList.toggle('active', Boolean(anchor) && anchor[0] === nameX && anchor[1] === nameY);
    }
  }

  function setLeverPosition(x, y, options) {
    const opts = options || {};
    nameX = clampPercent(x);
    nameY = clampPercent(y);

    const pad = $('nameLever');
    pad.style.setProperty('--lever-x', nameX);
    pad.style.setProperty('--lever-y', nameY);
    pad.setAttribute('aria-valuenow', String(nameX));
    pad.setAttribute('aria-valuetext', `X ${nameX} percent, Y ${nameY} percent`);

    $('nameX').value = String(nameX);
    $('nameY').value = String(nameY);
    $('nameXVal').textContent = `${nameX}%`;
    $('nameYVal').textContent = `${nameY}%`;
    updatePositionButtons();

    if (opts.free && $('nameLayout').value !== 'free') {
      $('nameLayout').value = 'free';
      updateNameHint();
    }
  }

  function collectAppearance() {
    const events = {};
    for (const box of document.querySelectorAll('.ev-check')) {
      events[box.dataset.kind] = box.checked;
    }

    return {
      preset: activePreset,
      fontFamily: $('fontFamily').value,
      fontSize: num('fontSize'),
      maxMessages: num('maxMessages'),
      messageLifetime: num('messageLifetime'),
      showPlatform: $('showPlatform').checked,
      platformStyle: $('platformStyle').value,
      showTimestamps: $('showTimestamps').checked,
      showViewerCount: $('showViewerCount').checked,
      align: $('align').value,
      direction: $('direction').value,
      stagePadding: num('stagePadding'),
      gap: num('gap'),
      widthMode: $('widthMode').value,
      maxWidth: num('maxWidth'),
      width: num('fixedWidth'),
      message: {
        background: $('msgBg').value,
        backgroundOpacity: num('msgBgOpacity'),
        gradient: $('msgGradient').checked,
        background2: $('msgBg2').value,
        gradientAngle: num('msgAngle'),
        textColor: $('msgText').value,
        textOpacity: 100,
        borderColor: $('msgBorder').value,
        borderOpacity: num('msgBorderOpacity'),
        borderWidth: num('msgBorderWidth'),
        radius: num('msgRadius'),
        paddingX: num('msgPadX'),
        paddingY: num('msgPadY'),
        blur: num('msgBlur'),
        shadow: $('msgShadow').value,
        shadowColor: $('msgShadowColor').value,
        shadowOpacity: num('msgShadowOpacity')
      },
      name: {
        layout: $('nameLayout').value,
        position: namePosition,
        x: nameX,
        y: nameY,
        colorMode: $('nameColorMode').value,
        color: $('nameColor').value,
        textOpacity: num('nameTextOpacity'),
        background: $('nameBg').value,
        backgroundOpacity: num('nameBgOpacity'),
        borderColor: $('nameBorder').value,
        borderOpacity: num('nameBorderOpacity'),
        borderWidth: num('nameBorderWidth'),
        radius: num('nameRadius'),
        paddingX: num('namePadX'),
        paddingY: num('namePadY'),
        size: num('nameSize'),
        weight: Number($('nameWeight').value),
        letterSpacing: num('nameSpacing'),
        uppercase: $('nameUppercase').checked,
        prefix: $('namePrefix').value,
        showRoles: $('nameShowRoles').checked
      },
      text: {
        size: num('textSize'),
        weight: Number($('textWeight').value),
        opacity: num('textOpacity'),
        lineHeight: num('textLineHeight'),
        align: $('textAlign').value,
        shadow: $('textShadow').value
      },
      animation: {
        enter: $('animEnter').value,
        exit: $('animExit').value,
        speed: num('animSpeed')
      },
      events
    };
  }

  function scheduleStyleSave(markStyle) {
    if (markStyle !== false) markCustom();
    $('styleState').textContent = 'Saving…';
    clearTimeout(styleTimer);
    styleTimer = setTimeout(saveAppearance, 320);
  }

  async function saveAppearance() {
    try {
      const data = await post('/api/config', { overlay: collectAppearance() });
      state.config = data.config;
      activePreset = data.config.overlay.preset;
      updatePresetSelection();
      $('styleState').textContent = 'Saved';
      setTimeout(() => {
        if ($('styleState').textContent === 'Saved') $('styleState').textContent = 'Auto-saves';
      }, 1200);
    } catch (err) {
      $('styleState').textContent = 'Error';
      toast(err.message, true);
    }
  }

  async function saveConnections() {
    const button = $('saveConnections');
    button.disabled = true;
    $('connState').textContent = 'Saving…';

    const payload = {
      twitch: { channels: splitList($('twitchChannels').value) },
      tiktok: { usernames: splitList($('tiktokUsernames').value) }
    };

    if (keyCleared) {
      payload.tiktok.signApiKey = null;
    } else {
      const key = $('signApiKey').value.trim();
      if (key) payload.tiktok.signApiKey = key;
    }

    try {
      const data = await post('/api/config', payload);
      state.config = data.config;
      savedConnections = {
        channels: data.config.twitch.channels.slice(),
        usernames: data.config.tiktok.usernames.slice(),
        signApiKeySet: data.config.tiktok.signApiKeySet
      };
      keyCleared = false;
      $('signApiKey').value = '';
      updateKeyPlaceholder(data.config.tiktok.signApiKeySet);
      $('twitchChannels').value = data.config.twitch.channels.join(', ');
      $('tiktokUsernames').value = data.config.tiktok.usernames.map((u) => '@' + u).join(', ');
      flash($('connState'), 'Saved', true);
      renderStatus(state.status);
      toast('Connections saved — connecting now');
    } catch (err) {
      $('connState').textContent = '';
      toast(err.message, true);
    } finally {
      button.disabled = false;
    }
  }

  /* -------------------------------------------------------------- status --- */

  function setPill(el, label, stateName, detail) {
    el.dataset.state = stateName || 'idle';
    const span = el.querySelector('span');
    if (span) span.textContent = label;
    el.title = detail || '';
  }

  function overallTikTokState() {
    const names = savedConnections.usernames;
    if (!names.length) return 'idle';
    const states = names.map((name) => (state.status.tiktok[name] || {}).state || 'idle');
    if (states.includes('connected')) return 'connected';
    if (states.includes('connecting') || states.includes('reconnecting')) return 'connecting';
    if (states.includes('error')) return 'error';
    if (states.includes('offline')) return 'offline';
    return 'disconnected';
  }

  function statusRow(name, stateName, detail) {
    const row = document.createElement('div');
    row.className = 'status-row';
    row.dataset.state = stateName || 'idle';

    const dot = document.createElement('i');
    dot.className = 'dot';
    row.appendChild(dot);

    const main = document.createElement('div');
    main.className = 'status-main';

    const title = document.createElement('div');
    title.className = 'status-name';
    title.textContent = name;
    main.appendChild(title);

    if (detail) {
      const sub = document.createElement('div');
      sub.className = 'status-detail';
      sub.textContent = detail;
      main.appendChild(sub);
    }

    row.appendChild(main);

    const badge = document.createElement('span');
    badge.className = 'status-badge';
    badge.textContent = stateLabel(stateName);
    row.appendChild(badge);

    return row;
  }

  function renderStatus(status) {
    const twitchState = (status && status.twitch) || { state: 'idle', detail: '' };
    const twitchChannels = savedConnections.channels;
    const twitchName = twitchChannels.length
      ? twitchChannels.map((c) => '#' + c).join(', ')
      : 'Twitch chat';
    const twitchDetail = twitchChannels.length
      ? twitchState.detail
      : 'Add a channel above';

    setPill($('twitchPill'), `Twitch · ${stateLabel(twitchState.state)}`, twitchState.state, twitchDetail);

    const ttState = overallTikTokState();
    setPill($('tiktokPill'), `TikTok · ${stateLabel(ttState)}`, ttState, '');

    const list = $('statusList');
    list.textContent = '';

    list.appendChild(
      statusRow(
        twitchName,
        twitchChannels.length ? twitchState.state : 'disconnected',
        twitchDetail
      )
    );

    const tiktokStatuses = (status && status.tiktok) || {};
    if (!savedConnections.usernames.length) {
      list.appendChild(statusRow('TikTok chat', 'disconnected', 'Add a username above'));
    } else {
      for (const name of savedConnections.usernames) {
        const entry = tiktokStatuses[name] || { state: 'idle', detail: '' };
        list.appendChild(statusRow('@' + name, entry.state, entry.detail));
      }
    }
  }

  function renderViewers(viewers) {
    const tiktok = (viewers && viewers.tiktok) || {};
    const total = Object.values(tiktok).reduce((sum, value) => sum + (Number(value) || 0), 0);
    $('viewerLine').textContent = total > 0
      ? `${total.toLocaleString('en-US')} TikTok viewers`
      : '';
  }

  /* ---------------------------------------------------------------- files --- */

  function exportStyle() {
    if (!state.config) return;
    const payload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      overlay: collectAppearance()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'chat-overlay-style.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Style exported');
  }

  async function importStyleFile(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const overlay = data && data.overlay && typeof data.overlay === 'object' ? data.overlay : data;
      if (!overlay || typeof overlay !== 'object') throw new Error('No overlay style found in that file');
      const result = await post('/api/config', { overlay });
      state.config = result.config;
      fillAppearance(result.config.overlay);
      toast('Style imported');
    } catch (err) {
      toast(err.message, true);
    }
  }

  /* ----------------------------------------------------------------- ws --- */

  function connectWS() {
    const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
    try {
      ws = new WebSocket(`${protocol}://${location.host}/ws`);
    } catch (_) {
      setTimeout(connectWS, 2000);
      return;
    }

    ws.onmessage = (event) => {
      let payload;
      try {
        payload = JSON.parse(event.data);
      } catch (_) {
        return;
      }

      if (payload.type === 'hello' || payload.type === 'config') {
        state.config = payload.config || state.config;
        if (payload.type === 'hello') {
          state.status = payload.status || state.status;
          state.viewers = payload.viewers || state.viewers;
          renderStatus(state.status);
          renderViewers(state.viewers);
        }
      } else if (payload.type === 'status') {
        state.status = payload.status || state.status;
        renderStatus(state.status);
      } else if (payload.type === 'viewers') {
        state.viewers = payload.viewers || state.viewers;
        renderViewers(state.viewers);
      }
    };

    ws.onclose = () => setTimeout(connectWS, 1500);
    ws.onerror = () => {
      try {
        ws.close();
      } catch (_) {
        /* ignore */
      }
    };
  }

  /* ---------------------------------------------------------------- boot --- */

  async function boot() {
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      state = data;
      savedConnections = {
        channels: (data.config.twitch.channels || []).slice(),
        usernames: (data.config.tiktok.usernames || []).slice(),
        signApiKeySet: Boolean(data.config.tiktok.signApiKeySet)
      };

      fillConnections(data.config);
      fillAppearance(data.config.overlay);
      renderStatus(data.status);
      renderViewers(data.viewers);
      $('obsUrl').textContent = `http://127.0.0.1:${data.port}/overlay`;
      connectWS();
    } catch (err) {
      toast('Cannot reach the overlay server. Is start.bat running?', true);
      setTimeout(boot, 2500);
    }
  }

  function bindLever() {
    const pad = $('nameLever');
    let dragging = false;

    const apply = (clientX, clientY) => {
      const rect = pad.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = ((clientX - rect.left) / rect.width) * 100;
      const y = ((clientY - rect.top) / rect.height) * 100;
      setLeverPosition(x, y, { free: true });
      namePosition = nearestPosition(nameX, nameY);
      scheduleStyleSave();
    };

    pad.addEventListener('pointerdown', (event) => {
      if (pad.getAttribute('aria-disabled') === 'true') return;
      dragging = true;
      try {
        pad.setPointerCapture(event.pointerId);
      } catch (_) {
        /* ignore */
      }
      apply(event.clientX, event.clientY);
      event.preventDefault();
    });

    pad.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      apply(event.clientX, event.clientY);
    });

    const stop = (event) => {
      if (!dragging) return;
      dragging = false;
      try {
        pad.releasePointerCapture(event.pointerId);
      } catch (_) {
        /* ignore */
      }
    };
    pad.addEventListener('pointerup', stop);
    pad.addEventListener('pointercancel', stop);

    pad.addEventListener('keydown', (event) => {
      if (pad.getAttribute('aria-disabled') === 'true') return;
      const step = event.shiftKey ? 10 : 2;
      let x = nameX;
      let y = nameY;
      switch (event.key) {
        case 'ArrowLeft': x -= step; break;
        case 'ArrowRight': x += step; break;
        case 'ArrowUp': y -= step; break;
        case 'ArrowDown': y += step; break;
        case 'Home': x = 50; y = 50; break;
        case 'End': x = 0; y = 100; break;
        default: return;
      }
      event.preventDefault();
      setLeverPosition(x, y, { free: true });
      namePosition = nearestPosition(nameX, nameY);
      scheduleStyleSave();
    });
  }

  function bind() {
    $('connState').dataset.default = '';

    $('saveConnections').addEventListener('click', saveConnections);

    $('presetGrid').addEventListener('click', (event) => {
      const btn = event.target.closest('.preset');
      if (btn) applyPreset(btn.dataset.preset);
    });

    $('resetStyle').addEventListener('click', resetStyle);
    $('exportStyle').addEventListener('click', exportStyle);
    $('importStyle').addEventListener('click', () => $('importFile').click());
    $('importFile').addEventListener('change', async (event) => {
      const file = event.target.files && event.target.files[0];
      await importStyleFile(file);
      event.target.value = '';
    });

    for (const id of RANGE_IDS) {
      $(id).addEventListener('input', () => {
        updateRangeLabels();
        scheduleStyleSave();
      });
    }

    for (const id of COLOR_IDS) {
      $(id).addEventListener('input', () => scheduleStyleSave());
    }

    for (const id of SELECT_IDS) {
      $(id).addEventListener('change', () => {
        if (id === 'nameLayout') {
          updateNameHint();
          if ($('nameLayout').value !== 'free') {
            namePosition = nearestPosition(nameX, nameY);
            const [x, y] = NAME_ANCHORS[namePosition];
            setLeverPosition(x, y);
          }
        }
        if (id === 'nameColorMode') updateNameColorState();
        scheduleStyleSave();
      });
    }

    for (const id of CHECK_IDS) {
      $(id).addEventListener('change', () => {
        if (id === 'msgGradient') updateGradientRow();
        scheduleStyleSave();
      });
    }

    $('messagesForever').addEventListener('change', (event) => {
      const slider = $('messageLifetime');
      if (event.target.checked) {
        const current = Number(slider.value);
        if (Number.isFinite(current) && current > 0) lastLifetime = current;
        slider.value = '0';
      } else {
        slider.value = String(lastLifetime > 0 ? lastLifetime : 20);
      }
      syncLifetimeUI();
      scheduleStyleSave();
    });

    for (const box of document.querySelectorAll('.ev-check')) {
      box.addEventListener('change', () => scheduleStyleSave(false));
    }

    for (const btn of document.querySelectorAll('.pos-btn')) {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        namePosition = btn.dataset.pos;
        const [x, y] = NAME_ANCHORS[namePosition];
        const switchToFree = $('nameLayout').value === 'inline';
        setLeverPosition(x, y, switchToFree ? { free: true } : undefined);
        scheduleStyleSave();
      });
    }

    $('namePrefix').addEventListener('input', () => scheduleStyleSave());

    for (const id of ['nameX', 'nameY']) {
      $(id).addEventListener('input', () => {
        setLeverPosition(num('nameX'), num('nameY'), { free: true });
        namePosition = nearestPosition(nameX, nameY);
        scheduleStyleSave();
      });
    }

    bindLever();

    $('namePosCenter').addEventListener('click', () => {
      namePosition = 'middle-center';
      setLeverPosition(50, 50, { free: true });
      scheduleStyleSave();
    });

    $('signApiKey').addEventListener('input', () => {
      keyCleared = false;
    });

    $('clearKeyBtn').addEventListener('click', () => {
      $('signApiKey').value = '';
      keyCleared = true;
      toast('Saved key will be removed when you click Save');
    });

    $('testTwitch').addEventListener('click', async () => {
      try {
        await post('/api/test', { platform: 'twitch' });
        toast('Test Twitch message sent');
      } catch (err) {
        toast(err.message, true);
      }
    });

    $('testTiktok').addEventListener('click', async () => {
      try {
        await post('/api/test', { platform: 'tiktok' });
        toast('Test TikTok message sent');
      } catch (err) {
        toast(err.message, true);
      }
    });

    $('clearOverlay').addEventListener('click', async () => {
      try {
        await post('/api/clear', {});
        toast('Overlay cleared');
      } catch (err) {
        toast(err.message, true);
      }
    });

    $('copyObs').addEventListener('click', async () => {
      const url = $('obsUrl').textContent.trim();
      try {
        await navigator.clipboard.writeText(url);
        toast('OBS URL copied');
      } catch (_) {
        const area = document.createElement('textarea');
        area.value = url;
        document.body.appendChild(area);
        area.select();
        try {
          document.execCommand('copy');
          toast('OBS URL copied');
        } catch (err) {
          toast('Copy failed — select the URL manually', true);
        }
        area.remove();
      }
    });

    document.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        saveConnections();
      }
    });
  }

  renderPresets();
  bind();
  boot();
})();
