(function () {
  'use strict';

  const params = new URLSearchParams(location.search);
  const demoMode = params.get('demo') === '1';

  function notifyParent(type) {
    if (window.parent === window) return;
    try {
      window.parent.postMessage({ source: 'stream-chat-overlay', type }, '*');
    } catch (_) {
      /* ignore */
    }
  }

  if (params.get('preview') === '1') document.body.classList.add('preview-mode');

  const stage = document.getElementById('stage');
  const feed = document.getElementById('feed');
  const viewerEl = document.getElementById('viewer');
  const viewerCountEl = document.getElementById('viewerCount');

  const FONT_STACKS = {
    system: '"Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif',
    inter: '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif',
    poppins: '"Poppins", "Segoe UI", system-ui, sans-serif',
    montserrat: '"Montserrat", "Segoe UI", system-ui, sans-serif',
    oswald: '"Oswald", "Arial Narrow", sans-serif',
    bebas: '"Bebas Neue", "Oswald", Impact, sans-serif',
    space: '"Space Grotesk", "Segoe UI", system-ui, sans-serif',
    rubik: '"Rubik", "Segoe UI", system-ui, sans-serif',
    jetbrains: '"JetBrains Mono", Consolas, "Cascadia Mono", monospace',
    pressstart: '"Press Start 2P", "JetBrains Mono", monospace',
    caveat: '"Caveat", "Segoe Script", cursive',
    barlow: '"Barlow Condensed", "Arial Narrow", sans-serif',
    archivo: '"Archivo Black", Impact, sans-serif',
    nunito: '"Nunito", "Segoe UI", system-ui, sans-serif',
    lobster: '"Lobster", "Brush Script MT", cursive',
    serif: 'Georgia, "Times New Roman", serif'
  };

  const EVENT_ICONS = {
    follow: '\u2605',
    gift: '\uD83C\uDF81',
    subscribe: '\uD83D\uDC9C',
    raid: '\u2694\uFE0F',
    cheer: '\uD83D\uDC8E',
    like: '\u2764\uFE0F',
    share: '\uD83D\uDD01',
    member: '\uD83D\uDC4B'
  };

  const timers = new WeakMap();

  let config = null;
  let lastViewers = { tiktok: {} };
  let seeded = false;

  /* ----------------------------------------------------------- rendering --- */

  function normalizeHex(value) {
    if (typeof value !== 'string') return null;
    let hex = value.trim().toLowerCase();
    if (/^#[0-9a-f]{3}$/.test(hex)) {
      hex = `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`;
    }
    return /^#[0-9a-f]{6}$/.test(hex) ? hex : null;
  }

  function rgba(hex, opacity) {
    const color = normalizeHex(hex) || '#000000';
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);
    const alpha = Math.max(0, Math.min(100, Number(opacity) || 0)) / 100;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function applyConfig(next) {
    if (!next) return;
    const previous = config ? config.overlay : null;
    config = next.overlay ? next : { overlay: next };
    const o = config.overlay;

    stage.className = [
      `align-${o.align}`,
      `dir-${o.direction}`,
      `width-${o.widthMode}`,
      `platform-${o.platformStyle}`,
      `names-${o.name.layout}`,
      `name-pos-${o.name.position}`,
      `name-color-${o.name.colorMode}`,
      `text-align-${o.text.align}`,
      `text-shadow-${o.text.shadow}`,
      `enter-${o.animation.enter}`,
      `exit-${o.animation.exit}`
    ].join(' ');

    stage.classList.toggle('hide-platform', !o.showPlatform);
    stage.classList.toggle('hide-time', !o.showTimestamps);
    stage.classList.toggle('hide-roles', !o.name.showRoles);
    stage.classList.toggle('name-uppercase', Boolean(o.name.uppercase));
    stage.classList.toggle('name-free-top', o.name.layout === 'free' && o.name.y < 50);
    stage.classList.toggle('name-free-bottom', o.name.layout === 'free' && o.name.y >= 50);

    stage.style.fontFamily = FONT_STACKS[o.fontFamily] || FONT_STACKS.system;
    stage.style.setProperty('--fs', `${o.fontSize}px`);
    stage.style.setProperty('--gap', `${o.gap}px`);
    stage.style.setProperty('--stage-pad', `${o.stagePadding}px`);
    stage.style.setProperty('--msg-max-width', `${o.maxWidth}px`);
    stage.style.setProperty('--msg-fixed-width', `${o.width}px`);

    const m = o.message;
    stage.style.setProperty('--msg-bg', m.gradient ? 'transparent' : rgba(m.background, m.backgroundOpacity));
    stage.style.setProperty(
      '--msg-gradient',
      m.gradient
        ? `linear-gradient(${m.gradientAngle}deg, ${rgba(m.background, m.backgroundOpacity)}, ${rgba(m.background2, m.backgroundOpacity)})`
        : 'none'
    );
    stage.style.setProperty('--msg-text', rgba(m.textColor, m.textOpacity));
    stage.style.setProperty('--msg-border', rgba(m.borderColor, m.borderOpacity));
    stage.style.setProperty('--msg-border-width', `${m.borderWidth}px`);
    stage.style.setProperty('--msg-radius', `${m.radius}px`);
    stage.style.setProperty('--msg-pad-x', `${m.paddingX}px`);
    stage.style.setProperty('--msg-pad-y', `${m.paddingY}px`);
    stage.style.setProperty('--msg-blur', `${m.blur}px`);

    let shadow = 'none';
    if (m.shadow === 'soft') {
      shadow = `0 5px 18px ${rgba(m.shadowColor, m.shadowOpacity)}`;
    } else if (m.shadow === 'glow') {
      shadow = `0 0 18px ${rgba(m.shadowColor, m.shadowOpacity)}, 0 0 40px ${rgba(m.shadowColor, m.shadowOpacity * 0.55)}`;
    } else if (m.shadow === 'hard') {
      shadow = `5px 5px 0 ${rgba(m.shadowColor, m.shadowOpacity)}`;
    }
    stage.style.setProperty('--msg-shadow', shadow);

    const n = o.name;
    stage.style.setProperty('--name-color', n.color);
    stage.style.setProperty('--name-x', Number.isFinite(Number(n.x)) ? Number(n.x) : 0);
    stage.style.setProperty('--name-y', Number.isFinite(Number(n.y)) ? Number(n.y) : 0);
    stage.style.setProperty('--name-text-opacity', n.textOpacity / 100);
    stage.style.setProperty('--name-bg', rgba(n.background, n.backgroundOpacity));
    stage.style.setProperty('--name-border', rgba(n.borderColor, n.borderOpacity));
    stage.style.setProperty('--name-border-width', `${n.borderWidth}px`);
    stage.style.setProperty('--name-radius', `${n.radius}px`);
    stage.style.setProperty('--name-pad-x', `${n.paddingX}px`);
    stage.style.setProperty('--name-pad-y', `${n.paddingY}px`);
    stage.style.setProperty('--name-size', n.size / 100);
    stage.style.setProperty('--name-weight', n.weight);
    stage.style.setProperty('--name-spacing', n.letterSpacing);

    stage.style.setProperty('--text-size', o.text.size / 100);
    stage.style.setProperty('--text-weight', o.text.weight);
    stage.style.setProperty('--text-opacity', o.text.opacity / 100);
    stage.style.setProperty('--text-line-height', o.text.lineHeight / 100);
    stage.style.setProperty('--anim-speed', `${o.animation.speed}ms`);

    viewerEl.classList.toggle('hidden', !o.showViewerCount || totalViewers() <= 0);

    trim();

    if (previous && previous.messageLifetime !== o.messageLifetime) {
      for (const row of feed.children) {
        clearTimer(row);
        scheduleRemoval(row);
      }
    }
  }

  function totalViewers() {
    const tiktok = (lastViewers && lastViewers.tiktok) || {};
    return Object.values(tiktok).reduce((sum, value) => sum + (Number(value) || 0), 0);
  }

  function setViewers(viewers) {
    lastViewers = viewers && typeof viewers === 'object' ? viewers : { tiktok: {} };
    const total = totalViewers();
    viewerCountEl.textContent = total.toLocaleString('en-US');
    viewerEl.classList.toggle('hidden', !config || !config.overlay.showViewerCount || total <= 0);
  }

  function isTrustedImage(url) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:') return false;
      const host = parsed.hostname.toLowerCase();
      return [
        'jtvnw.net',
        'tiktokcdn.com',
        'tiktokcdn-us.com',
        'tiktokcdn-eu.com',
        'ibytedtos.com',
        'byteoversea.com'
      ].some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
    } catch (_) {
      return false;
    }
  }

  function renderSegments(container, segments, fallbackText) {
    if (!Array.isArray(segments) || !segments.length) {
      container.textContent = fallbackText || '';
      return;
    }

    for (const segment of segments) {
      if (segment.type === 'emote' && /^\d+$/.test(String(segment.id))) {
        const img = document.createElement('img');
        img.className = 'emote';
        img.src = `https://static-cdn.jtvnw.net/emoticons/v2/${segment.id}/default/dark/2.0`;
        img.alt = segment.name || '';
        img.loading = 'lazy';
        img.decoding = 'async';
        container.appendChild(img);
      } else if (segment.type === 'image' && isTrustedImage(segment.url)) {
        const img = document.createElement('img');
        img.className = 'emote';
        img.src = segment.url;
        img.alt = segment.alt || '';
        img.loading = 'lazy';
        img.decoding = 'async';
        container.appendChild(img);
      } else {
        container.appendChild(document.createTextNode(segment.text || ''));
      }
    }
  }

  function formatTime(ts) {
    try {
      return new Date(ts || Date.now()).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (_) {
      return '';
    }
  }

  // TikTok replays recent chat on every reconnect. Skip ids we've already shown
  // so reconnects don't duplicate messages in the overlay.
  const seenMessageIds = new Set();
  const seenMessageOrder = [];

  function isDuplicateMessage(id) {
    if (!id) return false;
    if (seenMessageIds.has(id)) return true;
    seenMessageIds.add(id);
    seenMessageOrder.push(id);
    if (seenMessageOrder.length > 600) {
      seenMessageIds.delete(seenMessageOrder.shift());
    }
    return false;
  }

  function addChat(message) {
    if (!message || !config) return;
    if (isDuplicateMessage(message.id)) return;

    const row = document.createElement('div');
    row.className = 'msg';
    row.dataset.id = message.id || '';
    row.dataset.platform = message.platform || 'twitch';
    row.dataset.channel = message.channel || '';
    row.dataset.user = (message.user && message.user.name) || '';

    const chip = document.createElement('div');
    chip.className = 'platform';
    chip.textContent = message.platform === 'tiktok' ? 'TT' : 'T';
    chip.title = message.platform === 'tiktok' ? 'TikTok' : 'Twitch';
    row.appendChild(chip);

    const body = document.createElement('div');
    body.className = 'body';

    const nameWrap = document.createElement('div');
    nameWrap.className = 'name-wrap';

    const user = document.createElement('span');
    user.className = 'name';
    if (config.overlay.name.prefix) {
      const prefix = document.createElement('span');
      prefix.className = 'name-prefix';
      prefix.textContent = config.overlay.name.prefix;
      user.appendChild(prefix);
    }
    user.appendChild(document.createTextNode(
      (message.user && (message.user.displayName || message.user.name)) || 'unknown'
    ));
    const color = normalizeHex(message.user && message.user.color);
    if (color) row.style.setProperty('--user-color', color);
    nameWrap.appendChild(user);

    const roles = Array.isArray(message.user && message.user.roles) ? message.user.roles.slice(0, 2) : [];
    if (roles.length) {
      const roleWrap = document.createElement('span');
      roleWrap.className = 'roles';
      for (const role of roles) {
        const tag = document.createElement('span');
        tag.className = 'role';
        tag.textContent = String(role).slice(0, 8);
        roleWrap.appendChild(tag);
      }
      nameWrap.appendChild(roleWrap);
    }

    const textWrap = document.createElement('div');
    textWrap.className = 'text-wrap';

    const text = document.createElement('span');
    text.className = 'text';
    renderSegments(text, message.segments, message.text);
    textWrap.appendChild(text);

    const time = document.createElement('span');
    time.className = 'time';
    time.textContent = formatTime(message.ts);
    textWrap.appendChild(time);

    body.appendChild(nameWrap);
    body.appendChild(textWrap);
    row.appendChild(body);
    feed.appendChild(row);
    scheduleRemoval(row);
    trim();
  }

  function addEvent(event) {
    if (!event || !config) return;
    const enabled = config.overlay.events && config.overlay.events[event.kind];
    if (!enabled) return;

    const row = document.createElement('div');
    row.className = 'msg event';
    row.dataset.id = event.id || '';
    row.dataset.platform = event.platform || 'tiktok';
    row.dataset.channel = event.channel || '';
    row.dataset.kind = event.kind || '';

    const icon = document.createElement('span');
    icon.className = 'event-icon';
    icon.textContent = EVENT_ICONS[event.kind] || '\u2726';
    row.appendChild(icon);

    const text = document.createElement('span');
    text.className = 'event-text';
    text.textContent = event.text || '';
    row.appendChild(text);

    feed.appendChild(row);
    scheduleRemoval(row);
    trim();
  }

  function clearTimer(row) {
    const timer = timers.get(row);
    if (timer) {
      clearTimeout(timer);
      timers.delete(row);
    }
  }

  function removeRow(row, animate) {
    clearTimer(row);
    if (!row || !row.isConnected) return;
    const animation = config ? config.overlay.animation : { exit: 'fade', speed: 260 };
    if (animate && animation.exit !== 'none') {
      row.classList.add('leaving');
      setTimeout(() => row.remove(), Number(animation.speed) + 80);
    } else {
      row.remove();
    }
  }

  function scheduleRemoval(row) {
    if (!config) return;
    const lifetime = Number(config.overlay.messageLifetime);
    if (!Number.isFinite(lifetime) || lifetime <= 0) return;
    const timer = setTimeout(() => removeRow(row, true), lifetime * 1000);
    timers.set(row, timer);
  }

  function trim() {
    if (!config) return;
    const max = Number(config.overlay.maxMessages) || 8;
    const rows = [...feed.querySelectorAll('.msg:not(.leaving)')];
    const excess = rows.length - max;
    for (let i = 0; i < excess; i += 1) removeRow(rows[i], true);
  }

  function clearMessages(platform) {
    for (const row of [...feed.children]) {
      if (platform && row.dataset.platform !== platform) continue;
      removeRow(row, true);
    }
  }

  function removeMessage(id) {
    for (const row of [...feed.children]) {
      if (row.dataset.id === id) {
        removeRow(row, true);
        return;
      }
    }
  }

  function clearUser(payload) {
    const user = String(payload.user || '').toLowerCase();
    for (const row of [...feed.children]) {
      if (row.dataset.platform !== payload.platform) continue;
      if (payload.channel && row.dataset.channel !== payload.channel) continue;
      if (row.dataset.user.toLowerCase() === user) removeRow(row, true);
    }
  }

  /* ---------------------------------------------------------------- demo --- */

  function seedDemo() {
    if (seeded) return;
    seeded = true;

    const base = Date.now();
    const samples = [
      {
        delay: 150,
        type: 'chat',
        data: {
          id: 'demo-1',
          platform: 'twitch',
          channel: 'demo',
          user: { name: 'pixelpanda', displayName: 'PixelPanda', color: '#ff7ac6', roles: ['SUB'] },
          segments: [
            { type: 'text', text: 'overlay looks clean ' },
            { type: 'emote', id: '25', name: 'Kappa' }
          ],
          ts: base
        }
      },
      {
        delay: 700,
        type: 'chat',
        data: {
          id: 'demo-2',
          platform: 'tiktok',
          channel: 'demo',
          user: { name: 'luna.live', displayName: 'Luna \uD83C\uDF19', color: null, roles: [] },
          segments: [{ type: 'text', text: 'love the vibes over here!' }],
          ts: base + 1
        }
      },
      {
        delay: 1200,
        type: 'event',
        data: {
          id: 'demo-3',
          platform: 'tiktok',
          channel: 'demo',
          kind: 'follow',
          text: 'Kai followed'
        }
      },
      {
        delay: 1800,
        type: 'event',
        data: {
          id: 'demo-5',
          platform: 'tiktok',
          channel: 'demo',
          kind: 'gift',
          text: 'minty sent Rose x3'
        }
      }
    ];

    for (const sample of samples) {
      setTimeout(() => {
        if (sample.type === 'chat') addChat(sample.data);
        else addEvent(sample.data);
      }, sample.delay);
    }
  }

  /* ------------------------------------------------------------ transport --- */

  function handle(payload) {
    switch (payload.type) {
      case 'hello':
        applyConfig(payload.config);
        setViewers(payload.viewers);
        if (demoMode) seedDemo();
        break;

      case 'config':
        applyConfig(payload.config);
        break;

      case 'chat':
        addChat(payload.message);
        break;

      case 'event':
        addEvent(payload.event);
        break;

      case 'viewers':
        setViewers(payload.viewers);
        break;

      case 'remove':
        removeMessage(payload.id);
        break;

      case 'clearUser':
        clearUser(payload);
        break;

      case 'clear':
        clearMessages(payload.platform);
        break;

      default:
        break;
    }
  }

  let reconnectTimer = null;

  function connect() {
    clearTimeout(reconnectTimer);
    const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
    let socket;
    try {
      socket = new WebSocket(`${protocol}://${location.host}/ws`);
    } catch (_) {
      reconnectTimer = setTimeout(connect, 2500);
      return;
    }

    socket.onmessage = (event) => {
      let payload;
      try {
        payload = JSON.parse(event.data);
      } catch (_) {
        return;
      }
      handle(payload);
    };

    socket.onopen = () => {
      notifyParent('online');
    };

    socket.onclose = () => {
      notifyParent('offline');
      reconnectTimer = setTimeout(connect, 2500);
    };

    socket.onerror = () => {
      try {
        socket.close();
      } catch (_) {
        /* ignore */
      }
    };
  }

  connect();
  notifyParent('ready');
})();
