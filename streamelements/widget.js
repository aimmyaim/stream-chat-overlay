/*
  StreamElements custom widget - local chat overlay bridge.
  Paste this file into the JS tab.

  The widget is a transparent window onto the local overlay page at
  http://127.0.0.1:<port>/overlay. It never probes the server from
  StreamElements' sandbox, because that request can be blocked even when the
  overlay itself works. Instead, the overlay page posts its real connection
  state back to this widget.
*/
(function () {
  'use strict';

  var DEFAULTS = {
    port: 4848,
    demoMode: false,
    showOfflineNotice: true,
    checkInterval: 4
  };

  var settings = null;
  var frame = null;
  var offlineEl = null;
  var started = false;
  var probeState = null;
  var probeTimer = null;

  function toBool(value, fallback) {
    if (value === true || value === 'true') return true;
    if (value === false || value === 'false') return false;
    return fallback;
  }

  function readSettings(fieldData) {
    var fd = fieldData || {};

    var port = parseInt(fd.port, 10);
    if (!isFinite(port) || port < 1 || port > 65535) port = DEFAULTS.port;

    var interval = parseInt(fd.checkInterval, 10);
    if (!isFinite(interval) || interval < 2) interval = DEFAULTS.checkInterval;
    if (interval > 60) interval = 60;

    return {
      port: port,
      demoMode: toBool(fd.demoMode, DEFAULTS.demoMode),
      showOfflineNotice: !toBool(fd.hideOfflineNotice, false),
      checkInterval: interval
    };
  }

  function overlayUrl() {
    return 'http://127.0.0.1:' + settings.port + '/overlay' +
      (settings.demoMode ? '?demo=1' : '');
  }

  function stateUrl() {
    return 'http://127.0.0.1:' + settings.port + '/api/state';
  }

  function loadFrame() {
    if (!frame) return;
    var src = overlayUrl();
    var joiner = src.indexOf('?') === -1 ? '?' : '&';
    // Cache-buster so a restart of the local app gets a clean page load.
    frame.src = src + joiner + 'se=' + Date.now();
  }

  function showOffline(visible) {
    if (!offlineEl) return;
    offlineEl.classList.toggle(
      'sco-visible',
      Boolean(visible) && settings.showOfflineNotice
    );
  }

  function setNotice(title, detail) {
    if (!offlineEl) return;
    var strong = offlineEl.querySelector('strong');
    var span = offlineEl.querySelector('span');
    if (strong) strong.textContent = title;
    if (span) span.textContent = detail;
  }

  /* The overlay page posts these from inside its own origin, so they work
     even when a cross-origin probe from StreamElements is blocked. */
  function onMessage(event) {
    if (!frame || event.source !== frame.contentWindow) return;

    var data = event.data;
    if (!data || data.source !== 'stream-chat-overlay') return;

    if (data.type === 'ready' || data.type === 'online') {
      showOffline(false);
    } else if (data.type === 'offline') {
      showOffline(true);
    }
  }

  /* Optional reload trigger only: if the probe starts working again after
     having failed, the local app probably just started. This never controls
     the offline notice, so a blocked probe cannot hide a working overlay. */
  function probe() {
    if (typeof window.fetch !== 'function') return;

    var controller = typeof AbortController === 'function'
      ? new AbortController()
      : null;
    var timeout = null;
    var options = { mode: 'no-cors', cache: 'no-store' };

    if (controller) {
      options.signal = controller.signal;
      timeout = setTimeout(function () {
        try {
          controller.abort();
        } catch (_) {
          /* ignore */
        }
      }, 2500);
    }

    fetch(stateUrl(), options).then(function () {
      if (timeout) clearTimeout(timeout);
      if (probeState === false) loadFrame();
      probeState = true;
    }).catch(function () {
      if (timeout) clearTimeout(timeout);
      probeState = false;
    });
  }

  function boot(fieldData) {
    if (started) return;
    started = true;

    frame = document.getElementById('sco-frame');
    offlineEl = document.getElementById('sco-offline');
    settings = readSettings(fieldData);

    window.addEventListener('message', onMessage);

    document.addEventListener('securitypolicyviolation', function (event) {
      var directive = event.violatedDirective || event.effectiveDirective || '';
      if (directive.indexOf('frame-src') === 0 ||
          directive.indexOf('child-src') === 0) {
        setNotice(
          'StreamElements blocked the local page',
          'Add the overlay URL as a separate OBS Browser source instead.'
        );
        showOffline(true);
      }
    });

    // Always load the overlay. No sandbox probe decides whether it is shown.
    loadFrame();
    showOffline(false);

    probe();
    probeTimer = setInterval(probe, settings.checkInterval * 1000);
  }

  window.addEventListener('onWidgetLoad', function (event) {
    var detail = (event && event.detail) || {};
    boot(detail.fieldData || {});
  });

  // Fallback for local previews where StreamElements does not fire the event.
  function fallbackBoot() {
    setTimeout(function () {
      boot({});
    }, 1000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fallbackBoot);
  } else {
    fallbackBoot();
  }
})();
