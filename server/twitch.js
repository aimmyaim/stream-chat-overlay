'use strict';

const { EventEmitter } = require('events');
const WebSocket = require('ws');

const TWITCH_WS_URL = 'wss://irc-ws.chat.twitch.tv:443';

const ROLE_LABELS = {
  broadcaster: 'HOST',
  moderator: 'MOD',
  global_mod: 'MOD',
  admin: 'ADMIN',
  staff: 'STAFF',
  vip: 'VIP',
  subscriber: 'SUB',
  founder: 'SUB',
  premium: 'PRIME',
  turbo: 'TURBO',
  partner: 'PARTNER'
};

function unescapeTag(value) {
  return String(value).replace(/\\([s:r\\n])/g, (_, ch) => {
    switch (ch) {
      case 's': return ' ';
      case ':': return ';';
      case 'r': return '\r';
      case 'n': return '\n';
      default: return '\\';
    }
  });
}

function parseIrcLine(line) {
  const tags = {};
  let prefix = null;
  let rest = line;

  if (rest.startsWith('@')) {
    const sp = rest.indexOf(' ');
    const rawTags = rest.slice(1, sp === -1 ? undefined : sp);
    rest = sp === -1 ? '' : rest.slice(sp + 1);
    for (const pair of rawTags.split(';')) {
      if (!pair) continue;
      const eq = pair.indexOf('=');
      const key = eq === -1 ? pair : pair.slice(0, eq);
      const value = eq === -1 ? '' : unescapeTag(pair.slice(eq + 1));
      tags[key] = value;
    }
  }

  if (rest.startsWith(':')) {
    const sp = rest.indexOf(' ');
    prefix = rest.slice(1, sp === -1 ? undefined : sp);
    rest = sp === -1 ? '' : rest.slice(sp + 1);
  }

  const sp = rest.indexOf(' ');
  const command = sp === -1 ? rest : rest.slice(0, sp);
  rest = sp === -1 ? '' : rest.slice(sp + 1);

  const params = [];
  while (rest) {
    if (rest.startsWith(':')) {
      params.push(rest.slice(1));
      break;
    }
    const next = rest.indexOf(' ');
    if (next === -1) {
      params.push(rest);
      break;
    }
    params.push(rest.slice(0, next));
    rest = rest.slice(next + 1);
  }

  return { tags, prefix, command, params };
}

function parseEmoteSegments(text, emotesTag) {
  if (!emotesTag) return [{ type: 'text', text }];

  const ranges = [];
  for (const part of emotesTag.split('/')) {
    const colon = part.indexOf(':');
    if (colon === -1) continue;
    const id = part.slice(0, colon);
    const list = part.slice(colon + 1);
    for (const range of list.split(',')) {
      const dash = range.indexOf('-');
      if (dash === -1) continue;
      const start = Number(range.slice(0, dash));
      const end = Number(range.slice(dash + 1));
      if (Number.isInteger(start) && Number.isInteger(end) && start >= 0 && end >= start) {
        ranges.push({ id, start, end });
      }
    }
  }

  if (!ranges.length) return [{ type: 'text', text }];
  ranges.sort((a, b) => a.start - b.start);

  const segments = [];
  let pos = 0;
  for (const range of ranges) {
    if (range.start < pos) continue;
    if (range.start > pos) segments.push({ type: 'text', text: text.slice(pos, range.start) });
    segments.push({ type: 'emote', id: range.id, name: text.slice(range.start, range.end + 1) });
    pos = range.end + 1;
  }
  if (pos < text.length) segments.push({ type: 'text', text: text.slice(pos) });
  return segments;
}

function roleLabels(badgesTag) {
  if (!badgesTag) return [];
  const labels = [];
  for (const badge of badgesTag.split(',')) {
    const key = badge.split('/')[0];
    const label = ROLE_LABELS[key];
    if (label && !labels.includes(label)) labels.push(label);
  }
  return labels;
}

