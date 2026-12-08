'use strict';

const { EventEmitter } = require('events');
const {
  TikTokLiveConnection,
  WebcastEvent,
  ControlEvent
} = require('tiktok-live-connector');

const RETRY_MIN = 10000;
const RETRY_MAX = 120000;
const OFFLINE_RETRY = 60000;

// Gift IDs map to names through Euler Stream's catalog endpoint, which is free
// and does not count against connection rate limits. Cache results per process.
const GIFT_NAME_CACHE = new Map();

async function lookupGiftName(giftId) {
  const id = giftId == null ? '' : String(giftId);
  if (!id || id === '0' || id === 'undefined') return '';
  if (GIFT_NAME_CACHE.has(id)) return GIFT_NAME_CACHE.get(id);
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`https://tiktok.eulerstream.com/webcast/gifts/catalog/${encodeURIComponent(id)}`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) return '';
    const body = await res.json();
    const name = body && body.gift && body.gift.giftName ? String(body.gift.giftName) : '';
    GIFT_NAME_CACHE.set(id, name);
    return name;
  } catch (_) {
    return '';
  }
}

function randomId() {
  return `tt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function userInfo(user) {
  const name = (user && (user.uniqueId || user.displayId || user.nickname || user.id)) || 'someone';
  const display = (user && (user.nickname || user.uniqueId || user.displayId || user.id)) || name;
  const roles = [];
  if (user && user.userAttr && user.userAttr.isAdmin) roles.push('mod');
  return {
    name: String(name),
    displayName: String(display),
    color: null,
    roles
  };
}

function displayName(user) {
  return userInfo(user).displayName;
}

function errorName(err) {
  return (err && (err.constructor && err.constructor.name)) || (err && err.name) || '';
}

function errorText(err) {
  if (!err) return 'Unknown error';
  if (typeof err === 'string') return err;
  if (err.message) return String(err.message);
  try {
    return JSON.stringify(err);
  } catch (_) {
    return String(err);
  }
}

function safeDisconnect(conn) {
  if (!conn) return;
  try {
    const result = conn.disconnect();
    if (result && typeof result.catch === 'function') result.catch(() => {});
  } catch (_) {
    /* ignore */
  }
}

class TikTokSource {
  constructor(username, parent) {
    this.username = username;
    this.parent = parent;
    this.conn = null;
    this.stopped = true;
    this.retryDelay = RETRY_MIN;
    this.retryTimer = null;
    this.connectTimer = null;
    this.likeState = null;
    this.state = 'idle';
  }

  setStatus(state, detail = '') {
    this.state = state;
    this.parent.emit('status', {
      platform: 'tiktok',
      channel: this.username,
      state,
      detail
    });
  }

  start() {
    this.stopped = false;
    this.retryDelay = RETRY_MIN;
    this.connect();
  }

  stop() {
    this.stopped = true;
    clearTimeout(this.retryTimer);
    clearTimeout(this.connectTimer);
    this.retryTimer = null;
    this.connectTimer = null;
    if (this.likeState) {
      clearTimeout(this.likeState.timer);
      this.likeState = null;
    }
    const conn = this.conn;
    this.conn = null;
    safeDisconnect(conn);
    this.setStatus('disconnected', '');
  }

  schedule(delay) {
    if (this.stopped) return;
    clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      this.connect();
    }, delay);
  }

  async connect() {
    if (this.stopped || this.conn) return;

    this.setStatus('connecting', '');

    const options = {
      processInitialData: false,
      fetchRoomInfoOnConnect: true,
      // Extended gift info signs a TikTok URL through a paid Euler Stream route.
      // When that call fails it aborts the whole connection, and the v3 protocol
      // already includes gift names in gift messages, so keep it off.
      enableExtendedGiftInfo: false
    };
    if (this.parent.signApiKey) options.signApiKey = this.parent.signApiKey;

    let conn;
    try {
      conn = new TikTokLiveConnection(this.username, options);
    } catch (err) {
      this.setStatus('error', errorText(err).split('\n')[0].slice(0, 160));
      this.retryDelay = Math.min(this.retryDelay * 2, RETRY_MAX);
      this.schedule(this.retryDelay);
      return;
    }

    this.conn = conn;
    this.bind(conn);

    clearTimeout(this.connectTimer);
    this.connectTimer = setTimeout(() => {
      if (this.conn !== conn) return;
      this.conn = null;
      safeDisconnect(conn);
      this.setStatus('reconnecting', 'Connection timed out');
      this.schedule(15000);
    }, 35000);

    try {
      await conn.connect();
      clearTimeout(this.connectTimer);
      this.connectTimer = null;
      if (this.conn !== conn) return;
      this.retryDelay = RETRY_MIN;
      this.setStatus('connected', '');
      this.parent.emit('log', `TikTok connected: @${this.username}`);
    } catch (err) {
      clearTimeout(this.connectTimer);
      this.connectTimer = null;
      if (this.conn !== conn) return;
      this.conn = null;
      safeDisconnect(conn);

      const name = errorName(err);
      const message = errorText(err);
      let delay = this.retryDelay;

      if (
        name === 'UserOfflineError' ||
        /offline|not live|not currently live|failed to retrieve room id/i.test(message)
      ) {
        this.setStatus('offline', 'Not live right now — checking again in 60s');
        delay = OFFLINE_RETRY;
      } else if (name === 'InvalidUniqueIdError' || /invalid.*(user|unique)|not found/i.test(message)) {
        this.setStatus('error', 'User not found — check the username');
        delay = RETRY_MAX;
      } else if (/rate.?limit|429|too many requests/i.test(message)) {
        this.setStatus('error', 'TikTok rate limit — add an Euler Stream API key');
        delay = RETRY_MAX;
      } else if (name === 'SignatureRateLimitError' || name === 'SignatureMissingTokensError') {
        this.setStatus('error', 'TikTok signing limit — add an Euler Stream API key');
        delay = RETRY_MAX;
      } else {
        this.setStatus('error', message.split('\n')[0].slice(0, 160));
        delay = Math.min(this.retryDelay * 2, RETRY_MAX);
      }

      this.retryDelay = delay;
      this.schedule(delay);
    }
  }

  bind(conn) {
    conn.on(ControlEvent.CONNECTED, () => {
      if (this.conn !== conn) return;
      this.retryDelay = RETRY_MIN;
      this.setStatus('connected', '');
    });

    conn.on(ControlEvent.DISCONNECTED, (info) => {
      if (this.conn !== conn) return;
      this.conn = null;
      if (this.stopped) return;
      const reason = info && info.reason ? String(info.reason).slice(0, 120) : '';
      this.setStatus('reconnecting', reason || 'Disconnected — retrying');
      this.schedule(this.retryDelay);
    });

    conn.on(ControlEvent.ERROR, (err) => {
      const message = errorText(err);
      this.parent.emit('log', `TikTok @${this.username}: ${message.split('\n')[0]}`);
    });

    conn.on(WebcastEvent.CHAT, (data) => {
      // v3 protocol exposes the text as `content`; older builds used `comment`.
      const comment = data && (data.content != null ? data.content : data.comment);
      if (comment == null || comment === '') return;
      this.parent.emit('chat', {
        id: (data.common && data.common.msgId) || randomId(),
        platform: 'tiktok',
        channel: this.username,
        user: userInfo(data.user),
        segments: [{ type: 'text', text: String(comment) }],
        text: String(comment),
        ts: Date.now()
      });
    });

    conn.on(WebcastEvent.GIFT, async (data) => {
      if (!data) return;
      const details = data.giftDetails || {};
      const gift = data.gift || {};
      const combo = details.combo != null ? details.combo : gift.combo;
      // Combo gifts stream repeat updates; wait for the final one so a 20x
      // streak shows as a single "x20" alert instead of twenty alerts.
      if (combo && !data.repeatEnd) return;
      const count = Number(data.repeatCount) || Number(data.comboCount) || 1;
      let giftName = details.giftName || gift.name || '';
      if (!giftName) giftName = await lookupGiftName(data.giftId);
      if (!giftName) giftName = 'a gift';
      const who = displayName(data.user);
      const amount = count > 1 ? ` x${count}` : '';
      this.parent.emit('event', {
        id: randomId(),
        platform: 'tiktok',
        channel: this.username,
        kind: 'gift',
        text: `${who} sent ${giftName}${amount}`,
        ts: Date.now()
      });
    });

    conn.on(WebcastEvent.FOLLOW, (data) => {
      this.parent.emit('event', {
        id: randomId(),
        platform: 'tiktok',
        channel: this.username,
        kind: 'follow',
        text: `${displayName(data && data.user)} followed`,
        ts: Date.now()
      });
    });

    conn.on(WebcastEvent.SHARE, (data) => {
      this.parent.emit('event', {
        id: randomId(),
        platform: 'tiktok',
        channel: this.username,
        kind: 'share',
        text: `${displayName(data && data.user)} shared the stream`,
        ts: Date.now()
      });
    });

    conn.on(WebcastEvent.MEMBER, (data) => {
      this.parent.emit('event', {
        id: randomId(),
        platform: 'tiktok',
        channel: this.username,
        kind: 'member',
        text: `${displayName(data && data.user)} joined`,
        ts: Date.now()
      });
    });

    conn.on(WebcastEvent.LIKE, (data) => {
      if (!data) return;
      const count = Number(data.count != null ? data.count : data.likeCount) || 1;
      if (!this.likeState) {
        this.likeState = { count: 0, timer: null };
        this.likeState.timer = setTimeout(() => this.flushLikes(), 3000);
      }
      this.likeState.count += count;
    });

    conn.on(WebcastEvent.ROOM_USER, (data) => {
      if (!data) return;
      const raw = data.total != null ? data.total
        : data.totalUser != null ? data.totalUser
        : data.viewerCount;
      if (raw == null) return;
      this.parent.emit('viewers', {
        channel: this.username,
        count: Number(raw) || 0
      });
    });

    conn.on(WebcastEvent.STREAM_END, () => {
      if (this.conn !== conn) return;
      this.conn = null;
      this.setStatus('offline', 'Stream ended — checking again in 60s');
      safeDisconnect(conn);
      this.schedule(OFFLINE_RETRY);
    });
  }

  flushLikes() {
    if (!this.likeState) return;
    const state = this.likeState;
    this.likeState = null;
    clearTimeout(state.timer);
    if (state.count <= 0) return;
    this.parent.emit('event', {
      id: randomId(),
      platform: 'tiktok',
      channel: this.username,
      kind: 'like',
      text: `+${state.count.toLocaleString('en-US')} likes`,
      ts: Date.now()
    });
  }
}

class TikTokChat extends EventEmitter {
  constructor() {
    super();
    this.sources = new Map();
    this.signApiKey = '';
  }

  start(usernames, signApiKey) {
    const key = signApiKey || '';
    if (key !== this.signApiKey) {
      this.signApiKey = key;
      for (const source of this.sources.values()) source.stop();
      this.sources.clear();
    }

    const wanted = new Set(Array.isArray(usernames) ? usernames : []);

    for (const [name, source] of [...this.sources.entries()]) {
      if (!wanted.has(name)) {
        source.stop();
        this.sources.delete(name);
        this.emit('status', {
          platform: 'tiktok',
          channel: name,
          state: 'removed',
          detail: ''
        });
      }
    }

    for (const name of wanted) {
      if (this.sources.has(name)) continue;
      const source = new TikTokSource(name, this);
      this.sources.set(name, source);
      source.start();
    }
  }

  stop() {
    for (const source of this.sources.values()) source.stop();
    this.sources.clear();
  }
}

module.exports = TikTokChat;
