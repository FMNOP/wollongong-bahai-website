/* ==========================================================================
   BAHÁ'Í COMMUNITY OF WOLLONGONG — FRONTEND RENDERER
   Supports Home and Events sub-site.
   Full inline CMS bindings on every visible text element, zero decorative
   dingbat symbols, and timezone-safe recurring event dates (Weekly,
   Bi-weekly, Every 19 Days).
   ========================================================================== */

(function (window, document) {
  'use strict';

  var currentQuoteIndex = 0;
  var quoteTimer = null;
  var quoteFadeTimer = null;
  var heroFlairCleanup = null;
  var eventsActivityFilter = 'all';
  var eventsRecurrenceFilter = 'all';

  function escapeHtml(str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Safe inline HTML renderer for [data-cms-path] fields saved via innerHTML.
  // Allows only safe formatting tags, validates href via safeUrl, strips scripts/handlers,
  // and preserves valid HTML entities without double-escaping.
  function renderCmsHtml(str) {
    if (str === undefined || str === null) return '';
    var input = String(str)
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '');
    var allowed = { b: true, strong: true, i: true, em: true, u: true, small: true, span: true, a: true, p: true };
    var parts = input.split(/(<\/?[a-zA-Z][a-zA-Z0-9]*(?:\s+[^>]*)?\/?>)/g);
    var out = '';
    for (var i = 0; i < parts.length; i++) {
      var tok = parts[i];
      if (!tok) continue;
      if (i % 2 === 0) {
        // Plain text segment: keep known safe entities, escape stray &, <, >
        out += tok
          .replace(/&(?!amp;|lt;|gt;|quot;|#39;|mdash;|ndash;|nbsp;|#\d+;|#x[0-9a-fA-F]+;)/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
      } else {
        var m = /^<(\/)?([a-zA-Z][a-zA-Z0-9]*)([\s\S]*?)(\/?)>$/.exec(tok);
        if (!m) continue;
        var isClose = !!m[1];
        var tag = m[2].toLowerCase();
        var attrs = m[3] || '';
        if (tag === 'br' && !isClose) {
          out += '<br>';
        } else if (allowed[tag]) {
          if (isClose) {
            out += '</' + tag + '>';
          } else if (tag === 'a') {
            var hm = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrs);
            var rawHref = hm ? (hm[1] !== undefined ? hm[1] : (hm[2] !== undefined ? hm[2] : hm[3])) : '#';
            var cleanHref = safeUrl(rawHref, '#');
            var extAttr = /^https?:\/\//i.test(cleanHref) ? ' target="_blank" rel="noopener"' : '';
            out += '<a href="' + escapeHtml(cleanHref) + '"' + extAttr + '>';
          } else {
            out += '<' + tag + '>';
          }
        }
      }
    }
    return out;
  }

  function safeUrl(url, fallback) {
    var s = String(url || '').trim();
    if (!s) return fallback || '#';
    if (/^(https?:|mailto:|tel:|#|\/|[a-zA-Z0-9._-]+(\.html|#))/i.test(s)) return s;
    if (/^data:image\//i.test(s)) return s;
    return fallback || '#';
  }

  function hexToRgb(hex) {
    var clean = String(hex || '#0D4A82').replace('#', '');
    if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    var num = parseInt(clean, 16);
    if (isNaN(num)) return { r: 13, g: 74, b: 130 };
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }

  function shadeHex(hex, percent) {
    var rgb = hexToRgb(hex);
    var t = percent < 0 ? 0 : 255;
    var p = Math.abs(percent);
    var r = Math.round((t - rgb.r) * p) + rgb.r;
    var g = Math.round((t - rgb.g) * p) + rgb.g;
    var b = Math.round((t - rgb.b) * p) + rgb.b;
    return '#' + (0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1);
  }

  function softTint(hex, alpha) {
    var rgb = hexToRgb(hex);
    return 'rgba(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ', ' + (alpha || 0.09) + ')';
  }

  var SVG = {
    nineStar: function () {
      return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">' +
        '<polygon points="32,5 37.8,20.2 53.5,14.8 44.2,28.5 58.6,36.7 42.3,39.6 45.1,55.9 32,45.8 18.9,55.9 21.7,39.6 5.4,36.7 19.8,28.5 10.5,14.8 26.2,20.2" stroke-linejoin="round"/>' +
        '<circle cx="32" cy="32" r="5" fill="var(--color-gold)" stroke="none"/>' +
      '</svg>';
    },
    minimalStar: function () {
      return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
        '<circle cx="32" cy="32" r="26" stroke-opacity="0.3"/>' +
        '<polygon points="32,8 37,22 52,18 42,30 55,39 40,40 43,55 32,45 21,55 24,40 9,39 22,30 12,18 27,22" fill="currentColor" fill-opacity="0.12" stroke-linejoin="round"/>' +
        '<circle cx="32" cy="32" r="3.5" fill="currentColor"/>' +
      '</svg>';
    },
    ringstoneGeo: function () {
      return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">' +
        '<line x1="16" y1="18" x2="48" y2="18"/>' +
        '<line x1="20" y1="32" x2="44" y2="32"/>' +
        '<line x1="16" y1="46" x2="48" y2="46"/>' +
        '<line x1="32" y1="18" x2="32" y2="46"/>' +
        '<circle cx="13" cy="32" r="3.2" fill="var(--color-gold)" stroke="none"/>' +
        '<circle cx="51" cy="32" r="3.2" fill="var(--color-gold)" stroke="none"/>' +
      '</svg>';
    },
    facebook: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.12 8.44 9.88v-6.99H7.9v-2.89h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.23.2 2.23.2v2.45h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.44 2.89h-2.34v6.99C18.34 21.12 22 16.99 22 12z"/></svg>',
    instagram: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>',
    whatsapp: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
    globe: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    mail: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22,6 12,13 2,6"/></svg>',
    phone: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    pin: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>'
  };

  function getSceneSvg(scene) {
    if (scene === 'harbour') {
      return '<svg class="placeholder-svg-bg" viewBox="0 0 600 400" preserveAspectRatio="xMidYMax slice" fill="none">' +
        '<path d="M0 280 Q130 175 260 220 T520 190 L600 225 L600 400 L0 400 Z" fill="#0D4A82" fill-opacity="0.12"/>' +
        '<path d="M0 315 Q160 295 310 320 T600 305 L600 400 L0 400 Z" fill="#0D4A82" fill-opacity="0.18"/>' +
        '<circle cx="485" cy="95" r="42" fill="#C59B43" fill-opacity="0.22"/>' +
        '<path d="M0 352 Q150 336 300 354 T600 344" stroke="#ffffff" stroke-opacity="0.55" stroke-width="2"/>' +
      '</svg>';
    }
    return '<svg class="placeholder-svg-bg" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" fill="none">' +
      '<circle cx="95" cy="90" r="78" fill="#C59B43" fill-opacity="0.12"/>' +
      '<circle cx="515" cy="310" r="110" fill="#0D4A82" fill-opacity="0.09"/>' +
    '</svg>';
  }

  function renderBrandEmblem(brand) {
    if (brand.showEmblem === false) return '';
    var inner = '';
    if (brand.emblem === 'custom' && brand.customLogoSrc) {
      inner = '<img src="' + escapeHtml(safeUrl(brand.customLogoSrc, '')) + '" alt="' + escapeHtml(brand.siteTitle) + ' emblem">';
    } else if (brand.emblem === 'minimal-star') {
      inner = SVG.minimalStar();
    } else if (brand.emblem === 'ringstone-geo') {
      inner = SVG.ringstoneGeo();
    } else {
      inner = SVG.nineStar();
    }
    var editAttrs = isAdminLoggedIn() ? ' data-edit-emblem="true" title="Click to edit corner emblem"' : '';
    return '<span class="brand-emblem"' + editAttrs + '>' + inner + '</span>';
  }

  function showToast(message, type, actionLabel, onAction) {
    var container = document.getElementById('toast-container');
    if (!container) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (type || 'info');
    var span = document.createElement('span');
    span.textContent = message;
    el.appendChild(span);
    if (actionLabel && typeof onAction === 'function') {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast-action-btn';
      btn.textContent = actionLabel;
      btn.addEventListener('click', function () {
        onAction();
        el.remove();
      });
      el.appendChild(btn);
    }
    container.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.remove();
    }, 4500);
  }

  function isAdminLoggedIn() {
    return !!window.CMSStore.getSession();
  }

  // Timezone-safe recurrence calculation
  function getRecurrenceMeta(code) {
    if (code === 'weekly') return { label: 'Weekly', days: 7, badgeClass: 'badge-blue' };
    if (code === 'biweekly') return { label: 'Bi-weekly', days: 14, badgeClass: 'badge-teal' };
    if (code === 'nineteen-days') return { label: 'Every 19 Days', days: 19, badgeClass: 'badge-purple' };
    return { label: 'One-off', days: 0, badgeClass: 'badge-muted' };
  }

  function parseLocalDate(dateStr) {
    var parts = String(dateStr || '').split('-');
    if (parts.length !== 3) return null;
    var y = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    var d = parseInt(parts[2], 10);
    if (isNaN(y) || isNaN(m) || isNaN(d)) return null;
    return new Date(y, m - 1, d);
  }

  function formatFriendlyDate(dt) {
    if (!dt) return 'Date TBA';
    try {
      return dt.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) {
      return dt.toDateString();
    }
  }

  function computeEventDates(dateStr, recurrence) {
    var base = parseLocalDate(dateStr);
    if (!base) return { nextDate: null, upcoming: [], formattedNext: 'Date TBA' };
    var meta = getRecurrenceMeta(recurrence);
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var cur = new Date(base.getTime());

    if (meta.days > 0) {
      var safety = 0;
      while (cur.getTime() < today.getTime() && safety < 1000) {
        cur.setDate(cur.getDate() + meta.days);
        safety++;
      }
      var list = [];
      for (var i = 0; i < 3; i++) {
        var next = new Date(cur.getTime());
        next.setDate(cur.getDate() + meta.days * i);
        list.push(next);
      }
      return {
        nextDate: list[0],
        upcoming: list,
        formattedNext: formatFriendlyDate(list[0])
      };
    }

    return {
      nextDate: base,
      upcoming: [base],
      formattedNext: formatFriendlyDate(base)
    };
  }

  function getLuminance(hex) {
    var rgb = hexToRgb(hex);
    var ch = [rgb.r / 255, rgb.g / 255, rgb.b / 255].map(function (v) {
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }

  function applyTheme(theme) {
    var root = document.documentElement;
    var primary = theme.primary || '#0D4A82';
    var accent = theme.accent || '#9E3A46';
    var gold = theme.gold || '#C59B43';
    var bg = theme.bg || '#FAF9F5';
    var bgRgb = hexToRgb(bg);
    var isDark = getLuminance(bg) < 0.45;
    root.style.setProperty('--color-primary', primary);
    root.style.setProperty('--color-primary-dark', shadeHex(primary, -0.22));
    root.style.setProperty('--color-primary-soft', softTint(primary, isDark ? 0.22 : 0.085));
    root.style.setProperty('--color-accent', accent);
    root.style.setProperty('--color-accent-soft', softTint(accent, isDark ? 0.22 : 0.095));
    root.style.setProperty('--color-gold', gold);
    root.style.setProperty('--color-gold-soft', softTint(gold, isDark ? 0.22 : 0.14));
    root.style.setProperty('--color-bg', bg);
    root.style.setProperty('--color-header-bg', 'rgba(' + bgRgb.r + ', ' + bgRgb.g + ', ' + bgRgb.b + ', 0.94)');
    root.style.setProperty('--color-surface', isDark ? shadeHex(bg, 0.12) : shadeHex(bg, 0.55));
    root.style.setProperty('--color-surface-tint', bg);
    root.style.setProperty('--color-text', isDark ? '#F5F7FA' : '#1C252C');
    root.style.setProperty('--color-text-muted', isDark ? 'rgba(245, 247, 250, 0.76)' : '#52606B');
    root.style.setProperty('--color-border', isDark ? 'rgba(255, 255, 255, 0.18)' : '#E2DFD6');
    root.style.setProperty('--color-border-strong', isDark ? 'rgba(255, 255, 255, 0.3)' : '#C9C4B8');
    root.style.setProperty('--radius-base', (theme.radiusBase !== undefined ? theme.radiusBase : 10) + 'px');

    if (theme.fontPreset === 'georgia-system') {
      root.style.setProperty('--font-serif', 'Georgia, "Times New Roman", serif');
      root.style.setProperty('--font-sans', '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif');
    } else if (theme.fontPreset === 'palatino-clean') {
      root.style.setProperty('--font-serif', '"Palatino Linotype", "Book Antiqua", Palatino, serif');
      root.style.setProperty('--font-sans', '"Plus Jakarta Sans", "Segoe UI", sans-serif');
    } else {
      root.style.setProperty('--font-serif', "'Lora', Georgia, 'Times New Roman', serif");
      root.style.setProperty('--font-sans', "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif");
    }
  }

  function renderMediaFrame(mediaKey, options) {
    options = options || {};
    var data = window.CMSStore.getData();
    var m = (data.media && data.media[mediaKey]) || {
      type: 'placeholder',
      src: '',
      placeholderScene: 'harbour',
      placeholderTitle: 'Local Photo Placeholder',
      placeholderSubtitle: 'Replace with a consented local photograph',
      caption: 'Local image placeholder (consent required).',
      alt: 'Local image placeholder',
      consentVerified: false
    };
    var ratioClass = options.ratio ? 'ratio-' + options.ratio : '';
    var showCaption = options.hideCaption ? false : true;
    var hasStoredKey = !!(data.media && data.media[mediaKey]);

    var titleAttr = hasStoredKey ? ' data-cms-path="media.' + escapeHtml(mediaKey) + '.placeholderTitle"' : '';
    var subAttr = hasStoredKey ? ' data-cms-path="media.' + escapeHtml(mediaKey) + '.placeholderSubtitle"' : '';
    var capAttr = hasStoredKey ? ' data-cms-path="media.' + escapeHtml(mediaKey) + '.caption"' : '';

    var innerVisual = '';
    if (m.type === 'image' && m.src) {
      innerVisual = '<img src="' + escapeHtml(safeUrl(m.src, '')) + '" alt="' + escapeHtml(m.alt || m.caption || 'Community photo') + '">';
    } else {
      innerVisual =
        '<div class="media-placeholder-art scene-' + escapeHtml(m.placeholderScene || 'harbour') + '">' +
          getSceneSvg(m.placeholderScene || 'harbour') +
          '<div class="placeholder-content">' +
            '<span class="placeholder-label"' + titleAttr + '>' + renderCmsHtml(m.placeholderTitle || 'Wollongong Local Photo') + '</span>' +
            '<span class="placeholder-sub"' + subAttr + '>' + renderCmsHtml(m.placeholderSubtitle || 'Replace with consented local photograph') + '</span>' +
          '</div>' +
        '</div>';
    }

    var adminBtn = isAdminLoggedIn()
      ? '<button type="button" class="media-edit-btn js-edit-media" data-edit-media="' + escapeHtml(mediaKey) + '">Edit Photo</button>'
      : '';

    var captionHtml = showCaption
      ? '<figcaption class="media-caption-bar"><span' + capAttr + '>' + renderCmsHtml(m.caption || '') + '</span></figcaption>'
      : '';

    var sheenHtml = options.sheen ? '<div class="hero-photo-sheen" aria-hidden="true"></div>' : '';

    return '<figure class="media-frame ' + ratioClass + '" data-media-key="' + escapeHtml(mediaKey) + '">' +
      '<div class="media-visual">' + innerVisual + sheenHtml + adminBtn + '</div>' +
      captionHtml +
    '</figure>';
  }

  function renderNoticeAndArchive() {
    var noticeBar = document.getElementById('site-notice-bar');
    var archiveOverlay = document.getElementById('site-archive-overlay');
    if (noticeBar) {
      noticeBar.className = 'site-notice-bar hidden';
      noticeBar.innerHTML = '';
    }
    if (archiveOverlay) {
      archiveOverlay.className = 'site-archive-overlay hidden';
      archiveOverlay.innerHTML = '';
    }
  }

  function renderHeader(data, page) {
    var header = document.getElementById('site-header');
    if (!header) return;
    var navItems = data.navigation || [];

    var linksHtml = navItems.map(function (item, i) {
      if (item.visible === false) return '';
      var isEv = item.style === 'subsite' || (item.href && item.href.indexOf('events.html') !== -1);
      var isActive = (page === 'events' && isEv) ||
                     (page === 'home' && item.href === 'index.html#home');
      var href = item.href || '#';
      if (page === 'home' && href.indexOf('index.html#') === 0) {
        href = href.replace('index.html', '');
      }
      var cls = 'nav-link' + (isEv ? ' nav-subsite' : '') + (isActive ? ' active' : '');
      return '<a href="' + escapeHtml(safeUrl(href, '#')) + '" class="' + cls + '">' +
        '<span>' + escapeHtml(item.label) + '</span></a>';
    }).join('');

    header.innerHTML =
      '<div class="container header-inner">' +
        '<a href="' + (page === 'home' ? '#home' : 'index.html#home') + '" class="brand-link">' +
          renderBrandEmblem(data.brand) +
          '<span class="brand-text">' +
            '<span class="brand-title" data-cms-path="brand.siteTitle">' + renderCmsHtml(data.brand.siteTitle) + '</span>' +
            '<span class="brand-subtitle" data-cms-path="brand.regionSubtitle">' + renderCmsHtml(data.brand.regionSubtitle) + '</span>' +
          '</span>' +
        '</a>' +
        '<nav class="site-nav" id="primary-nav" aria-label="Main navigation">' + linksHtml + '</nav>' +
        '<button type="button" class="mobile-nav-toggle" id="mobile-nav-toggle" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="primary-nav">' +
          SVG.menu +
        '</button>' +
      '</div>';

    var toggle = document.getElementById('mobile-nav-toggle');
    var nav = document.getElementById('primary-nav');
    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        var open = nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      nav.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () {
          if (document.body.classList.contains('live-edit-active')) return;
          nav.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
        });
      });
    }
  }

  function renderFooter(data, page) {
    var footer = document.getElementById('site-footer');
    if (!footer) return;
    var soc = data.socials || {};
    var f = data.footer || {};
    var navItems = (data.navigation || []).filter(function (i) { return i.visible !== false; });
    var quickLinks = navItems.map(function (item) {
      var href = (page === 'home' && item.href.indexOf('index.html#') === 0)
        ? item.href.replace('index.html', '')
        : item.href;
      return '<li><a href="' + escapeHtml(safeUrl(href, '#')) + '">' + escapeHtml(item.label) + '</a></li>';
    }).join('');

    var logged = isAdminLoggedIn();
    var adminBtnLabel = logged ? 'Open Admin Studio' : 'Admin Login';

    footer.innerHTML =
      '<div class="container">' +
        '<div class="footer-grid">' +
          '<div>' +
            '<div class="brand-link" style="margin-bottom:0.85rem;">' +
              (data.brand.showEmblem === false ? '' : '<span class="brand-emblem" style="background:rgba(255,255,255,0.1);color:#fff;border-color:rgba(255,255,255,0.2);">' +
                (data.brand.emblem === 'custom' && data.brand.customLogoSrc
                  ? '<img src="' + escapeHtml(safeUrl(data.brand.customLogoSrc, '')) + '" alt="">'
                  : (data.brand.emblem === 'minimal-star' ? SVG.minimalStar() : (data.brand.emblem === 'ringstone-geo' ? SVG.ringstoneGeo() : SVG.nineStar()))) +
              '</span>') +
              '<span class="brand-text">' +
                '<span class="brand-title" style="color:#fff;" data-cms-path="brand.siteTitle">' + renderCmsHtml(data.brand.siteTitle) + '</span>' +
                '<span class="brand-subtitle" style="color:rgba(255,255,255,0.68);" data-cms-path="brand.regionSubtitle">' + renderCmsHtml(data.brand.regionSubtitle) + '</span>' +
              '</span>' +
            '</div>' +
            '<p data-cms-path="brand.footerTagline" style="font-size:0.88rem;line-height:1.6;">' + renderCmsHtml(data.brand.footerTagline || '') + '</p>' +
            '<p data-cms-path="brand.acknowledgement" style="font-size:0.8rem;color:rgba(255,255,255,0.62);margin-bottom:0;">' + renderCmsHtml(data.brand.acknowledgement || '') + '</p>' +
          '</div>' +
          '<div>' +
            '<h4 data-cms-path="footer.colExploreTitle">' + renderCmsHtml(f.colExploreTitle || 'Explore') + '</h4>' +
            '<ul class="footer-links-list">' + quickLinks + '</ul>' +
          '</div>' +
          '<div>' +
            '<h4 data-cms-path="footer.colConnectTitle">' + renderCmsHtml(f.colConnectTitle || 'Connect') + '</h4>' +
            '<ul class="footer-links-list">' +
              '<li><a href="' + escapeHtml(safeUrl(soc.facebook.url)) + '" class="js-social-link" data-social-key="facebook">Facebook (Placeholder)</a></li>' +
              '<li><a href="' + escapeHtml(safeUrl(soc.instagram.url)) + '" class="js-social-link" data-social-key="instagram">Instagram (Placeholder)</a></li>' +
              '<li><a href="' + escapeHtml(safeUrl(soc.whatsapp.url)) + '" class="js-social-link" data-social-key="whatsapp">WhatsApp Updates</a></li>' +
              '<li><a href="' + escapeHtml(safeUrl(soc.nationalSite ? soc.nationalSite.url : 'https://bahai.org.au', 'https://bahai.org.au')) + '" target="_blank" rel="noopener">bahai.org.au (Australia)</a></li>' +
              '<li><a href="' + escapeHtml(safeUrl(soc.globalSite ? soc.globalSite.url : 'https://www.bahai.org', 'https://www.bahai.org')) + '" target="_blank" rel="noopener">bahai.org (Worldwide)</a></li>' +
            '</ul>' +
          '</div>' +
          '<div>' +
            '<h4 data-cms-path="footer.colNationalTitle">' + renderCmsHtml(f.colNationalTitle || 'National Enquiries') + '</h4>' +
            '<p style="font-size:0.86rem;margin-bottom:0.45rem;"><span data-cms-path="footer.nationalOfficeLabel">' + renderCmsHtml(f.nationalOfficeLabel || 'Australian Bahá’í Community') + '</span><br>' +
            '<a href="mailto:' + escapeHtml(data.contact.nationalEmail) + '" data-cms-path="contact.nationalEmail">' + renderCmsHtml(data.contact.nationalEmail) + '</a><br>' +
            '<span data-cms-path="contact.nationalPhone">' + renderCmsHtml(data.contact.nationalPhone) + '</span></p>' +
            '<p data-cms-path="footer.nationalNote" style="font-size:0.8rem;color:rgba(255,255,255,0.62);margin:0;">' + renderCmsHtml(f.nationalNote || 'Site mock-up aligned with national branding. Local photos require subject consent.') + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="footer-bottom">' +
          '<span>&copy; ' + new Date().getFullYear() + ' ' + renderCmsHtml(data.brand.siteTitle) + ' &mdash; <span data-cms-path="footer.copyrightText">' + renderCmsHtml(f.copyrightText || 'Static Mock-up') + '</span></span>' +
          '<button type="button" class="footer-admin-trigger" id="footer-admin-login-btn" title="Shortcut: Ctrl+Shift+A">' +
            '<span>' + adminBtnLabel + '</span>' +
          '</button>' +
        '</div>' +
      '</div>';
  }

  function sectionAdminBarHtml(secId, label, theme, visible, index, total, isCustom) {
    if (!isAdminLoggedIn()) return '';
    return '<div class="section-admin-bar" data-sec-id="' + escapeHtml(secId) + '">' +
      '<span class="sec-label">' + escapeHtml(label) + '</span>' +
      '<button type="button" data-sec-act="up" ' + (index === 0 ? 'disabled' : '') + ' title="Move section up">Up</button>' +
      '<button type="button" data-sec-act="down" ' + (index === total - 1 ? 'disabled' : '') + ' title="Move section down">Down</button>' +
      '<button type="button" data-sec-act="toggle" title="' + (visible ? 'Hide section' : 'Show section') + '">' + (visible ? 'Hide' : 'Show') + '</button>' +
      (isCustom ? '<button type="button" data-sec-act="edit" title="Edit custom section">Edit</button><button type="button" data-sec-act="delete" title="Delete custom section">Remove</button>' : '') +
    '</div>';
  }

  function isPlaceholderSocial(url) {
    return !url || url.indexOf('#') === 0 || /placeholder/i.test(url);
  }

  function renderSocialCardLink(key, socItem, iconHtml) {
    if (!socItem) return '';
    var isPh = isPlaceholderSocial(socItem.url);
    var editBtn = isAdminLoggedIn()
      ? '<button type="button" class="social-edit-url-btn js-edit-social-url" data-social-key="' + escapeHtml(key) + '">Edit URL</button>'
      : '';
    return '<a href="' + escapeHtml(safeUrl(socItem.url, '#')) + '" class="social-card-link js-social-link" data-social-key="' + escapeHtml(key) + '"' +
      (isPh ? '' : ' target="_blank" rel="noopener"') + '>' +
      '<span class="social-icon-box ' + escapeHtml(key === 'nationalSite' ? 'national' : (key === 'globalSite' ? 'global' : key)) + '">' + iconHtml + '</span>' +
      '<span class="social-card-text">' +
        '<strong><span data-cms-path="socials.' + escapeHtml(key) + '.label">' + renderCmsHtml(socItem.label) + '</span></strong>' +
        '<span data-cms-path="socials.' + escapeHtml(key) + '.description">' + renderCmsHtml(socItem.description || socItem.handle || '') + '</span>' +
      '</span>' +
      editBtn +
    '</a>';
  }

  function renderActivityEventsPanel(activity, activityIndex) {
    var specificLabel = activity.specificBtnText || ('View ' + (activity.title || 'Events'));
    var allLabel = activity.allEventsBtnText || 'All Events';

    return '<div class="activity-events-panel">' +
      '<div class="activity-meta" style="margin-top:0;padding-top:0;border-top:0;margin-bottom:0.85rem;" data-cms-path="activities.items[' + activityIndex + '].meta">' + renderCmsHtml(activity.meta || 'Hosted across Wollongong — Enquire for dates') + '</div>' +
      '<div style="display:flex;gap:0.55rem;flex-wrap:wrap;align-items:center;">' +
        '<a href="events.html?activity=' + escapeHtml(activity.id) + '" class="btn btn-sm btn-primary js-go-events" data-activity-filter="' + escapeHtml(activity.id) + '"><span data-cms-path="activities.items[' + activityIndex + '].specificBtnText">' + renderCmsHtml(specificLabel) + '</span></a>' +
        '<a href="events.html" class="btn btn-sm btn-secondary js-go-events" data-activity-filter="all"><span data-cms-path="activities.items[' + activityIndex + '].allEventsBtnText">' + renderCmsHtml(allLabel) + '</span></a>' +
      '</div>' +
    '</div>';
  }

  function renderHomeSection(secId, data, index, total) {
    var meta = (data.sectionsMeta && data.sectionsMeta[secId]) || null;
    var customIdx = (data.customSections || []).findIndex(function (c) { return c.id === secId; });
    var custom = customIdx >= 0 ? data.customSections[customIdx] : null;
    if (!meta && !custom) return '';

    var visible = custom ? (custom.visible !== false) : (meta.visible !== false);
    var theme = custom ? (custom.theme || 'white') : (meta.theme || 'alabaster');
    var label = custom ? (custom.label || custom.title || 'Custom Section') : (meta.label || secId);

    if (!visible && !isAdminLoggedIn()) return '';

    var adminBar = sectionAdminBarHtml(secId, label, theme, visible, index, total, !!custom);
    var hiddenClass = visible ? '' : ' section-is-hidden';

    if (secId === 'hero') {
      var quotes = (data.hero.quotes && data.hero.quotes.length) ? data.hero.quotes : [{ text: '“The earth is but one country, and mankind its citizens.”', author: 'Bahá’u’lláh' }];
      if (currentQuoteIndex >= quotes.length) currentQuoteIndex = 0;
      var activeQ = quotes[currentQuoteIndex];

      return '<section id="home" class="page-section hero-section' + hiddenClass + '">' +
        adminBar +
        '<canvas id="hero-flair-canvas" class="hero-flair-canvas" aria-hidden="true"></canvas>' +
        '<div class="hero-cursor-glow" aria-hidden="true"></div>' +
        '<div class="container hero-grid">' +
          '<div>' +
            '<div class="hero-quote-card" id="hero-quote-rotator">' +
              '<div class="hero-quote-text" id="hero-quote-text" data-cms-path="hero.quotes[' + currentQuoteIndex + '].text">' + renderCmsHtml(activeQ.text) + '</div>' +
              '<div class="hero-quote-meta">' +
                '<span>&mdash; <span id="hero-quote-author" data-cms-path="hero.quotes[' + currentQuoteIndex + '].author">' + renderCmsHtml(activeQ.author) + '</span></span>' +
              '</div>' +
            '</div>' +
            '<span class="eyebrow" data-cms-path="hero.eyebrow">' + renderCmsHtml(data.hero.eyebrow) + '</span>' +
            '<h1 class="hero-title" data-cms-path="hero.title">' + renderCmsHtml(data.hero.title) + '</h1>' +
            '<p class="hero-lead" data-cms-path="hero.lead">' + renderCmsHtml(data.hero.lead) + '</p>' +
          '</div>' +
          '<div class="hero-media-wrap">' + renderMediaFrame('hero', { sheen: true }) + '</div>' +
        '</div>' +
      '</section>';
    }

    if (secId === 'about') {
      var principlesHtml = (data.about.principles || []).map(function (p, i) {
        return '<article class="feature-card">' +
          '<h3 data-cms-path="about.principles[' + i + '].title">' + renderCmsHtml(p.title) + '</h3>' +
          '<p data-cms-path="about.principles[' + i + '].description">' + renderCmsHtml(p.description || '') + '</p>' +
        '</article>';
      }).join('');

      return '<section id="about" class="page-section' + hiddenClass + '">' +
        adminBar +
        '<div class="container">' +
          '<div class="section-header">' +
            '<span class="eyebrow" data-cms-path="about.eyebrow">' + renderCmsHtml(data.about.eyebrow) + '</span>' +
            '<h2 class="section-title" data-cms-path="about.title">' + renderCmsHtml(data.about.title) + '</h2>' +
            '<p class="section-subtitle" data-cms-path="about.subtitle">' + renderCmsHtml(data.about.subtitle) + '</p>' +
          '</div>' +
          '<div class="cards-grid-3" style="margin-bottom:3.25rem;">' + principlesHtml + '</div>' +
          '<div class="split-grid">' +
            '<div>' +
              '<h3 style="font-size:clamp(1.45rem,2.4vw,1.95rem);" data-cms-path="about.splitTitle">' + renderCmsHtml(data.about.splitTitle) + '</h3>' +
              '<p data-cms-path="about.splitBody" style="color:var(--color-text-muted);">' + renderCmsHtml(data.about.splitBody) + '</p>' +
              '<div style="display:flex;gap:0.65rem;flex-wrap:wrap;align-items:center;">' +
                '<a href="' + escapeHtml(safeUrl(data.about.splitCtaHref, 'https://bahai.org.au')) + '" target="_blank" rel="noopener" class="btn btn-secondary"><span data-cms-path="about.splitCtaText">' + renderCmsHtml(data.about.splitCtaText) + '</span></a>' +
                '<a href="' + escapeHtml(safeUrl(data.about.globalCtaHref, 'https://www.bahai.org')) + '" target="_blank" rel="noopener" class="btn btn-secondary"><span data-cms-path="about.globalCtaText">' + renderCmsHtml(data.about.globalCtaText || 'Worldwide Bahá’í Community (bahai.org)') + '</span></a>' +
              '</div>' +
            '</div>' +
            '<div class="split-media">' + renderMediaFrame('aboutSplit') + '</div>' +
          '</div>' +
        '</div>' +
      '</section>';
    }

    if (secId === 'activities') {
      var actCards = (data.activities.items || []).map(function (item, i) {
        return '<article class="activity-card">' +
          renderMediaFrame(item.mediaKey || 'actDevotional', { ratio: 'card', hideCaption: false }) +
          '<div class="activity-card-body">' +
            '<span class="plain-kicker" style="align-self:flex-start;margin-bottom:0.25rem;" data-cms-path="activities.items[' + i + '].badge">' + renderCmsHtml(item.badge || 'Local') + '</span>' +
            '<h3 data-cms-path="activities.items[' + i + '].title">' + renderCmsHtml(item.title) + '</h3>' +
            '<p data-cms-path="activities.items[' + i + '].description">' + renderCmsHtml(item.description || '') + '</p>' +
            renderActivityEventsPanel(item, i, data) +
          '</div>' +
        '</article>';
      }).join('');

      return '<section id="activities" class="page-section' + hiddenClass + '">' +
        adminBar +
        '<div class="container">' +
          '<div class="section-header">' +
            '<span class="eyebrow" data-cms-path="activities.eyebrow">' + renderCmsHtml(data.activities.eyebrow) + '</span>' +
            '<h2 class="section-title" data-cms-path="activities.title">' + renderCmsHtml(data.activities.title) + '</h2>' +
            '<p class="section-subtitle" data-cms-path="activities.subtitle">' + renderCmsHtml(data.activities.subtitle) + '</p>' +
          '</div>' +
          '<div class="cards-grid-2">' + actCards + '</div>' +
        '</div>' +
      '</section>';
    }

    if (secId === 'quote') {
      return '<section class="page-section' + hiddenClass + '" style="padding:4rem 0;">' +
        adminBar +
        '<div class="container">' +
          '<div class="quote-banner">' +
            '<blockquote data-cms-path="quoteBanner.quote">' + renderCmsHtml(data.quoteBanner.quote) + '</blockquote>' +
            '<cite data-cms-path="quoteBanner.author">' + renderCmsHtml(data.quoteBanner.author) + '</cite>' +
            '<div style="font-size:0.84rem;opacity:0.72;margin-top:0.3rem;" data-cms-path="quoteBanner.subnote">' + renderCmsHtml(data.quoteBanner.subnote || '') + '</div>' +
          '</div>' +
        '</div>' +
      '</section>';
    }

    if (secId === 'getInvolved') {
      var soc = data.socials || {};
      var gi = data.getInvolved;
      return '<section id="get-involved" class="page-section theme-' + escapeHtml(theme) + hiddenClass + '">' +
        adminBar +
        '<div class="container">' +
          '<div class="section-header">' +
            '<span class="eyebrow" data-cms-path="getInvolved.eyebrow">' + renderCmsHtml(gi.eyebrow) + '</span>' +
            '<h2 class="section-title" data-cms-path="getInvolved.title">' + renderCmsHtml(gi.title) + '</h2>' +
            '<p class="section-subtitle" data-cms-path="getInvolved.subtitle">' + renderCmsHtml(gi.subtitle) + '</p>' +
          '</div>' +
          '<div class="involved-layout">' +
            '<div class="connect-channels-card">' +
              '<h3 data-cms-path="getInvolved.channelsTitle">' + renderCmsHtml(gi.channelsTitle) + '</h3>' +
              '<p data-cms-path="getInvolved.channelsBody" style="color:var(--color-text-muted);font-size:0.95rem;">' + renderCmsHtml(gi.channelsBody || '') + '</p>' +
              '<div class="channel-list">' +
                renderSocialCardLink('facebook', soc.facebook, SVG.facebook) +
                renderSocialCardLink('instagram', soc.instagram, SVG.instagram) +
                renderSocialCardLink('whatsapp', soc.whatsapp, SVG.whatsapp) +
                renderSocialCardLink('nationalSite', soc.nationalSite, SVG.globe) +
                renderSocialCardLink('globalSite', soc.globalSite, SVG.globe) +
              '</div>' +
            '</div>' +
            '<div class="form-card">' +
              '<h3 data-cms-path="getInvolved.formTitle">' + renderCmsHtml(gi.formTitle) + '</h3>' +
              '<p data-cms-path="getInvolved.formSubtitle" style="color:var(--color-text-muted);font-size:0.92rem;margin-bottom:1.25rem;">' + renderCmsHtml(gi.formSubtitle || '') + '</p>' +
              '<form id="signup-form" novalidate>' +
                '<div class="form-group">' +
                  '<span class="form-label" data-cms-path="getInvolved.channelsPrompt">' + renderCmsHtml(gi.channelsPrompt || 'I would like to receive:') + '</span>' +
                  '<div class="checkbox-card-group">' +
                    '<label class="checkbox-card"><input type="checkbox" name="channels" value="WhatsApp Updates" checked><span><strong data-cms-path="getInvolved.optWhatsappTitle">' + renderCmsHtml(gi.optWhatsappTitle || 'WhatsApp Updates') + '</strong><br><small data-cms-path="getInvolved.optWhatsappSub">' + renderCmsHtml(gi.optWhatsappSub || 'Local invitations & reminders') + '</small></span></label>' +
                    '<label class="checkbox-card"><input type="checkbox" name="channels" value="Email Updates" checked><span><strong data-cms-path="getInvolved.optEmailTitle">' + renderCmsHtml(gi.optEmailTitle || 'Email Updates') + '</strong><br><small data-cms-path="getInvolved.optEmailSub">' + renderCmsHtml(gi.optEmailSub || 'Occasional local invitations & news') + '</small></span></label>' +
                  '</div>' +
                '</div>' +
                '<div class="form-grid-2">' +
                  '<div class="form-group">' +
                    '<label class="form-label" for="su-name"><span data-cms-path="getInvolved.labelName">' + renderCmsHtml(gi.labelName || 'Full Name *') + '</span></label>' +
                    '<input class="form-control" id="su-name" name="name" type="text" required placeholder="e.g. Sarah Jenkins">' +
                  '</div>' +
                  '<div class="form-group">' +
                    '<label class="form-label" for="su-suburb"><span data-cms-path="getInvolved.labelSuburb">' + renderCmsHtml(gi.labelSuburb || 'Suburb (Optional)') + '</span></label>' +
                    '<input class="form-control" id="su-suburb" name="suburb" type="text" placeholder="e.g. Figtree, Thirroul">' +
                  '</div>' +
                '</div>' +
                '<div class="form-grid-2">' +
                  '<div class="form-group">' +
                    '<label class="form-label" for="su-email"><span data-cms-path="getInvolved.labelEmail">' + renderCmsHtml(gi.labelEmail || 'Email Address *') + '</span></label>' +
                    '<input class="form-control" id="su-email" name="email" type="email" required placeholder="you@example.com">' +
                  '</div>' +
                  '<div class="form-group">' +
                    '<label class="form-label" for="su-phone"><span data-cms-path="getInvolved.labelPhone">' + renderCmsHtml(gi.labelPhone || 'WhatsApp Mobile') + '</span></label>' +
                    '<input class="form-control" id="su-phone" name="phone" type="tel" placeholder="04XX XXX XXX">' +
                  '</div>' +
                '</div>' +
                '<div class="form-group">' +
                  '<label class="form-label" for="su-interest"><span data-cms-path="getInvolved.labelInterest">' + renderCmsHtml(gi.labelInterest || 'Interests (Optional)') + '</span></label>' +
                  '<select class="form-control" id="su-interest" name="subject">' +
                    '<option value="General community updates">General community updates</option>' +
                    '<option value="Devotional gatherings">Devotional gatherings</option>' +
                    '<option value="Children’s classes">Children’s classes</option>' +
                    '<option value="Junior youth group">Junior youth group</option>' +
                    '<option value="Study circles">Study circles</option>' +
                  '</select>' +
                '</div>' +
                '<label class="consent-check">' +
                  '<input type="checkbox" id="su-consent" required>' +
                  '<span data-cms-path="getInvolved.formConsentLabel">' + renderCmsHtml(gi.formConsentLabel) + '</span>' +
                '</label>' +
                '<button type="submit" class="btn btn-primary btn-block"><span data-cms-path="getInvolved.formSubmitText">' + renderCmsHtml(gi.formSubmitText) + '</span></button>' +
                '<div id="signup-feedback" class="form-feedback hidden" role="status"></div>' +
              '</form>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>';
    }

    if (secId === 'contact') {
      var c = data.contact;
      var s = data.socials;
      return '<section id="contact" class="page-section theme-' + escapeHtml(theme) + hiddenClass + '">' +
        adminBar +
        '<div class="container">' +
          '<div class="section-header">' +
            '<span class="eyebrow" data-cms-path="contact.eyebrow">' + renderCmsHtml(c.eyebrow) + '</span>' +
            '<h2 class="section-title" data-cms-path="contact.title">' + renderCmsHtml(c.title) + '</h2>' +
            '<p class="section-subtitle" data-cms-path="contact.subtitle">' + renderCmsHtml(c.subtitle) + '</p>' +
          '</div>' +
          '<div class="contact-grid">' +
            '<div class="contact-info-card">' +
              '<h3 data-cms-path="contact.assemblyTitle">' + renderCmsHtml(c.assemblyTitle) + '</h3>' +
              '<div class="contact-item">' +
                '<span class="contact-item-icon">' + SVG.pin + '</span>' +
                '<div><strong data-cms-path="contact.labelRegion">' + renderCmsHtml(c.labelRegion || 'Region') + '</strong><span data-cms-path="contact.serviceArea">' + renderCmsHtml(c.serviceArea) + '</span><br><small style="color:var(--color-text-muted);" data-cms-path="contact.meetingNote">' + renderCmsHtml(c.meetingNote) + '</small></div>' +
              '</div>' +
              '<div class="contact-item">' +
                '<span class="contact-item-icon">' + SVG.mail + '</span>' +
                '<div><strong data-cms-path="contact.labelEmail">' + renderCmsHtml(c.labelEmail || 'Local Email') + '</strong><a href="mailto:' + escapeHtml(c.localEmail) + '" data-cms-path="contact.localEmail">' + renderCmsHtml(c.localEmail) + '</a><br><small style="color:#8F5B0B;" data-cms-path="contact.localEmailNote">' + renderCmsHtml(c.localEmailNote) + '</small></div>' +
              '</div>' +
              '<div class="contact-item">' +
                '<span class="contact-item-icon">' + SVG.phone + '</span>' +
                '<div><strong data-cms-path="contact.labelPhone">' + renderCmsHtml(c.labelPhone || 'Local Phone') + '</strong><span data-cms-path="contact.localPhone">' + renderCmsHtml(c.localPhone) + '</span><br><small style="color:#8F5B0B;" data-cms-path="contact.localPhoneNote">' + renderCmsHtml(c.localPhoneNote) + '</small></div>' +
              '</div>' +
              '<div class="contact-national-box">' +
                '<strong style="display:block;color:var(--color-primary);margin-bottom:0.25rem;" data-cms-path="contact.nationalTitle">' + renderCmsHtml(c.nationalTitle) + '</strong>' +
                '<p style="margin-bottom:0.45rem;font-size:0.86rem;color:var(--color-text-muted);" data-cms-path="contact.nationalBody">' + renderCmsHtml(c.nationalBody) + '</p>' +
                '<div style="font-size:0.88rem;font-weight:600;margin-bottom:0.4rem;">Email: <a href="mailto:' + escapeHtml(c.nationalEmail) + '" data-cms-path="contact.nationalEmail">' + renderCmsHtml(c.nationalEmail) + '</a> &nbsp;|&nbsp; Phone: <span data-cms-path="contact.nationalPhone">' + renderCmsHtml(c.nationalPhone) + '</span></div>' +
                '<div style="font-size:0.85rem;">Official Sites: <a href="https://bahai.org.au" target="_blank" rel="noopener">bahai.org.au</a> &nbsp;|&nbsp; <a href="https://www.bahai.org" target="_blank" rel="noopener">bahai.org</a></div>' +
              '</div>' +
              '<div class="social-pill-row">' +
                '<a class="social-pill js-social-link" data-social-key="facebook" href="' + escapeHtml(safeUrl(s.facebook.url)) + '">' + SVG.facebook + ' Facebook</a>' +
                '<a class="social-pill js-social-link" data-social-key="instagram" href="' + escapeHtml(safeUrl(s.instagram.url)) + '">' + SVG.instagram + ' Instagram</a>' +
                '<a class="social-pill" href="' + escapeHtml(safeUrl(s.nationalSite ? s.nationalSite.url : 'https://bahai.org.au', 'https://bahai.org.au')) + '" target="_blank" rel="noopener">' + SVG.globe + ' bahai.org.au</a>' +
                '<a class="social-pill" href="' + escapeHtml(safeUrl(s.globalSite ? s.globalSite.url : 'https://www.bahai.org', 'https://www.bahai.org')) + '" target="_blank" rel="noopener">' + SVG.globe + ' bahai.org</a>' +
              '</div>' +
            '</div>' +
            '<div class="form-card">' +
              '<h3 data-cms-path="contact.formTitle">' + renderCmsHtml(c.formTitle) + '</h3>' +
              '<p data-cms-path="contact.formSubtitle" style="color:var(--color-text-muted);font-size:0.92rem;margin-bottom:1.25rem;">' + renderCmsHtml(c.formSubtitle) + '</p>' +
              '<form id="contact-form" novalidate>' +
                '<div class="form-grid-2">' +
                  '<div class="form-group">' +
                    '<label class="form-label" for="ct-name"><span data-cms-path="contact.labelFormName">' + renderCmsHtml(c.labelFormName || 'Your Name *') + '</span></label>' +
                    '<input class="form-control" id="ct-name" name="name" type="text" required placeholder="Full name">' +
                  '</div>' +
                  '<div class="form-group">' +
                    '<label class="form-label" for="ct-email"><span data-cms-path="contact.labelFormEmail">' + renderCmsHtml(c.labelFormEmail || 'Email Address *') + '</span></label>' +
                    '<input class="form-control" id="ct-email" name="email" type="email" required placeholder="you@example.com">' +
                  '</div>' +
                '</div>' +
                '<div class="form-group">' +
                  '<label class="form-label" for="ct-subject"><span data-cms-path="contact.labelFormSubject">' + renderCmsHtml(c.labelFormSubject || 'Subject') + '</span></label>' +
                  '<input class="form-control" id="ct-subject" name="subject" type="text" placeholder="e.g. Visiting a devotional gathering">' +
                '</div>' +
                '<div class="form-group">' +
                  '<label class="form-label" for="ct-message"><span data-cms-path="contact.labelFormMessage">' + renderCmsHtml(c.labelFormMessage || 'Message *') + '</span></label>' +
                  '<textarea class="form-control" id="ct-message" name="message" required rows="4" placeholder="How can we help?"></textarea>' +
                '</div>' +
                '<button type="submit" class="btn btn-primary btn-block"><span data-cms-path="contact.formSubmitText">' + renderCmsHtml(c.formSubmitText) + '</span></button>' +
                '<div id="contact-feedback" class="form-feedback hidden" role="status"></div>' +
              '</form>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>';
    }

    if (custom) {
      var pBase = 'customSections[' + customIdx + ']';
      var customBody = '';
      if (custom.layout === 'split') {
        customBody = '<div class="split-grid">' +
          '<div>' +
            (custom.eyebrow ? '<span class="eyebrow" data-cms-path="' + pBase + '.eyebrow">' + renderCmsHtml(custom.eyebrow) + '</span>' : '') +
            '<h2 data-cms-path="' + pBase + '.title">' + renderCmsHtml(custom.title || 'Custom Section') + '</h2>' +
            '<div data-cms-path="' + pBase + '.body">' + renderCmsHtml(custom.body || '<p>Edit this section inside Admin Studio.</p>') + '</div>' +
            (custom.ctaText ? '<a class="btn btn-primary" href="' + escapeHtml(safeUrl(custom.ctaHref, '#')) + '"><span data-cms-path="' + pBase + '.ctaText">' + renderCmsHtml(custom.ctaText) + '</span></a>' : '') +
          '</div>' +
          '<div class="split-media">' + renderMediaFrame(custom.mediaKey || 'hero') + '</div>' +
        '</div>';
      } else if (custom.layout === 'cards') {
        var cards = (custom.cards || []).map(function (card, k) {
          return '<article class="feature-card">' +
            '<h3 data-cms-path="' + pBase + '.cards[' + k + '].title">' + renderCmsHtml(card.title || '') + '</h3>' +
            '<p data-cms-path="' + pBase + '.cards[' + k + '].text">' + renderCmsHtml(card.text || '') + '</p>' +
          '</article>';
        }).join('');
        customBody = '<div class="section-header">' +
            (custom.eyebrow ? '<span class="eyebrow" data-cms-path="' + pBase + '.eyebrow">' + renderCmsHtml(custom.eyebrow) + '</span>' : '') +
            '<h2 class="section-title" data-cms-path="' + pBase + '.title">' + renderCmsHtml(custom.title || 'Custom Grid') + '</h2>' +
            (custom.body ? '<p class="section-subtitle" data-cms-path="' + pBase + '.body">' + renderCmsHtml(custom.body) + '</p>' : '') +
          '</div>' +
          '<div class="cards-grid-3">' + cards + '</div>';
      } else if (custom.layout === 'callout') {
        customBody = '<div class="quote-banner">' +
            '<blockquote data-cms-path="' + pBase + '.body">' + renderCmsHtml(custom.body || custom.title || '') + '</blockquote>' +
            (custom.eyebrow ? '<cite data-cms-path="' + pBase + '.eyebrow">' + renderCmsHtml(custom.eyebrow) + '</cite>' : '') +
            (custom.ctaText ? '<div style="margin-top:1.25rem;"><a class="btn btn-primary" href="' + escapeHtml(safeUrl(custom.ctaHref, '#')) + '"><span data-cms-path="' + pBase + '.ctaText">' + renderCmsHtml(custom.ctaText) + '</span></a></div>' : '') +
          '</div>';
      } else if (custom.layout === 'faq') {
        var faqs = (custom.cards || []).map(function (f, k) {
          return '<details class="faq-item"><summary><span data-cms-path="' + pBase + '.cards[' + k + '].title">' + renderCmsHtml(f.title || 'Question') + '</span></summary><div class="faq-answer" data-cms-path="' + pBase + '.cards[' + k + '].text">' + renderCmsHtml(f.text || '') + '</div></details>';
        }).join('');
        customBody = '<div class="section-header">' +
            (custom.eyebrow ? '<span class="eyebrow" data-cms-path="' + pBase + '.eyebrow">' + renderCmsHtml(custom.eyebrow) + '</span>' : '') +
            '<h2 class="section-title" data-cms-path="' + pBase + '.title">' + renderCmsHtml(custom.title || 'Frequently Asked Questions') + '</h2>' +
          '</div><div class="faq-list">' + faqs + '</div>';
      } else {
        customBody = (custom.title ? '<h2 class="section-title" style="margin-bottom:1.25rem;" data-cms-path="' + pBase + '.title">' + renderCmsHtml(custom.title) + '</h2>' : '') +
          '<div>' + (custom.html || '') + '</div>';
      }

      return '<section id="' + escapeHtml(custom.id) + '" class="page-section theme-' + escapeHtml(theme) + hiddenClass + '">' +
        adminBar +
        '<div class="container">' + customBody + '</div>' +
      '</section>';
    }

    return '';
  }

  function renderHome(data) {
    var main = document.getElementById('main-content');
    if (!main) return;
    var order = Array.isArray(data.homeSectionsOrder) ? data.homeSectionsOrder : ['hero', 'about', 'activities', 'quote', 'getInvolved', 'contact'];
    var html = order.map(function (secId, idx) {
      return renderHomeSection(secId, data, idx, order.length);
    }).join('');
    if (isAdminLoggedIn()) {
      html += '<section class="page-section theme-alabaster" style="padding:2rem 0;text-align:center;">' +
        '<div class="container">' +
          '<button type="button" class="btn btn-secondary" id="canvas-add-section-btn">+ Add Custom Section to Page</button>' +
        '</div>' +
      '</section>';
    }
    main.innerHTML = html;
    bindQuoteRotator(data);
    bindHomeForms();
    bindEventViewButtons();
    bindHeroFlair(data);
  }

  function cleanupHeroFlair() {
    if (typeof heroFlairCleanup === 'function') {
      heroFlairCleanup();
      heroFlairCleanup = null;
    }
  }

  function bindHeroFlair(data) {
    cleanupHeroFlair();
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var hero = document.getElementById('home');
    var canvas = document.getElementById('hero-flair-canvas');
    if (!hero || !canvas || !canvas.getContext) return;

    var ctx = canvas.getContext('2d');
    var theme = (data && data.theme) || {};
    var goldRgb = hexToRgb(theme.gold || '#C59B43');
    var primaryRgb = hexToRgb(theme.primary || '#0D4A82');
    var width = 0;
    var height = 0;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rafId = null;
    var destroyed = false;
    var pointer = { x: 0, y: 0, active: false, lastX: 0, lastY: 0, lastMoveAt: 0 };
    var ripples = [];
    var particles = [];
    var starTarget = 0;
    var starMorph = 0;
    var starCx = 0;
    var starCy = 0;
    var starNodes = [];
    var starAngle = -Math.PI / 2;
    var STAR_IDLE_MS = 380;
    var STAR_RADIUS = 78;

    function beginReleaseStar() {
      if (starTarget === 0) return;
      starTarget = 0;
    }

    function finishReleaseStar() {
      for (var i = 0; i < starNodes.length; i++) {
        var n = starNodes[i];
        var spd = Math.sqrt(n.vx * n.vx + n.vy * n.vy);
        if (spd < 0.22) {
          var ang = Math.random() * Math.PI * 2;
          n.vx = Math.cos(ang) * 0.35;
          n.vy = Math.sin(ang) * 0.35;
        }
        n._starSlot = -1;
      }
      starNodes = [];
      starTarget = 0;
      starMorph = 0;
    }

    function engageStar() {
      if (particles.length < 9) return;
      starCx = pointer.x;
      starCy = pointer.y;
      if (starNodes.length !== 9) {
        var i;
        for (i = 0; i < particles.length; i++) {
          particles[i]._starSlot = -1;
        }
        var ranked = particles.slice().sort(function (a, b) {
          var dax = a.x - starCx;
          var day = a.y - starCy;
          var dbx = b.x - starCx;
          var dby = b.y - starCy;
          return (dax * dax + day * day) - (dbx * dbx + dby * dby);
        });
        var chosen = ranked.slice(0, 9);
        chosen.sort(function (a, b) {
          var aa = Math.atan2(a.y - starCy, a.x - starCx);
          var ab = Math.atan2(b.y - starCy, b.x - starCx);
          return aa - ab;
        });
        for (i = 0; i < chosen.length; i++) {
          chosen[i]._starSlot = i;
        }
        starNodes = chosen;
        starAngle = -Math.PI / 2;
      }
      starTarget = 1;
    }

    function makeParticles() {
      particles = [];
      starTarget = 0;
      starMorph = 0;
      starNodes = [];
      var count = width < 760 ? 36 : 58;
      for (var i = 0; i < count; i++) {
        var isGold = i % 2 === 0;
        var angle = Math.random() * Math.PI * 2;
        var speed = 0.2 + Math.random() * 0.35;
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 3.0 + Math.random() * 3.4,
          isGold: isGold,
          alpha: 0.48 + Math.random() * 0.34,
          _starSlot: -1
        });
      }
    }

    function resize() {
      var rect = hero.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!particles.length) {
        makeParticles();
      } else {
        for (var i = 0; i < particles.length; i++) {
          if (particles[i].x > width) particles[i].x = Math.random() * width;
          if (particles[i].y > height) particles[i].y = Math.random() * height;
        }
      }
    }

    function onHeroMove(e) {
      var rect = hero.getBoundingClientRect();
      var lx = e.clientX - rect.left;
      var ly = e.clientY - rect.top;
      var mdx = lx - pointer.lastX;
      var mdy = ly - pointer.lastY;
      var moveDist = Math.sqrt(mdx * mdx + mdy * mdy);
      if (!pointer.active || moveDist > 6) {
        pointer.lastX = lx;
        pointer.lastY = ly;
        pointer.lastMoveAt = Date.now();
        beginReleaseStar();
      }
      pointer.x = lx;
      pointer.y = ly;
      pointer.active = true;
      hero.style.setProperty('--mx', lx.toFixed(1) + 'px');
      hero.style.setProperty('--my', ly.toFixed(1) + 'px');
      hero.classList.add('cursor-in');
    }

    function onHeroLeave() {
      pointer.active = false;
      beginReleaseStar();
      hero.classList.remove('cursor-in');
    }

    function onHeroClick(e) {
      if (e.target.closest('a, button, input, select, textarea, label, [contenteditable="true"], .section-admin-bar')) return;
      var rect = hero.getBoundingClientRect();
      var cx = e.clientX - rect.left;
      var cy = e.clientY - rect.top;
      beginReleaseStar();
      pointer.lastMoveAt = Date.now();
      ripples.push({ x: cx, y: cy, r: 6, maxR: 260, alpha: 0.65 });
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var dx = p.x - cx;
        var dy = p.y - cy;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 0.5 && dist < 220) {
          var force = (1 - dist / 220) * 2.4;
          p.vx += (dx / dist) * force;
          p.vy += (dy / dist) * force;
        }
      }
    }

    function tick() {
      if (destroyed) return;
      ctx.clearRect(0, 0, width, height);

      var i, j, k, p, p2, dx, dy, dist, rgb, linkAlpha;

      // Refresh theme colors smoothly if Admin Studio live-edits the palette
      var liveTheme = window.CMSStore.getData().theme || theme;
      goldRgb = hexToRgb(liveTheme.gold || '#C59B43');
      primaryRgb = hexToRgb(liveTheme.primary || '#0D4A82');

      // Form 9-pointed star once cursor stays idle
      if (pointer.active && starTarget === 0 && (Date.now() - pointer.lastMoveAt >= STAR_IDLE_MS)) {
        engageStar();
      }

      // Smooth continuous morph factor (cubic smoothstep)
      if (starTarget === 1) {
        starMorph += (1 - starMorph) * 0.065;
        if (starMorph > 0.996) starMorph = 1;
      } else if (starMorph > 0) {
        starMorph += (0 - starMorph) * 0.085;
        if (starMorph < 0.008) {
          finishReleaseStar();
        }
      }
      var ease = starMorph * starMorph * (3 - 2 * starMorph);
      if (ease > 0.01) {
        starAngle += 0.0036 * ease;
      }

      // Update & draw ripples
      for (i = ripples.length - 1; i >= 0; i--) {
        var rip = ripples[i];
        rip.r += 3.2;
        rip.alpha *= 0.968;
        if (rip.r >= rip.maxR || rip.alpha < 0.012) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, rip.r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + goldRgb.r + ',' + goldRgb.g + ',' + goldRgb.b + ',' + rip.alpha.toFixed(3) + ')';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        if (rip.r > 24) {
          ctx.beginPath();
          ctx.arc(rip.x, rip.y, rip.r - 18, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(' + primaryRgb.r + ',' + primaryRgb.g + ',' + primaryRgb.b + ',' + (rip.alpha * 0.55).toFixed(3) + ')';
          ctx.lineWidth = 1.3;
          ctx.stroke();
        }
      }

      // Pass 1: gentle orb-to-orb repulsion (smoothly scaled down between star nodes)
      for (i = 0; i < particles.length; i++) {
        p = particles[i];
        for (j = i + 1; j < particles.length; j++) {
          p2 = particles[j];
          var bothStar = (p._starSlot >= 0 && p2._starSlot >= 0);
          var repScale = bothStar ? (1 - ease) : 1;
          if (repScale <= 0.01) continue;
          dx = p.x - p2.x;
          dy = p.y - p2.y;
          dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 0.5 && dist < 58) {
            var sep = (1 - dist / 58) * 0.095 * repScale;
            p.vx += (dx / dist) * sep;
            p.vy += (dy / dist) * sep;
            p2.vx -= (dx / dist) * sep;
            p2.vy -= (dy / dist) * sep;
          }
        }
      }

      // Pass 2: blended cursor homing / close repel / smooth star morph
      for (i = 0; i < particles.length; i++) {
        p = particles[i];
        if (p._starSlot >= 0 && starNodes.length === 9 && ease > 0) {
          var theta = starAngle + p._starSlot * ((Math.PI * 2) / 9);
          var tx = starCx + Math.cos(theta) * STAR_RADIUS;
          var ty = starCy + Math.sin(theta) * STAR_RADIUS;
          var sdx = tx - p.x;
          var sdy = ty - p.y;
          if (starTarget === 1) {
            var stiffness = 0.02 + ease * 0.068;
            var damp = 0.94 - ease * 0.14;
            p.vx = (p.vx + sdx * stiffness) * damp;
            p.vy = (p.vy + sdy * stiffness) * damp;
          } else {
            // Smooth dissolving bloom away from anchored center
            var relStiff = ease * 0.022;
            p.vx = (p.vx + sdx * relStiff) * 0.94;
            p.vy = (p.vy + sdy * relStiff) * 0.94;
            var odx = p.x - starCx;
            var ody = p.y - starCy;
            var odist = Math.sqrt(odx * odx + ody * ody);
            if (odist > 0.5) {
              var bloom = 0.035 * (1 - ease);
              p.vx += (odx / odist) * bloom;
              p.vy += (ody / odist) * bloom;
            }
          }
          var sspd = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
          if (sspd > 4.2) {
            p.vx = (p.vx / sspd) * 4.2;
            p.vy = (p.vy / sspd) * 4.2;
          }
          p.x += p.vx;
          p.y += p.vy;
          if (ease < 0.25) {
            if (p.x < -12) p.x = width + 12;
            if (p.x > width + 12) p.x = -12;
            if (p.y < -12) p.y = height + 12;
            if (p.y > height + 12) p.y = -12;
          }
          continue;
        }

        if (pointer.active) {
          dx = pointer.x - p.x;
          dy = pointer.y - p.y;
          dist = Math.sqrt(dx * dx + dy * dy);
          var freeWeight = 1 - ease;
          // Star halo clearance push blended smoothly in with ease
          if (ease > 0.01 && dist < 130) {
            if (dist < 0.5) {
              dx = 1;
              dy = 0;
              dist = 1;
            }
            var frameRepel = (1 - dist / 130) * 0.16 * ease;
            p.vx -= (dx / dist) * frameRepel;
            p.vy -= (dy / dist) * frameRepel;
          }
          // Normal cursor homing & close-range repel blended smoothly out with (1 - ease)
          if (freeWeight > 0.01) {
            if (dist < 68) {
              if (dist < 0.5) {
                dx = 1;
                dy = 0;
                dist = 1;
              }
              var repel = (1 - dist / 68) * 0.42 * freeWeight;
              p.vx -= (dx / dist) * repel;
              p.vy -= (dy / dist) * repel;
            } else if (dist >= 72 && dist < 290) {
              var pull = (1 - (dist - 72) / (290 - 72)) * 0.15 * freeWeight;
              p.vx += (dx / dist) * pull;
              p.vy += (dy / dist) * pull;
            }
          }
        }

        // Smooth speed cap and gentle damping so motion stays lively
        var spd = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
        if (spd > 3.6) {
          p.vx = (p.vx / spd) * 3.6;
          p.vy = (p.vy / spd) * 3.6;
        } else if (spd > 0.65) {
          p.vx *= 0.965;
          p.vy *= 0.965;
        } else if (spd < 0.18 && spd > 0.001) {
          p.vx *= 1.03;
          p.vy *= 1.03;
        }

        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;
        if (p.y < -12) p.y = height + 12;
        if (p.y > height + 12) p.y = -12;
      }

      // Draw ambient mote-to-mote constellation threads (smooth cross-fade on star nodes)
      for (i = 0; i < particles.length; i++) {
        p = particles[i];
        for (j = i + 1; j < particles.length; j++) {
          p2 = particles[j];
          var involvesStar = (p._starSlot >= 0 || p2._starSlot >= 0);
          var ambFade = involvesStar ? (1 - ease) : 1;
          if (ambFade <= 0.01) continue;
          dx = p.x - p2.x;
          dy = p.y - p2.y;
          dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 145) {
            linkAlpha = (1 - dist / 145) * 0.42 * ambFade;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = 'rgba(' + primaryRgb.r + ',' + primaryRgb.g + ',' + primaryRgb.b + ',' + linkAlpha.toFixed(3) + ')';
            ctx.lineWidth = 1.35;
            ctx.stroke();
          }
        }
      }

      // Draw silky 9-pointed star geometry coupled to convergence + ease
      if (starNodes.length === 9 && ease > 0.01) {
        var totalErr = 0;
        for (k = 0; k < 9; k++) {
          var node = starNodes[k];
          var nTheta = starAngle + node._starSlot * ((Math.PI * 2) / 9);
          var ntx = starCx + Math.cos(nTheta) * STAR_RADIUS;
          var nty = starCy + Math.sin(nTheta) * STAR_RADIUS;
          var ndx = node.x - ntx;
          var ndy = node.y - nty;
          totalErr += Math.sqrt(ndx * ndx + ndy * ndy);
        }
        var avgErr = totalErr / 9;
        var fit = Math.max(0, Math.min(1, 1 - avgErr / 110));
        var starLineAlpha = ease * (0.15 + 0.85 * fit);

        // Delicate inner {9/4} accent star
        ctx.beginPath();
        for (k = 0; k < 9; k++) {
          var sA = starNodes[k];
          var sB = starNodes[(k + 4) % 9];
          ctx.moveTo(sA.x, sA.y);
          ctx.lineTo(sB.x, sB.y);
        }
        ctx.strokeStyle = 'rgba(' + primaryRgb.r + ',' + primaryRgb.g + ',' + primaryRgb.b + ',' + (0.26 * starLineAlpha).toFixed(3) + ')';
        ctx.lineWidth = 1.0;
        ctx.stroke();

        // Three interlocking golden equilateral triangles (classic 9-pointed star)
        ctx.beginPath();
        for (k = 0; k < 9; k++) {
          var tA = starNodes[k];
          var tB = starNodes[(k + 3) % 9];
          ctx.moveTo(tA.x, tA.y);
          ctx.lineTo(tB.x, tB.y);
        }
        ctx.strokeStyle = 'rgba(' + goldRgb.r + ',' + goldRgb.g + ',' + goldRgb.b + ',' + (0.82 * starLineAlpha).toFixed(3) + ')';
        ctx.lineWidth = 2.0;
        ctx.stroke();
      }

      // Draw cursor-to-mote threads (cross-fading out smoothly into star) + luminous orbs
      for (i = 0; i < particles.length; i++) {
        p = particles[i];
        if (pointer.active && ease < 0.98) {
          dx = pointer.x - p.x;
          dy = pointer.y - p.y;
          dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 210) {
            linkAlpha = (1 - dist / 210) * 0.72 * (1 - ease);
            ctx.beginPath();
            ctx.moveTo(pointer.x, pointer.y);
            ctx.lineTo(p.x, p.y);
            ctx.strokeStyle = 'rgba(' + goldRgb.r + ',' + goldRgb.g + ',' + goldRgb.b + ',' + linkAlpha.toFixed(3) + ')';
            ctx.lineWidth = 1.85;
            ctx.stroke();
          }
        }
        var starBlend = (p._starSlot >= 0 && starNodes.length === 9) ? ease : 0;
        var baseRgb = p.isGold ? goldRgb : primaryRgb;
        var drawR = Math.round(baseRgb.r + (goldRgb.r - baseRgb.r) * starBlend);
        var drawG = Math.round(baseRgb.g + (goldRgb.g - baseRgb.g) * starBlend);
        var drawB = Math.round(baseRgb.b + (goldRgb.b - baseRgb.b) * starBlend);
        var haloScale = 2.1 + 0.55 * starBlend;
        var haloOpacity = 0.18 + 0.10 * starBlend;
        var coreAlpha = Math.min(1, p.alpha + 0.18 * starBlend);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * haloScale, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + drawR + ',' + drawG + ',' + drawB + ',' + (p.alpha * haloOpacity).toFixed(3) + ')';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + drawR + ',' + drawG + ',' + drawB + ',' + coreAlpha.toFixed(3) + ')';
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(tick);
    }

    // 3D perspective tilt + sunlight sheen on the hero photo
    var mediaWrap = hero.querySelector('.hero-media-wrap');
    var mediaFrame = mediaWrap ? mediaWrap.querySelector('.media-frame') : null;
    function onMediaMove(e) {
      if (!mediaWrap || !mediaFrame) return;
      if (document.activeElement && mediaWrap.contains(document.activeElement) && document.activeElement.getAttribute('contenteditable') === 'true') {
        mediaFrame.style.transform = '';
        mediaWrap.classList.remove('tilting');
        return;
      }
      var rect = mediaFrame.getBoundingClientRect();
      var px = (e.clientX - rect.left) / Math.max(1, rect.width);
      var py = (e.clientY - rect.top) / Math.max(1, rect.height);
      var rx = (0.5 - py) * 9;
      var ry = (px - 0.5) * 9;
      mediaFrame.style.transform = 'rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-2px)';
      mediaWrap.style.setProperty('--sx', (px * 100).toFixed(1) + '%');
      mediaWrap.style.setProperty('--sy', (py * 100).toFixed(1) + '%');
      mediaWrap.classList.add('tilting');
    }
    function onMediaLeave() {
      if (!mediaWrap || !mediaFrame) return;
      mediaFrame.style.transform = '';
      mediaWrap.classList.remove('tilting');
    }

    hero.addEventListener('mousemove', onHeroMove);
    hero.addEventListener('mouseleave', onHeroLeave);
    hero.addEventListener('click', onHeroClick);
    if (mediaWrap) {
      mediaWrap.addEventListener('mousemove', onMediaMove);
      mediaWrap.addEventListener('mouseleave', onMediaLeave);
    }
    window.addEventListener('resize', resize);

    resize();
    tick();

    heroFlairCleanup = function () {
      destroyed = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      hero.removeEventListener('mousemove', onHeroMove);
      hero.removeEventListener('mouseleave', onHeroLeave);
      hero.removeEventListener('click', onHeroClick);
      if (mediaWrap) {
        mediaWrap.removeEventListener('mousemove', onMediaMove);
        mediaWrap.removeEventListener('mouseleave', onMediaLeave);
      }
    };
  }

  function bindQuoteRotator(data) {
    if (quoteTimer) {
      clearInterval(quoteTimer);
      quoteTimer = null;
    }
    if (quoteFadeTimer) {
      clearTimeout(quoteFadeTimer);
      quoteFadeTimer = null;
    }
    var textEl = document.getElementById('hero-quote-text');
    var authEl = document.getElementById('hero-quote-author');
    var initialQuotes = (data.hero && data.hero.quotes) || [];
    if (!textEl || !authEl || initialQuotes.length <= 1) return;

    function getQuotes() {
      var d = window.CMSStore.getData();
      return (d.hero && Array.isArray(d.hero.quotes) && d.hero.quotes.length) ? d.hero.quotes : initialQuotes;
    }

    function setQuote(idx) {
      var quotes = getQuotes();
      if (!quotes.length) return;
      if (quoteFadeTimer) {
        clearTimeout(quoteFadeTimer);
        quoteFadeTimer = null;
      }
      currentQuoteIndex = ((idx % quotes.length) + quotes.length) % quotes.length;
      textEl.style.opacity = '0';
      authEl.style.opacity = '0';
      quoteFadeTimer = setTimeout(function () {
        quoteFadeTimer = null;
        if (document.activeElement === textEl || document.activeElement === authEl) {
          textEl.style.opacity = '1';
          authEl.style.opacity = '1';
          return;
        }
        var latest = getQuotes();
        var item = latest[currentQuoteIndex] || latest[0];
        textEl.innerHTML = renderCmsHtml(item.text);
        textEl.setAttribute('data-cms-path', 'hero.quotes[' + currentQuoteIndex + '].text');
        authEl.innerHTML = renderCmsHtml(item.author);
        authEl.setAttribute('data-cms-path', 'hero.quotes[' + currentQuoteIndex + '].author');
        textEl.style.opacity = '1';
        authEl.style.opacity = '1';
      }, 160);
    }

    function startTimer() {
      if (quoteTimer) clearInterval(quoteTimer);
      quoteTimer = setInterval(function () {
        if (document.activeElement === textEl || document.activeElement === authEl) return;
        setQuote(currentQuoteIndex + 1);
      }, 4500);
    }

    startTimer();
  }

  function bindHomeForms() {
    var signupForm = document.getElementById('signup-form');
    if (signupForm) {
      signupForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fb = document.getElementById('signup-feedback');
        var name = signupForm.querySelector('#su-name').value.trim();
        var email = signupForm.querySelector('#su-email').value.trim();
        var phone = signupForm.querySelector('#su-phone').value.trim();
        var suburb = signupForm.querySelector('#su-suburb').value.trim();
        var subject = signupForm.querySelector('#su-interest').value;
        var consent = signupForm.querySelector('#su-consent').checked;
        var channels = [];
        signupForm.querySelectorAll('input[name="channels"]:checked').forEach(function (cb) {
          channels.push(cb.value);
        });

        if (!name || !email || email.indexOf('@') === -1) {
          fb.className = 'form-feedback error';
          fb.textContent = 'Please provide your name and a valid email address.';
          return;
        }
        if (!channels.length) {
          fb.className = 'form-feedback error';
          fb.textContent = 'Please select at least one update channel (WhatsApp and/or Email Updates).';
          return;
        }
        if (!consent) {
          fb.className = 'form-feedback error';
          fb.textContent = 'Please confirm your consent to receive local community updates.';
          return;
        }

        window.CMSStore.addSubmission('signup', {
          name: name, email: email, phone: phone, suburb: suburb, channels: channels, subject: subject
        });
        signupForm.reset();
        fb.className = 'form-feedback success';
        fb.textContent = 'Thank you, ' + name + '! Your sign-up for ' + channels.join(' & ') + ' has been saved to this mock-up’s Admin Inbox.';
        showToast('Sign-up saved to Admin Inbox.', 'success');
      });
    }

    var contactForm = document.getElementById('contact-form');
    if (contactForm) {
      contactForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fb = document.getElementById('contact-feedback');
        var name = contactForm.querySelector('#ct-name').value.trim();
        var email = contactForm.querySelector('#ct-email').value.trim();
        var subject = contactForm.querySelector('#ct-subject').value.trim() || 'General Enquiry';
        var message = contactForm.querySelector('#ct-message').value.trim();

        if (!name || !email || email.indexOf('@') === -1 || !message) {
          fb.className = 'form-feedback error';
          fb.textContent = 'Please complete your name, a valid email address, and your message.';
          return;
        }

        window.CMSStore.addSubmission('contact', {
          name: name, email: email, subject: subject, message: message
        });
        contactForm.reset();
        fb.className = 'form-feedback success';
        fb.textContent = 'Thank you, ' + name + '. Your enquiry has been recorded in the Admin Studio Inbox.';
        showToast('Enquiry logged in Admin Inbox.', 'success');
      });
    }
  }

  // Events Sub-Site Renderer
  function getActivityName(data, activityId) {
    var list = (data.activities && data.activities.items) || [];
    var found = list.find(function (a) { return a.id === activityId; });
    return found ? found.title : 'General / Holy Day';
  }

  function renderEventsPage(data) {
    var main = document.getElementById('main-content');
    if (!main) return;
    var evData = data.events || { items: [] };
    var items = Array.isArray(evData.items) ? evData.items : [];
    var activities = (data.activities && data.activities.items) || [];

    var indexed = items.map(function (ev, idx) {
      return { ev: ev, idx: idx, dates: computeEventDates(ev.date, ev.recurrence) };
    }).filter(function (entry) {
      if (eventsActivityFilter !== 'all' && entry.ev.activityId !== eventsActivityFilter) return false;
      if (eventsRecurrenceFilter !== 'all' && (entry.ev.recurrence || 'once') !== eventsRecurrenceFilter) return false;
      return true;
    });

    indexed.sort(function (a, b) {
      var ta = a.dates.nextDate ? a.dates.nextDate.getTime() : 9e15;
      var tb = b.dates.nextDate ? b.dates.nextDate.getTime() : 9e15;
      return ta - tb;
    });

    var cardsHtml = indexed.length
      ? indexed.map(function (entry) {
          var ev = entry.ev;
          var idx = entry.idx;
          var rec = getRecurrenceMeta(ev.recurrence);
          var actName = getActivityName(data, ev.activityId);
          var upcomingHtml = rec.days > 0
            ? '<div style="font-size:0.83rem;color:var(--color-text-muted);"><strong>Upcoming:</strong> ' +
              entry.dates.upcoming.map(formatFriendlyDate).join(' | ') + '</div>'
            : '';
          return '<article class="event-detail-card">' +
            '<div class="plain-kicker">' + escapeHtml(actName) + ' &mdash; ' + escapeHtml(rec.label) + '</div>' +
            '<h3 data-cms-path="events.items[' + idx + '].title">' + renderCmsHtml(ev.title) + '</h3>' +
            '<div class="event-detail-grid">' +
              '<div><strong>' + (rec.days > 0 ? 'Next Date' : 'Date') + '</strong>' + escapeHtml(entry.dates.formattedNext) + '</div>' +
              '<div><strong>Time</strong><span data-cms-path="events.items[' + idx + '].time">' + renderCmsHtml(ev.time || 'TBA') + '</span></div>' +
              '<div><strong>Location</strong><span data-cms-path="events.items[' + idx + '].location">' + renderCmsHtml(ev.location || 'TBA') + '</span></div>' +
              '<div><strong>Host</strong><span data-cms-path="events.items[' + idx + '].host">' + renderCmsHtml(ev.host || 'TBA') + '</span></div>' +
            '</div>' +
            upcomingHtml +
            '<p style="color:var(--color-text-muted);font-size:0.93rem;margin:0;" data-cms-path="events.items[' + idx + '].notes">' + renderCmsHtml(ev.notes || '') + '</p>' +
            '<div style="margin-top:auto;padding-top:0.5rem;display:flex;gap:0.5rem;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-sm btn-primary js-view-event" data-event-id="' + escapeHtml(ev.id) + '">Event Details</button>' +
              (isAdminLoggedIn()
                ? '<button type="button" class="btn btn-sm btn-secondary js-edit-event" data-event-id="' + escapeHtml(ev.id) + '">Edit</button>' +
                  '<button type="button" class="btn btn-sm btn-danger js-delete-event" data-event-id="' + escapeHtml(ev.id) + '">Remove</button>'
                : '<a href="index.html#contact" class="btn btn-sm btn-secondary">Enquire</a>') +
            '</div>' +
          '</article>';
        }).join('')
      : '<p style="color:var(--color-text-muted);grid-column:1/-1;">No events match the selected filters.</p>';

    main.innerHTML =
      '<section class="events-hero">' +
        '<div class="container">' +
          '<a href="index.html" class="nl-hero-back">Back to Wollongong Home</a><br>' +
          '<span class="eyebrow" data-cms-path="events.eyebrow">' + renderCmsHtml(evData.eyebrow || 'Events & Gatherings') + '</span>' +
          '<h1 data-cms-path="events.title">' + renderCmsHtml(evData.title || 'Wollongong Bahá’í Events') + '</h1>' +
          '<p data-cms-path="events.subtitle">' + renderCmsHtml(evData.subtitle || '') + '</p>' +
        '</div>' +
      '</section>' +
      '<section class="page-section theme-alabaster">' +
        '<div class="container">' +
          '<div class="nl-toolbar">' +
            '<div style="display:flex;gap:0.65rem;flex-wrap:wrap;align-items:center;">' +
              '<select id="ev-act-filter" class="form-control" style="width:auto;">' +
                '<option value="all"' + (eventsActivityFilter === 'all' ? ' selected' : '') + '>All Activities</option>' +
                activities.map(function (a) {
                  return '<option value="' + escapeHtml(a.id) + '"' + (eventsActivityFilter === a.id ? ' selected' : '') + '>' + escapeHtml(a.title) + '</option>';
                }).join('') +
                '<option value="general"' + (eventsActivityFilter === 'general' ? ' selected' : '') + '>General / Holy Day</option>' +
              '</select>' +
              '<select id="ev-rec-filter" class="form-control" style="width:auto;">' +
                '<option value="all"' + (eventsRecurrenceFilter === 'all' ? ' selected' : '') + '>All Frequencies</option>' +
                '<option value="weekly"' + (eventsRecurrenceFilter === 'weekly' ? ' selected' : '') + '>Weekly</option>' +
                '<option value="biweekly"' + (eventsRecurrenceFilter === 'biweekly' ? ' selected' : '') + '>Bi-weekly</option>' +
                '<option value="nineteen-days"' + (eventsRecurrenceFilter === 'nineteen-days' ? ' selected' : '') + '>Every 19 Days</option>' +
                '<option value="once"' + (eventsRecurrenceFilter === 'once' ? ' selected' : '') + '>One-off</option>' +
              '</select>' +
            '</div>' +
            (isAdminLoggedIn() ? '<button type="button" class="btn btn-primary btn-sm js-add-event" data-activity-id="act-1">+ Add Event</button>' : '') +
          '</div>' +
          '<div class="events-grid">' + cardsHtml + '</div>' +
        '</div>' +
      '</section>';

    var af = document.getElementById('ev-act-filter');
    if (af) af.addEventListener('change', function () {
      eventsActivityFilter = af.value;
      renderEventsPage(window.CMSStore.getData());
      if (window.AdminStudio && window.AdminStudio.onAfterRender) window.AdminStudio.onAfterRender();
    });
    var rf = document.getElementById('ev-rec-filter');
    if (rf) rf.addEventListener('change', function () {
      eventsRecurrenceFilter = rf.value;
      renderEventsPage(window.CMSStore.getData());
      if (window.AdminStudio && window.AdminStudio.onAfterRender) window.AdminStudio.onAfterRender();
    });
    bindEventViewButtons();
  }

  function bindEventViewButtons() {
    document.querySelectorAll('.js-view-event').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        if (document.body.classList.contains('live-edit-active') && btn.hasAttribute('data-cms-path')) return;
        e.stopPropagation();
        openEventDetailModal(btn.getAttribute('data-event-id'));
      });
    });
  }

  function openEventDetailModal(eventId) {
    var modal = document.getElementById('public-detail-modal');
    var body = document.getElementById('detail-modal-body');
    if (!modal || !body) return;
    var data = window.CMSStore.getData();
    var evIdx = ((data.events && data.events.items) || []).findIndex(function (e) { return e.id === eventId; });
    if (evIdx < 0) return;
    var ev = data.events.items[evIdx];
    var rec = getRecurrenceMeta(ev.recurrence);
    var dates = computeEventDates(ev.date, ev.recurrence);
    var actName = getActivityName(data, ev.activityId);

    var datesHtml = rec.days > 0
      ? '<div style="margin:1rem 0;"><strong>Next Upcoming Dates (' + escapeHtml(rec.label) + '):</strong>' +
          '<ul class="event-dates-list">' +
            dates.upcoming.map(function (d) { return '<li>' + escapeHtml(formatFriendlyDate(d)) + (ev.time ? ' at ' + escapeHtml(ev.time) : '') + '</li>'; }).join('') +
          '</ul>' +
        '</div>'
      : '';

    body.innerHTML =
      '<div class="plain-kicker" style="margin-bottom:0.55rem;">' + escapeHtml(actName) + ' &mdash; ' + escapeHtml(rec.label) + '</div>' +
      '<h2 id="detail-modal-title" style="font-size:clamp(1.55rem,2.6vw,2.05rem);margin-bottom:1rem;">' + escapeHtml(ev.title) + '</h2>' +
      '<div class="event-detail-grid" style="margin-bottom:1rem;">' +
        '<div><strong>' + (rec.days > 0 ? 'Next Date' : 'Date') + '</strong>' + escapeHtml(dates.formattedNext) + '</div>' +
        '<div><strong>Time</strong>' + escapeHtml(ev.time || 'TBA') + '</div>' +
        '<div><strong>Location</strong>' + escapeHtml(ev.location || 'TBA') + '</div>' +
        '<div><strong>Host</strong>' + escapeHtml(ev.host || 'TBA') + '</div>' +
      '</div>' +
      datesHtml +
      '<p style="color:var(--color-text-muted);white-space:pre-line;">' + escapeHtml(ev.notes || '') + '</p>' +
      '<div style="display:flex;gap:0.65rem;flex-wrap:wrap;margin-top:1.25rem;">' +
        '<a href="index.html#contact" class="btn btn-primary" id="event-modal-enquire">Enquire About This Gathering</a>' +
        (isAdminLoggedIn() ? '<button type="button" class="btn btn-secondary js-edit-event-modal" data-event-id="' + escapeHtml(ev.id) + '">Edit Event</button>' : '') +
      '</div>';

    modal.classList.remove('hidden');
    document.body.classList.add('modal-open');

    var enq = document.getElementById('event-modal-enquire');
    if (enq) enq.addEventListener('click', closeDetailModal);
    var editBtn = body.querySelector('.js-edit-event-modal');
    if (editBtn && window.AdminStudio && window.AdminStudio.openEventModal) {
      editBtn.addEventListener('click', function () {
        closeDetailModal();
        window.AdminStudio.openEventModal(ev.id);
      });
    }
  }

  function closeDetailModal() {
    var modal = document.getElementById('public-detail-modal');
    if (modal) {
      modal.classList.add('hidden');
      document.body.classList.remove('modal-open');
    }
  }

  function bindGlobalSocialHandlers() {
    document.querySelectorAll('.js-social-link').forEach(function (el) {
      el.addEventListener('click', function (e) {
        if (e.target.closest('.js-edit-social-url')) return;
        if (document.body.classList.contains('live-edit-active') && e.target.hasAttribute('data-cms-path')) {
          e.preventDefault();
          return;
        }
        var key = el.getAttribute('data-social-key');
        var data = window.CMSStore.getData();
        var item = data.socials && data.socials[key];
        if (item && isPlaceholderSocial(item.url)) {
          e.preventDefault();
          var label = item.label || key;
          if (isAdminLoggedIn() && window.AdminStudio && window.AdminStudio.openSocialUrlModal) {
            window.AdminStudio.openSocialUrlModal(key);
          } else {
            showToast(label + ' is a placeholder link in this mock-up.', 'info');
          }
        }
      });
    });
  }

  function renderAll(preserveScroll) {
    cleanupHeroFlair();
    var sx = preserveScroll ? window.scrollX : 0;
    var sy = preserveScroll ? window.scrollY : 0;
    var page = document.body.getAttribute('data-page') || 'home';
    var data = window.CMSStore.getData();

    document.body.classList.toggle('admin-logged-in', isAdminLoggedIn());
    applyTheme(data.theme || {});
    renderNoticeAndArchive(data);
    renderHeader(data, page);
    if (page === 'events') {
      renderEventsPage(data);
    } else {
      renderHome(data);
    }
    renderFooter(data, page);
    bindGlobalSocialHandlers();

    if (window.AdminStudio && typeof window.AdminStudio.onAfterRender === 'function') {
      window.AdminStudio.onAfterRender();
    }

    if (preserveScroll) {
      window.scrollTo(sx, sy);
    }
  }

  function switchPage(targetPage, targetHash, activityFilter) {
    var next = targetPage === 'events' ? 'events' : 'home';
    if (next === 'events') {
      eventsActivityFilter = activityFilter || 'all';
      eventsRecurrenceFilter = 'all';
    }
    document.body.setAttribute('data-page', next);
    closeDetailModal();
    renderAll(false);
    if (next === 'home' && targetHash) {
      var id = targetHash.replace(/^#/, '');
      setTimeout(function () {
        var targetEl = id ? document.getElementById(id) : null;
        if (targetEl && typeof targetEl.scrollIntoView === 'function') {
          targetEl.scrollIntoView({ behavior: 'smooth' });
        }
      }, 20);
      return;
    }
    window.scrollTo(0, 0);
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (window.location.search && document.body.getAttribute('data-page') === 'events') {
      var m = /[?&]activity=([^&]+)/.exec(window.location.search);
      if (m && m[1]) {
        eventsActivityFilter = decodeURIComponent(m[1]);
      }
    }

    renderAll(false);

    document.addEventListener('click', function (e) {
      if (!window.__SINGLE_FILE_SPA__) return;
      var anchor = e.target.closest('a[href]');
      if (!anchor) return;
      if (anchor.classList.contains('js-social-link')) return;
      // Only block editable inner span clicks while Live Edit is active; header nav links always navigate
      if (document.body.classList.contains('live-edit-active') && e.target.hasAttribute('data-cms-path')) return;
      var href = anchor.getAttribute('href') || '';
      if (anchor.classList.contains('js-go-events') || href === 'events.html' || href.indexOf('events.html?') === 0 || href.indexOf('events.html#') === 0) {
        e.preventDefault();
        var filterVal = anchor.getAttribute('data-activity-filter');
        if (!filterVal && href.indexOf('activity=') !== -1) {
          var qm = /[?&]activity=([^&#]+)/.exec(href);
          if (qm && qm[1]) filterVal = decodeURIComponent(qm[1]);
        }
        switchPage('events', null, filterVal || 'all');
      } else if (href === 'index.html') {
        e.preventDefault();
        switchPage('home');
      } else if (href.indexOf('index.html#') === 0) {
        e.preventDefault();
        switchPage('home', href.slice('index.html'.length));
      } else if (href.charAt(0) === '#' && href.length > 1) {
        var curPage = document.body.getAttribute('data-page') || 'home';
        if (curPage !== 'home') {
          e.preventDefault();
          switchPage('home', href);
        } else {
          var targetEl = document.getElementById(href.slice(1));
          if (targetEl && typeof targetEl.scrollIntoView === 'function') {
            e.preventDefault();
            targetEl.scrollIntoView({ behavior: 'smooth' });
          }
        }
      }
    });

    var closeDetailBtn = document.getElementById('close-detail-modal');
    var detailModal = document.getElementById('public-detail-modal');
    if (closeDetailBtn) closeDetailBtn.addEventListener('click', closeDetailModal);
    if (detailModal) {
      detailModal.addEventListener('click', function (e) {
        if (e.target === detailModal) closeDetailModal();
      });
    }

    window.addEventListener('scroll', function () {
      var h = document.getElementById('site-header');
      if (h) h.classList.toggle('scrolled', window.scrollY > 12);
    });
  });

  window.AppRenderer = {
    renderAll: renderAll,
    switchPage: switchPage,
    escapeHtml: escapeHtml,
    renderCmsHtml: renderCmsHtml,
    safeUrl: safeUrl,
    showToast: showToast,
    openEventDetailModal: openEventDetailModal,
    computeEventDates: computeEventDates,
    getRecurrenceMeta: getRecurrenceMeta,
    renderMediaFrame: renderMediaFrame,
    SVG: SVG
  };
})(window, document);