function randomId() {
  return `tw-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

class TwitchChat extends EventEmitter {
  constructor() {
    super();
    this.channels = [];
    this.ws = null;
    this.stopped = true;
    this.reconnectDelay = 1000;
    this.reconnectTimer = null;
    this.nick = `justinfan${Math.floor(10000 + Math.random() * 89999)}`;
    this.status = { state: 'idle', detail: '' };
  }

  start(channels) {
    this.stop();
    this.channels = Array.isArray(channels) ? channels.slice() : [];
    this.stopped = false;

    if (!this.channels.length) {
      this.setStatus('disconnected', 'No Twitch channels set');
      return;
    }

    this.reconnectDelay = 1000;
    this.connect();
  }

  stop() {
    this.stopped = true;
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    const ws = this.ws;
    this.ws = null;
    if (ws) {
      try {
        ws.close();
      } catch (_) {
        /* ignore */
      }
    }
    this.setStatus('disconnected', '');
  }

  setStatus(state, detail = '') {
    if (this.status.state === state && this.status.detail === detail) return;
    this.status = { state, detail };
    this.emit('status', { platform: 'twitch', state, detail });
  }

  send(line) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(line);
      } catch (err) {
        this.emit('log', `Twitch send failed: ${err.message}`);
      }
    }
  }

  connect() {
    if (this.stopped || this.ws) return;

    this.setStatus('connecting', '');

    let ws;
    try {
      ws = new WebSocket(TWITCH_WS_URL, { handshakeTimeout: 15000 });
    } catch (err) {
      this.setStatus('error', err.message);
      this.scheduleReconnect();
      return;
    }

    this.ws = ws;

    ws.on('open', () => {
      if (this.ws !== ws) return;
      this.reconnectDelay = 1000;
      ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
      ws.send('PASS SCHMOOPIIE');
      ws.send(`NICK ${this.nick}`);
      for (const channel of this.channels) ws.send(`JOIN #${channel}`);
    });

    ws.on('message', (data) => {
      if (this.ws !== ws) return;
      const raw = data.toString('utf8');
      for (const line of raw.split('\r\n')) {
        if (line) this.handleLine(line);
      }
    });

    ws.on('error', (err) => {
      if (this.ws !== ws) return;
      this.emit('log', `Twitch socket error: ${err.message}`);
    });

    ws.on('close', () => {
      if (this.ws !== ws) return;
      this.ws = null;
      if (this.stopped) return;
      this.setStatus('reconnecting', 'Connection lost — retrying');
      this.scheduleReconnect();
    });
  }

  scheduleReconnect() {
    if (this.stopped) return;
    clearTimeout(this.reconnectTimer);
    const delay = this.reconnectDelay;
    this.reconnectDelay = Math.min(this.reconnectDelay * 2, 30000);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  handleLine(line) {
    const { tags, prefix, command, params } = parseIrcLine(line);

    switch (command) {
      case 'PING':
        this.send(`PONG :${params[0] || 'tmi.twitch.tv'}`);
        return;

      case '001':
        this.setStatus('connected', '');
        this.emit('log', `Twitch connected as ${this.nick}`);
        return;

      case 'RECONNECT':
        if (this.ws) {
          try {
            this.ws.close();
          } catch (_) {
            /* ignore */
          }
        }
        return;

      case 'NOTICE': {
        const message = params[1] || '';
        if (/login authentication failed|improperly formatted auth/i.test(message)) {
          this.setStatus('error', 'Twitch rejected the connection');
        }
        return;
      }

      case 'PRIVMSG':
        this.handlePrivmsg(tags, prefix, params);
        return;

      case 'USERNOTICE':
        this.handleUserNotice(tags, params);
        return;

      case 'CLEARMSG':
        if (tags['target-msg-id']) {
          this.emit('remove', { platform: 'twitch', id: tags['target-msg-id'] });
        }
        return;

      case 'CLEARCHAT': {
        const channel = (params[0] || '').replace(/^#/, '');
        if (params[1]) {
          this.emit('clearUser', { platform: 'twitch', channel, user: params[1].toLowerCase() });
        } else {
          this.emit('clear', { platform: 'twitch', channel });
        }
        return;
      }

      default:
        return;
    }
  }

  handlePrivmsg(tags, prefix, params) {
    const channel = (params[0] || '').replace(/^#/, '');
    const text = params[1] == null ? '' : params[1];
    if (!text) return;

    const login = (prefix || '').split('!')[0] || 'unknown';
    const displayName = tags['display-name'] || login;
    const color = /^#[0-9a-f]{6}$/i.test(tags.color || '') ? tags.color : null;
    const roles = roleLabels(tags.badges);
    const ts = Number(tags['tmi-sent-ts']) || Date.now();

    const message = {
      id: tags.id || randomId(),
      platform: 'twitch',
      channel,
      user: {
        name: login,
        displayName,
        color,
        roles
      },
      segments: parseEmoteSegments(text, tags.emotes),
      text,
      ts
    };

    this.emit('chat', message);

    const bits = Number(tags.bits);
    if (Number.isFinite(bits) && bits > 0) {
      this.emit('event', {
        id: `${message.id}-cheer`,
        platform: 'twitch',
        channel,
        kind: 'cheer',
        text: `${displayName} cheered ${bits.toLocaleString('en-US')} bits`,
        ts
      });
    }
  }

  handleUserNotice(tags, params) {
    const channel = (params[0] || '').replace(/^#/, '');
    const msgId = tags['msg-id'] || '';
    const displayName = tags['display-name'] || tags.login || 'someone';
    const systemMsg = tags['system-msg'] || '';
    const ts = Number(tags['tmi-sent-ts']) || Date.now();

    let kind = null;
    let text = systemMsg;

    if (msgId === 'sub' || msgId === 'resub' || msgId === 'subgift' || msgId === 'anonsubgift') {
      kind = 'subscribe';
    } else if (msgId === 'raid') {
      kind = 'raid';
      if (!text) {
        const viewers = tags['msg-param-viewerCount'];
        text = viewers
          ? `${displayName} raided with ${viewers} viewers`
          : `${displayName} raided the channel`;
      }
    } else {
      return;
    }

    if (!text) return;
    this.emit('event', {
      id: `tw-${msgId}-${Date.now().toString(36)}`,
      platform: 'twitch',
      channel,
      kind,
      text,
      ts
    });
  }
}

module.exports = TwitchChat;
