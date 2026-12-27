/* ==========================================================================
   BAHÁ'Í COMMUNITY OF WOLLONGONG — ADMIN STUDIO VISUAL CMS
   Accessible via Footer "Admin Login", keyboard shortcut Ctrl+Shift+A,
   or URL hash #admin. Zero decorative symbols, auto-enables Live Edit
   on sign-in, manages specific Events (Weekly / Bi-weekly / Every 19 Days),
   Newsletter issues, Media & Consent, Design, Settings, Inbox, and Backups.
   ========================================================================== */

(function (window, document) {
  'use strict';

  var esc = function (s) { return window.AppRenderer.escapeHtml(s); };
  var toast = function (m, t, a, fn) { window.AppRenderer.showToast(m, t, a, fn); };

  var liveEditEnabled = false;
  var activeTab = 'page';
  var drawerOpen = false;
  var currentEditingEl = null;
  var inboxFilter = 'all';

  function normalizeInputUrl(u) {
    var s = String(u || '').trim();
    if (!s) return '';
    if (/^(https?:|mailto:|tel:|#|\/)/i.test(s)) return s;
    if (/^www\./i.test(s) || /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(s)) {
      return 'https://' + s;
    }
    return s;
  }

  function compressImageFile(file, maxWidth, quality, cb) {
    maxWidth = maxWidth || 1200;
    quality = quality || 0.8;
    var reader = new FileReader();
    reader.onload = function (ev) {
      var img = new Image();
      img.onload = function () {
        var ratio = img.width > maxWidth ? maxWidth / img.width : 1;
        var w = Math.round(img.width * ratio);
        var h = Math.round(img.height * ratio);
        var canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        try {
          cb(null, canvas.toDataURL('image/jpeg', quality));
        } catch (err) {
          cb('Unable to compress image.');
        }
      };
      img.onerror = function () { cb('Invalid image file.'); };
      img.src = ev.target.result;
    };
    reader.onerror = function () { cb('Could not read file.'); };
    reader.readAsDataURL(file);
  }

  function downloadFile(filename, content, mimeType) {
    var blob = new Blob([content], { type: mimeType || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 100);
  }

  function ensureAdminDom() {
    if (document.getElementById('admin-studio-root')) return;
    var root = document.createElement('div');
    root.id = 'admin-studio-root';
    root.innerHTML =
      // Top Studio Bar
      '<div id="admin-topbar" class="admin-topbar hidden" role="toolbar" aria-label="Admin Studio toolbar">' +
        '<div class="admin-topbar-group">' +
          '<span class="admin-brand-pill"><span class="hide-sm">Admin Studio</span></span>' +
          '<button type="button" class="admin-bar-btn" id="ab-toggle-live">Live Edit: ON</button>' +
          '<button type="button" class="admin-bar-btn primary" id="ab-open-drawer">Studio Drawer</button>' +
          '<button type="button" class="admin-bar-btn" id="ab-go-home">Home</button>' +
          '<button type="button" class="admin-bar-btn" id="ab-go-events">Events</button>' +
          '<button type="button" class="admin-bar-btn" id="ab-go-nl">Newsletter</button>' +
        '</div>' +
        '<div class="admin-topbar-group">' +
          '<span id="ab-user-label" class="hide-sm" style="color:rgba(255,255,255,0.72);font-size:0.78rem;"></span>' +
          '<button type="button" class="admin-bar-btn danger" id="ab-logout">Log Out</button>' +
        '</div>' +
      '</div>' +

      // Inline Formatting Toolbar
      '<div id="inline-format-toolbar" class="inline-format-toolbar hidden">' +
        '<button type="button" data-fmt="bold" title="Bold"><b>B</b></button>' +
        '<button type="button" data-fmt="italic" title="Italic"><i>I</i></button>' +
        '<button type="button" data-fmt="underline" title="Underline"><u>U</u></button>' +
        '<button type="button" data-fmt="link" title="Insert Link">Link</button>' +
        '<button type="button" data-fmt="open" id="tb-open-link" class="hidden" title="Follow this link">Open Link</button>' +
        '<button type="button" data-fmt="reset" title="Reset field to default">Reset</button>' +
        '<button type="button" data-fmt="done" title="Done editing">Done</button>' +
      '</div>' +

      // Slide-Out Studio Drawer
      '<aside id="admin-drawer" class="admin-drawer" aria-label="Admin Studio panel">' +
        '<div class="admin-drawer-header">' +
          '<h2>Wollongong Admin Studio</h2>' +
          '<button type="button" class="admin-bar-btn" id="ad-close-btn">Close</button>' +
        '</div>' +
        '<nav class="admin-tabs" id="admin-tabs">' +
          '<button type="button" class="admin-tab-btn" data-tab="page">Page</button>' +
          '<button type="button" class="admin-tab-btn" data-tab="events">Events</button>' +
          '<button type="button" class="admin-tab-btn" data-tab="newsletter">Newsletter</button>' +
          '<button type="button" class="admin-tab-btn" data-tab="design">Design</button>' +
          '<button type="button" class="admin-tab-btn" data-tab="inbox">Inbox</button>' +
          '<button type="button" class="admin-tab-btn" data-tab="backup">Backup</button>' +
        '</nav>' +
        '<div class="admin-drawer-body" id="admin-drawer-body"></div>' +
      '</aside>' +

      // Login Modal
      '<div id="admin-login-modal" class="admin-modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="admin-login-title">' +
        '<div class="admin-modal-card">' +
          '<button type="button" class="modal-close-btn" id="close-login-modal" aria-label="Close login">&times;</button>' +
          '<span class="eyebrow">Administration</span>' +
          '<h2 id="admin-login-title">Admin Studio Login</h2>' +
          '<p style="color:var(--color-text-muted);font-size:0.9rem;">Sign in to edit page text directly on the page, upload local photos, track consent, schedule weekly/bi-weekly/19-day events, customize branding, and manage the quarterly newsletter.</p>' +
          '<form id="admin-login-form" novalidate>' +
            '<div class="form-group">' +
              '<label class="form-label" for="al-user">Username</label>' +
              '<input class="form-control" id="al-user" type="text" autocomplete="username" required placeholder="e.g. admin">' +
            '</div>' +
            '<div class="form-group">' +
              '<label class="form-label" for="al-pass">Password</label>' +
              '<input class="form-control" id="al-pass" type="password" autocomplete="current-password" required placeholder="Enter password">' +
            '</div>' +
            '<div id="al-error" class="form-feedback error hidden"></div>' +
            '<button type="submit" class="btn btn-primary btn-block" style="margin-top:0.5rem;">Sign In to Studio</button>' +
          '</form>' +
          '<details id="al-hint-box" class="cred-hint-box">' +
            '<summary>Mock-up Reviewer Credentials</summary>' +
            '<p style="margin:0.55rem 0 0;">Try <code>admin</code> / <code>wollongong</code>, <code>fazel</code> / <code>wollongong</code>, or <code>meiling</code> / <code>wollongong</code>.</p>' +
          '</details>' +
        '</div>' +
      '</div>' +

      // Reusable Admin Editor Modal (Media / Section / Event / Newsletter / Quick Input)
      '<div id="admin-editor-modal" class="admin-modal-overlay hidden" role="dialog" aria-modal="true">' +
        '<div class="admin-modal-card wide" id="admin-editor-modal-card">' +
          '<button type="button" class="modal-close-btn" id="close-editor-modal" aria-label="Close editor">&times;</button>' +
          '<div id="admin-editor-modal-body"></div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(root);

    document.getElementById('ab-toggle-live').addEventListener('click', toggleLiveEdit);
    document.getElementById('ab-open-drawer').addEventListener('click', function () {
      if (drawerOpen) closeDrawer(); else openDrawer(activeTab);
    });
    document.getElementById('ab-go-home').addEventListener('click', function () { navigateAdmin('home'); });
    document.getElementById('ab-go-events').addEventListener('click', function () { navigateAdmin('events'); });
    document.getElementById('ab-go-nl').addEventListener('click', function () { navigateAdmin('newsletter'); });
    document.getElementById('ad-close-btn').addEventListener('click', closeDrawer);
    document.getElementById('ab-logout').addEventListener('click', function () {
      window.CMSStore.logout();
      liveEditEnabled = false;
      document.body.classList.remove('live-edit-active');
      closeDrawer();
      hideInlineToolbar();
      window.AppRenderer.renderAll(true);
      toast('Signed out of Admin Studio.', 'info');
    });

    document.getElementById('admin-tabs').addEventListener('click', function (e) {
      var btn = e.target.closest('.admin-tab-btn');
      if (!btn) return;
      openDrawer(btn.getAttribute('data-tab'));
    });

    document.getElementById('close-login-modal').addEventListener('click', closeLoginModal);
    document.getElementById('admin-login-modal').addEventListener('click', function (e) {
      if (e.target.id === 'admin-login-modal') closeLoginModal();
    });
    document.getElementById('admin-login-form').addEventListener('submit', handleLoginSubmit);

    document.getElementById('close-editor-modal').addEventListener('click', closeEditorModal);
    document.getElementById('admin-editor-modal').addEventListener('click', function (e) {
      if (e.target.id === 'admin-editor-modal') closeEditorModal();
    });

    document.getElementById('inline-format-toolbar').addEventListener('mousedown', function (e) {
      e.preventDefault();
    });
    document.getElementById('inline-format-toolbar').addEventListener('click', handleInlineFormat);
  }

  function navigateAdmin(targetPage) {
    if (window.__SINGLE_FILE_SPA__ && window.AppRenderer.switchPage) {
      window.AppRenderer.switchPage(targetPage);
    } else {
      window.location.href = targetPage === 'events' ? 'events.html' : (targetPage === 'newsletter' ? 'newsletter.html' : 'index.html');
    }
  }

  function openLoginModal() {
    ensureAdminDom();
    var data = window.CMSStore.getData();
    var hintBox = document.getElementById('al-hint-box');
    if (hintBox) {
      hintBox.classList.toggle('hidden', data.adminSettings && data.adminSettings.showReviewerHint === false);
    }
    document.getElementById('al-error').classList.add('hidden');
    document.getElementById('admin-login-modal').classList.remove('hidden');
    document.body.classList.add('admin-modal-open');
    setTimeout(function () { document.getElementById('al-user').focus(); }, 50);
  }

  function closeLoginModal() {
    var m = document.getElementById('admin-login-modal');
    if (m) m.classList.add('hidden');
    document.body.classList.remove('admin-modal-open');
  }

  function handleLoginSubmit(e) {
    e.preventDefault();
    var u = document.getElementById('al-user').value;
    var p = document.getElementById('al-pass').value;
    var err = document.getElementById('al-error');
    var session = window.CMSStore.login(u, p);
    if (!session) {
      err.textContent = 'Invalid username or password. Please try again.';
      err.classList.remove('hidden');
      return;
    }
    closeLoginModal();
    document.getElementById('admin-login-form').reset();
    if (window.location.hash === '#admin') {
      try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (ex) {}
    }
    // Auto-enable Live Edit on sign-in so every text box is immediately editable
    liveEditEnabled = true;
    document.body.classList.add('live-edit-active');
    window.AppRenderer.renderAll(true);
    openDrawer('events');
    toast('Welcome, ' + session.displayName + '! Live Edit is ON — click any text box to edit directly.', 'success');
  }

  function openEditorModal(html, onBind) {
    ensureAdminDom();
    var body = document.getElementById('admin-editor-modal-body');
    body.innerHTML = html;
    document.getElementById('admin-editor-modal').classList.remove('hidden');
    document.body.classList.add('admin-modal-open');
    if (typeof onBind === 'function') onBind(body);
  }

  function closeEditorModal() {
    var m = document.getElementById('admin-editor-modal');
    if (m) m.classList.add('hidden');
    document.body.classList.remove('admin-modal-open');
  }

  function openDrawer(tab) {
    if (!window.CMSStore.getSession()) {
      openLoginModal();
      return;
    }
    ensureAdminDom();
    activeTab = tab || activeTab || 'page';
    drawerOpen = true;
    document.getElementById('admin-drawer').classList.add('open');
    document.querySelectorAll('.admin-tab-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-tab') === activeTab);
    });
    renderDrawerTab(activeTab);
  }

  function closeDrawer() {
    drawerOpen = false;
    var d = document.getElementById('admin-drawer');
    if (d) d.classList.remove('open');
  }

  function syncLiveEditButton() {
    var btn = document.getElementById('ab-toggle-live');
    if (!btn) return;
    btn.classList.toggle('active', liveEditEnabled);
    btn.textContent = liveEditEnabled ? 'Live Edit: ON' : 'Live Edit: OFF';
  }

  function toggleLiveEdit() {
    liveEditEnabled = !liveEditEnabled;
    document.body.classList.toggle('live-edit-active', liveEditEnabled);
    syncLiveEditButton();
    applyEditableAttributes();
    if (liveEditEnabled) {
      toast('Live Edit ON — click any highlighted text box to edit directly.', 'info');
    } else {
      hideInlineToolbar();
      toast('Live Edit OFF — normal link clicking restored.', 'info');
    }
  }

  function applyEditableAttributes() {
    document.querySelectorAll('[data-cms-path]').forEach(function (el) {
      if (liveEditEnabled && window.CMSStore.getSession()) {
        el.setAttribute('contenteditable', 'true');
        el.setAttribute('spellcheck', 'true');
        if (!el._cmsBound) {
          el._cmsBound = true;
          el.addEventListener('focus', function () {
            currentEditingEl = el;
            showInlineToolbar(el);
          });
          el.addEventListener('input', function () {
            var path = el.getAttribute('data-cms-path');
            window.CMSStore.updatePath(path, el.innerHTML);
          });
          el.addEventListener('blur', function () {
            var path = el.getAttribute('data-cms-path');
            var res = window.CMSStore.updatePath(path, el.innerHTML);
            if (!res.ok) toast(res.error, 'error');
          });
          el.addEventListener('click', function (e) {
            if (!liveEditEnabled) return;
            // Prevent links, buttons, or enclosing form labels from navigating/toggling while editing text
            if (el.closest('a, button, label, summary')) {
              e.preventDefault();
              e.stopPropagation();
            }
          });
        }
      } else {
        el.removeAttribute('contenteditable');
      }
    });
  }

  function showInlineToolbar(el) {
    var tb = document.getElementById('inline-format-toolbar');
    if (!tb) return;
    tb.classList.remove('hidden');
    var rect = el.getBoundingClientRect();
    var top = Math.max(54, rect.top - 44);
    var left = Math.min(window.innerWidth - 310, Math.max(12, rect.left));
    tb.style.top = top + 'px';
    tb.style.left = left + 'px';
    var openBtn = document.getElementById('tb-open-link');
    if (openBtn) {
      var encLink = el.closest('a[href]');
      openBtn.classList.toggle('hidden', !encLink);
    }
  }

  function hideInlineToolbar() {
    var tb = document.getElementById('inline-format-toolbar');
    if (tb) tb.classList.add('hidden');
    currentEditingEl = null;
  }

  function openQuickFieldsModal(title, fields, onSave) {
    var fieldsHtml = fields.map(function (f, i) {
      var input = f.type === 'textarea'
        ? '<textarea class="form-control" id="qf-' + i + '" rows="3" placeholder="' + esc(f.placeholder || '') + '">' + esc(f.value || '') + '</textarea>'
        : '<input class="form-control" type="' + esc(f.type || 'text') + '" id="qf-' + i + '" value="' + esc(f.value || '') + '" placeholder="' + esc(f.placeholder || '') + '">';
      return '<div class="form-group"><label class="form-label" for="qf-' + i + '">' + esc(f.label) + '</label>' + input + '</div>';
    }).join('');
    openEditorModal(
      '<span class="eyebrow">Admin Quick Input</span>' +
      '<h2>' + esc(title) + '</h2>' +
      '<form id="qf-form">' +
        fieldsHtml +
        '<div style="display:flex;gap:0.75rem;justify-content:flex-end;margin-top:0.5rem;">' +
          '<button type="button" class="btn btn-secondary" id="qf-cancel">Cancel</button>' +
          '<button type="submit" class="btn btn-primary">Save</button>' +
        '</div>' +
      '</form>',
      function (body) {
        body.querySelector('#qf-cancel').addEventListener('click', closeEditorModal);
        body.querySelector('#qf-form').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var vals = fields.map(function (_, i) {
            return body.querySelector('#qf-' + i).value;
          });
          closeEditorModal();
          if (typeof onSave === 'function') onSave(vals);
        });
        var first = body.querySelector('#qf-0');
        if (first) setTimeout(function () { first.focus(); }, 30);
      }
    );
  }

  function openConfirmModal(message, onConfirm) {
    openEditorModal(
      '<span class="eyebrow">Confirmation</span>' +
      '<h2>Please Confirm</h2>' +
      '<p style="color:var(--color-text-muted);">' + esc(message) + '</p>' +
      '<div style="display:flex;gap:0.75rem;justify-content:flex-end;margin-top:1.25rem;">' +
        '<button type="button" class="btn btn-secondary" id="cf-cancel">Cancel</button>' +
        '<button type="button" class="btn btn-danger" id="cf-ok">Confirm</button>' +
      '</div>',
      function (body) {
        body.querySelector('#cf-cancel').addEventListener('click', closeEditorModal);
        body.querySelector('#cf-ok').addEventListener('click', function () {
          closeEditorModal();
          if (typeof onConfirm === 'function') onConfirm();
        });
      }
    );
  }

  function handleInlineFormat(e) {
    var btn = e.target.closest('button[data-fmt]');
    if (!btn || !currentEditingEl) return;
    var fmt = btn.getAttribute('data-fmt');
    if (fmt === 'bold' || fmt === 'italic' || fmt === 'underline') {
      document.execCommand(fmt, false, null);
      window.CMSStore.updatePath(currentEditingEl.getAttribute('data-cms-path'), currentEditingEl.innerHTML);
    } else if (fmt === 'link') {
      var targetEl = currentEditingEl;
      var savedRange = null;
      var sel = window.getSelection ? window.getSelection() : null;
      if (sel && sel.rangeCount > 0) savedRange = sel.getRangeAt(0).cloneRange();
      openQuickFieldsModal('Insert Link', [
        { label: 'URL', value: 'https://www.bahai.org.au', placeholder: 'https://...' }
      ], function (vals) {
        var url = normalizeInputUrl(vals[0]);
        if (!url) return;
        targetEl.focus();
        if (savedRange && window.getSelection) {
          var s = window.getSelection();
          s.removeAllRanges();
          s.addRange(savedRange);
        }
        document.execCommand('createLink', false, url);
        window.CMSStore.updatePath(targetEl.getAttribute('data-cms-path'), targetEl.innerHTML);
      });
    } else if (fmt === 'open') {
      var enc = currentEditingEl.closest('a[href]');
      if (enc) {
        var href = enc.getAttribute('href') || '';
        currentEditingEl.blur();
        hideInlineToolbar();
        if (enc.classList.contains('js-go-events') || href.indexOf('events.html') === 0) {
          var fm = /[?&]activity=([^&#]+)/.exec(href);
          if (window.__SINGLE_FILE_SPA__) window.AppRenderer.switchPage('events', null, enc.getAttribute('data-activity-filter') || (fm ? decodeURIComponent(fm[1]) : 'all'));
          else window.location.href = href;
        } else if (href.indexOf('newsletter.html') === 0) {
          if (window.__SINGLE_FILE_SPA__) window.AppRenderer.switchPage('newsletter');
          else window.location.href = href;
        } else if (href.charAt(0) === '#' && href.length > 1) {
          var te = document.getElementById(href.slice(1));
          if (te) te.scrollIntoView({ behavior: 'smooth' });
        } else if (/^https?:\/\//i.test(href)) {
          window.open(href, '_blank', 'noopener');
        }
      }
    } else if (fmt === 'reset') {
      var path = currentEditingEl.getAttribute('data-cms-path');
      var defVal = getFromObject(window.WOLLONGONG_CMS_DEFAULT, path);
      if (defVal !== undefined) {
        currentEditingEl.innerHTML = String(defVal);
        window.CMSStore.updatePath(path, String(defVal));
        toast('Field reset to default copy.', 'info');
      }
    } else if (fmt === 'done') {
      currentEditingEl.blur();
      hideInlineToolbar();
    }
  }

  function getFromObject(obj, pathStr) {
    var parts = [];
    var re = /([^.[\]]+)|\[(\d+)\]/g;
    var m;
    while ((m = re.exec(pathStr)) !== null) {
      parts.push(m[1] !== undefined ? m[1] : parseInt(m[2], 10));
    }
    var cur = obj;
    for (var i = 0; i < parts.length; i++) {
      if (cur == null) return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }

  // ==========================================================================
  // MEDIA & CONSENT MODAL
  // ==========================================================================
  function openEmblemModal() {
    var data = window.CMSStore.getData();
    var br = data.brand || {};
    var tempSrc = br.customLogoSrc || '';
    var tempEmblem = br.emblem || 'nine-star';

    openEditorModal(
      '<span class="eyebrow">Corner Emblem</span>' +
      '<h2>Edit Website Emblem</h2>' +
      '<p style="color:var(--color-text-muted);font-size:0.9rem;">Upload a custom logo image, paste an image URL, or restore the default 9-pointed star emblem.</p>' +
      '<div class="media-preview-box" id="em-preview" style="padding:1.25rem;">' +
        (tempEmblem === 'custom' && tempSrc
          ? '<img src="' + esc(tempSrc) + '" alt="Emblem preview" style="max-height:110px;width:auto;border-radius:50%;">'
          : '<span style="color:var(--color-text-muted);font-size:0.88rem;">Default 9-Pointed Star Emblem Active</span>') +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="form-group"><label class="form-label">Upload Custom Emblem</label><input class="form-control" type="file" id="em-file" accept="image/*"></div>' +
        '<div class="form-group"><label class="form-label">Or Paste Image URL</label><input class="form-control" type="url" id="em-url" placeholder="https://..." value="' + (tempEmblem === 'custom' && tempSrc.indexOf('data:') !== 0 ? esc(tempSrc) : '') + '"></div>' +
      '</div>' +
      '<div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-bottom:1.25rem;">' +
        '<button type="button" class="btn btn-sm btn-secondary" id="em-use-url">Use URL</button>' +
        '<button type="button" class="btn btn-sm btn-secondary" id="em-restore">Restore Default Star Emblem</button>' +
      '</div>' +
      '<div style="display:flex;gap:0.75rem;justify-content:flex-end;">' +
        '<button type="button" class="btn btn-secondary" id="em-cancel">Cancel</button>' +
        '<button type="button" class="btn btn-primary" id="em-save">Save Emblem</button>' +
      '</div>',
      function (body) {
        var preview = body.querySelector('#em-preview');
        body.querySelector('#em-file').addEventListener('change', function (e) {
          var file = e.target.files && e.target.files[0];
          if (!file) return;
          compressImageFile(file, 320, 0.85, function (err, dataUrl) {
            if (err) { toast(err, 'error'); return; }
            tempSrc = dataUrl;
            tempEmblem = 'custom';
            preview.innerHTML = '<img src="' + esc(dataUrl) + '" alt="Emblem preview" style="max-height:110px;width:auto;border-radius:50%;">';
          });
        });
        body.querySelector('#em-use-url').addEventListener('click', function () {
          var u = body.querySelector('#em-url').value.trim();
          if (!u) return;
          tempSrc = u;
          tempEmblem = 'custom';
          preview.innerHTML = '<img src="' + esc(u) + '" alt="Emblem preview" style="max-height:110px;width:auto;border-radius:50%;">';
        });
        body.querySelector('#em-restore').addEventListener('click', function () {
          tempSrc = '';
          tempEmblem = 'nine-star';
          preview.innerHTML = '<span style="color:var(--color-text-muted);font-size:0.88rem;">Default 9-Pointed Star Emblem Active</span>';
        });
        body.querySelector('#em-cancel').addEventListener('click', closeEditorModal);
        body.querySelector('#em-save').addEventListener('click', function () {
          var d = window.CMSStore.getData();
          d.brand.showEmblem = true;
          d.brand.emblem = tempEmblem;
          d.brand.customLogoSrc = tempEmblem === 'custom' ? tempSrc : '';
          window.CMSStore.saveData(d);
          closeEditorModal();
          window.AppRenderer.renderAll(true);
          toast('Emblem updated.', 'success');
        });
      }
    );
  }

  function openSocialUrlModal(key) {
    var d = window.CMSStore.getData();
    var item = (d.socials && d.socials[key]) || { label: key, url: '' };
    openQuickFieldsModal('Edit ' + (item.label || key) + ' URL', [
      { label: 'Destination URL', value: item.url || '', placeholder: 'https://...' }
    ], function (vals) {
      var nextUrl = normalizeInputUrl(vals[0]) || ('#' + key + '-placeholder');
      var dataNow = window.CMSStore.getData();
      if (dataNow.socials && dataNow.socials[key]) {
        dataNow.socials[key].url = nextUrl;
        window.CMSStore.saveData(dataNow);
        window.AppRenderer.renderAll(true);
        toast((item.label || key) + ' URL updated.', 'success');
      }
    });
  }

  function openMediaModal(mediaKey) {
    var data = window.CMSStore.getData();
    var m = data.media[mediaKey] || {
      type: 'placeholder', src: '', placeholderScene: 'harbour',
      placeholderTitle: 'Local Photo Placeholder', placeholderSubtitle: '',
      caption: '', alt: '', consentVerified: false, consentNote: ''
    };
    var tempSrc = m.src || '';
    var tempType = m.type || 'placeholder';

    openEditorModal(
      '<span class="eyebrow">Media &amp; Consent Manager</span>' +
      '<h2>Edit Image: ' + esc(mediaKey) + '</h2>' +
      '<div class="media-preview-box" id="mm-preview">' +
        (tempType === 'image' && tempSrc
          ? '<img src="' + esc(tempSrc) + '" alt="Preview">'
          : '<span style="color:var(--color-text-muted);font-size:0.86rem;padding:1.5rem;">Styled Placeholder Active (' + esc(m.placeholderScene) + ')</span>') +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="form-group">' +
          '<label class="form-label">Upload Local Photo (auto-compressed)</label>' +
          '<input class="form-control" type="file" id="mm-file" accept="image/*">' +
        '</div>' +
        '<div class="form-group">' +
          '<label class="form-label">Or Paste Image URL</label>' +
          '<input class="form-control" type="url" id="mm-url" placeholder="https://..." value="' + (tempType === 'image' && tempSrc.indexOf('data:') !== 0 ? esc(tempSrc) : '') + '">' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;gap:0.5rem;margin-bottom:1rem;">' +
        '<button type="button" class="btn btn-sm btn-secondary" id="mm-use-url">Use URL</button>' +
        '<button type="button" class="btn btn-sm btn-secondary" id="mm-revert-ph">Revert to Placeholder</button>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="form-group"><label class="form-label">Placeholder Scene</label>' +
          '<select class="form-control" id="mm-scene">' +
            ['harbour', 'gathering', 'children', 'youth', 'study', 'newsletter'].map(function (sc) {
              return '<option value="' + sc + '"' + (m.placeholderScene === sc ? ' selected' : '') + '>' + sc + '</option>';
            }).join('') +
          '</select>' +
        '</div>' +
        '<div class="form-group"><label class="form-label">Placeholder Title</label>' +
          '<input class="form-control" id="mm-ph-title" value="' + esc(m.placeholderTitle || '') + '">' +
        '</div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">Placeholder Subtitle</label>' +
        '<input class="form-control" id="mm-ph-sub" value="' + esc(m.placeholderSubtitle || '') + '">' +
      '</div>' +
      '<div class="form-group"><label class="form-label">Caption &amp; Alt Text</label>' +
        '<input class="form-control" id="mm-caption" placeholder="Caption" value="' + esc(m.caption || '') + '" style="margin-bottom:0.45rem;">' +
        '<input class="form-control" id="mm-alt" placeholder="Accessible alt description" value="' + esc(m.alt || '') + '">' +
      '</div>' +
      '<div class="admin-panel-section">' +
        '<label class="toggle-row"><span><strong>Subject Consent Verified</strong><br><small style="color:var(--color-text-muted);">Confirm identifiable subjects/guardians gave permission.</small></span>' +
        '<input type="checkbox" id="mm-consent"' + (m.consentVerified ? ' checked' : '') + '></label>' +
        '<input class="form-control" id="mm-consent-note" placeholder="Consent notes (e.g. Verbal consent obtained Mar 2026)" value="' + esc(m.consentNote || '') + '">' +
      '</div>' +
      '<div style="display:flex;gap:0.75rem;justify-content:flex-end;">' +
        '<button type="button" class="btn btn-secondary" id="mm-cancel">Cancel</button>' +
        '<button type="button" class="btn btn-primary" id="mm-save">Save Media Changes</button>' +
      '</div>',
      function (body) {
        var preview = body.querySelector('#mm-preview');
        body.querySelector('#mm-file').addEventListener('change', function (e) {
          var file = e.target.files && e.target.files[0];
          if (!file) return;
          compressImageFile(file, 1200, 0.8, function (err, dataUrl) {
            if (err) { toast(err, 'error'); return; }
            tempSrc = dataUrl;
            tempType = 'image';
            preview.innerHTML = '<img src="' + esc(dataUrl) + '" alt="Upload preview">';
            toast('Image compressed & ready. Click Save Media Changes.', 'info');
          });
        });
        body.querySelector('#mm-use-url').addEventListener('click', function () {
          var u = body.querySelector('#mm-url').value.trim();
          if (!u) return;
          tempSrc = u;
          tempType = 'image';
          preview.innerHTML = '<img src="' + esc(u) + '" alt="URL preview">';
        });
        body.querySelector('#mm-revert-ph').addEventListener('click', function () {
          tempSrc = '';
          tempType = 'placeholder';
          preview.innerHTML = '<span style="color:var(--color-text-muted);font-size:0.86rem;padding:1.5rem;">Reverted to Styled Placeholder</span>';
        });
        body.querySelector('#mm-cancel').addEventListener('click', closeEditorModal);
        body.querySelector('#mm-save').addEventListener('click', function () {
          var d = window.CMSStore.getData();
          d.media[mediaKey] = {
            type: tempType,
            src: tempType === 'image' ? tempSrc : '',
            placeholderScene: body.querySelector('#mm-scene').value,
            placeholderTitle: body.querySelector('#mm-ph-title').value.trim(),
            placeholderSubtitle: body.querySelector('#mm-ph-sub').value.trim(),
            caption: body.querySelector('#mm-caption').value.trim(),
            alt: body.querySelector('#mm-alt').value.trim(),
            consentVerified: body.querySelector('#mm-consent').checked,
            consentNote: body.querySelector('#mm-consent-note').value.trim()
          };
          var res = window.CMSStore.saveData(d);
          if (!res.ok) toast(res.error, 'error');
          closeEditorModal();
          window.AppRenderer.renderAll(true);
          toast('Media & consent metadata saved.', 'success');
        });
      }
    );
  }

  // ==========================================================================
  // EVENT EDITOR MODAL (Weekly / Bi-weekly / Every 19 Days / One-off)
  // ==========================================================================
  function openEventModal(eventId, preselectedActivityId) {
    var data = window.CMSStore.getData();
    if (!data.events) data.events = { eyebrow: 'Events & Gatherings', title: 'Wollongong Bahá’í Events', subtitle: '', scheduleNote: '', items: [] };
    if (!Array.isArray(data.events.items)) data.events.items = [];

    var existing = eventId ? data.events.items.find(function (x) { return x.id === eventId; }) : null;
    var activities = (data.activities && data.activities.items) || [];
    var defaultDate = new Date().toISOString().slice(0, 10);
    var ev = existing || {
      id: 'evt-' + Date.now(),
      activityId: preselectedActivityId || (activities[0] ? activities[0].id : 'general'),
      title: '',
      date: defaultDate,
      time: '10:00 AM',
      recurrence: 'weekly',
      location: '',
      host: '',
      notes: ''
    };

    var activityOptions = activities.map(function (a) {
      return '<option value="' + esc(a.id) + '"' + (ev.activityId === a.id ? ' selected' : '') + '>' + esc(a.title) + '</option>';
    }).join('') + '<option value="general"' + (ev.activityId === 'general' ? ' selected' : '') + '>General / Holy Day</option>';

    openEditorModal(
      '<span class="eyebrow">Community Events Schedule</span>' +
      '<h2>' + (existing ? 'Edit Event' : 'Add Specific Event') + '</h2>' +
      '<form id="ev-form">' +
        '<div class="form-grid-2">' +
          '<div class="form-group"><label class="form-label" for="ev-activity">Activity Category</label>' +
            '<select class="form-control" id="ev-activity">' + activityOptions + '</select>' +
          '</div>' +
          '<div class="form-group"><label class="form-label" for="ev-rec">Frequency</label>' +
            '<select class="form-control" id="ev-rec">' +
              '<option value="once"' + (ev.recurrence === 'once' ? ' selected' : '') + '>One-off</option>' +
              '<option value="weekly"' + (ev.recurrence === 'weekly' ? ' selected' : '') + '>Weekly</option>' +
              '<option value="biweekly"' + (ev.recurrence === 'biweekly' ? ' selected' : '') + '>Bi-weekly</option>' +
              '<option value="nineteen-days"' + (ev.recurrence === 'nineteen-days' ? ' selected' : '') + '>Every 19 Days</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="form-group"><label class="form-label" for="ev-title">Event Title *</label>' +
          '<input class="form-control" id="ev-title" required value="' + esc(ev.title) + '" placeholder="e.g. Sunday Morning Devotional">' +
        '</div>' +
        '<div class="form-grid-2">' +
          '<div class="form-group"><label class="form-label" for="ev-date">Start / Event Date *</label>' +
            '<input class="form-control" type="date" id="ev-date" required value="' + esc(ev.date || defaultDate) + '">' +
          '</div>' +
          '<div class="form-group"><label class="form-label" for="ev-time">Time *</label>' +
            '<input class="form-control" id="ev-time" required value="' + esc(ev.time || '') + '" placeholder="e.g. 10:00 AM or 7:30 PM">' +
          '</div>' +
        '</div>' +
        '<div class="form-grid-2">' +
          '<div class="form-group"><label class="form-label" for="ev-location">Location *</label>' +
            '<input class="form-control" id="ev-location" required value="' + esc(ev.location || '') + '" placeholder="e.g. Keiraville, Wollongong">' +
          '</div>' +
          '<div class="form-group"><label class="form-label" for="ev-host">Host *</label>' +
            '<input class="form-control" id="ev-host" required value="' + esc(ev.host || '') + '" placeholder="e.g. Local Host Family">' +
          '</div>' +
        '</div>' +
        '<div class="form-group"><label class="form-label" for="ev-notes">Notes / Details (Optional)</label>' +
          '<textarea class="form-control" id="ev-notes" rows="3" placeholder="e.g. Informal prayers and morning tea; enquire for street address.">' + esc(ev.notes || '') + '</textarea>' +
        '</div>' +
        '<div style="display:flex;gap:0.75rem;justify-content:flex-end;">' +
          '<button type="button" class="btn btn-secondary" id="ev-cancel">Cancel</button>' +
          '<button type="submit" class="btn btn-primary">Save Event</button>' +
        '</div>' +
      '</form>',
      function (body) {
        body.querySelector('#ev-cancel').addEventListener('click', closeEditorModal);
        body.querySelector('#ev-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var title = body.querySelector('#ev-title').value.trim();
          if (!title) { toast('Please enter an event title.', 'error'); return; }
          var d = window.CMSStore.getData();
          if (!d.events) d.events = { eyebrow: 'Events & Gatherings', title: 'Wollongong Bahá’í Events', subtitle: '', scheduleNote: '', items: [] };
          if (!Array.isArray(d.events.items)) d.events.items = [];
          var next = {
            id: ev.id,
            activityId: body.querySelector('#ev-activity').value,
            title: title,
            date: body.querySelector('#ev-date').value,
            time: body.querySelector('#ev-time').value.trim(),
            recurrence: body.querySelector('#ev-rec').value,
            location: body.querySelector('#ev-location').value.trim(),
            host: body.querySelector('#ev-host').value.trim(),
            notes: body.querySelector('#ev-notes').value.trim()
          };
          var idx = d.events.items.findIndex(function (x) { return x.id === ev.id; });
          if (idx >= 0) d.events.items[idx] = next;
          else d.events.items.push(next);
          window.CMSStore.saveData(d);
          closeEditorModal();
          window.AppRenderer.renderAll(true);
          if (drawerOpen && activeTab === 'events') renderDrawerTab('events');
          toast(existing ? 'Event updated.' : 'Event added to schedule.', 'success');
        });
        setTimeout(function () { body.querySelector('#ev-title').focus(); }, 30);
      }
    );
  }

  // ==========================================================================
  // CUSTOM SECTION BUILDER MODAL
  // ==========================================================================
  function openSectionModal(existingId) {
    var data = window.CMSStore.getData();
    var existing = existingId ? (data.customSections || []).find(function (c) { return c.id === existingId; }) : null;
    var newSecId = 'sec-' + Date.now();
    var sec = existing || {
      id: newSecId,
      label: 'Custom Section',
      layout: 'split',
      theme: 'alabaster',
      visible: true,
      eyebrow: 'Community Update',
      title: 'New Custom Section',
      body: 'Add your local announcement, story, or welcoming message here.',
      ctaText: '',
      ctaHref: '#contact',
      mediaKey: 'media_' + newSecId,
      html: '<div class="feature-card"><h3>Custom HTML Block</h3><p>Replace this markup with any custom layout, table, or embedded note.</p></div>',
      cards: [
        { title: 'Item One', text: 'Description of this item.' },
        { title: 'Item Two', text: 'Description of this item.' },
        { title: 'Item Three', text: 'Description of this item.' }
      ]
    };
    var cards = JSON.parse(JSON.stringify(sec.cards || []));

    openEditorModal(
      '<span class="eyebrow">Section Builder</span>' +
      '<h2>' + (existing ? 'Edit Custom Section' : 'Add Custom Section') + '</h2>' +
      '<div class="form-group"><label class="form-label">Section Layout</label>' +
        '<select class="form-control" id="sb-layout">' +
          '<option value="split"' + (sec.layout === 'split' ? ' selected' : '') + '>Split Text + Image</option>' +
          '<option value="cards"' + (sec.layout === 'cards' ? ' selected' : '') + '>Multi-Card Grid</option>' +
          '<option value="callout"' + (sec.layout === 'callout' ? ' selected' : '') + '>Quote / Callout Banner</option>' +
          '<option value="faq"' + (sec.layout === 'faq' ? ' selected' : '') + '>FAQ Accordion</option>' +
          '<option value="html"' + (sec.layout === 'html' ? ' selected' : '') + '>Freeform Custom HTML Block</option>' +
        '</select>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="form-group"><label class="form-label">Admin Label</label><input class="form-control" id="sb-label" value="' + esc(sec.label || '') + '"></div>' +
        '<div class="form-group"><label class="form-label">Eyebrow / Cite</label><input class="form-control" id="sb-eyebrow" value="' + esc(sec.eyebrow || '') + '"></div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">Section Heading</label><input class="form-control" id="sb-title" value="' + esc(sec.title || '') + '"></div>' +
      '<div class="form-group" id="sb-body-wrap"><label class="form-label">Body Text / Quote</label><textarea class="form-control" id="sb-body" rows="3">' + esc(sec.body || '') + '</textarea></div>' +
      '<div class="form-group hidden" id="sb-html-wrap"><label class="form-label">Custom HTML Markup</label><textarea class="form-control" id="sb-html" rows="6" style="font-family:monospace;font-size:0.84rem;">' + esc(sec.html || '') + '</textarea></div>' +
      '<div class="form-grid-2" id="sb-cta-wrap">' +
        '<div class="form-group"><label class="form-label">Button Text (Optional)</label><input class="form-control" id="sb-cta-text" value="' + esc(sec.ctaText || '') + '"></div>' +
        '<div class="form-group"><label class="form-label">Button URL / Anchor</label><input class="form-control" id="sb-cta-href" value="' + esc(sec.ctaHref || '') + '"></div>' +
      '</div>' +
      '<div class="admin-panel-section hidden" id="sb-cards-wrap">' +
        '<h3>Items (Cards / FAQ)</h3><div id="sb-cards-list"></div>' +
        '<button type="button" class="btn btn-sm btn-secondary" id="sb-add-card">+ Add Item</button>' +
      '</div>' +
      '<div style="display:flex;gap:0.75rem;justify-content:flex-end;">' +
        '<button type="button" class="btn btn-secondary" id="sb-cancel">Cancel</button>' +
        '<button type="button" class="btn btn-primary" id="sb-save">Save Section</button>' +
      '</div>',
      function (body) {
        var layoutSel = body.querySelector('#sb-layout');
        function syncLayoutUI() {
          var l = layoutSel.value;
          body.querySelector('#sb-html-wrap').classList.toggle('hidden', l !== 'html');
          body.querySelector('#sb-body-wrap').classList.toggle('hidden', l === 'html');
          body.querySelector('#sb-cards-wrap').classList.toggle('hidden', l !== 'cards' && l !== 'faq');
          body.querySelector('#sb-cta-wrap').classList.toggle('hidden', l === 'cards' || l === 'faq' || l === 'html');
        }
        function renderCardsEditor() {
          var box = body.querySelector('#sb-cards-list');
          box.innerHTML = cards.map(function (c, idx) {
            return '<div style="display:grid;gap:0.35rem;padding:0.65rem;background:#fff;border:1px solid var(--color-border);border-radius:7px;margin-bottom:0.5rem;">' +
              '<div style="display:flex;gap:0.4rem;">' +
                '<input class="form-control" data-ci="' + idx + '" data-cf="title" value="' + esc(c.title || '') + '" placeholder="Title / Question">' +
                '<button type="button" class="btn btn-sm btn-danger" data-cdel="' + idx + '">Remove</button>' +
              '</div>' +
              '<textarea class="form-control" rows="2" data-ci="' + idx + '" data-cf="text" placeholder="Description / Answer">' + esc(c.text || '') + '</textarea>' +
            '</div>';
          }).join('');
          box.querySelectorAll('[data-ci]').forEach(function (inp) {
            inp.addEventListener('input', function () {
              cards[parseInt(inp.getAttribute('data-ci'), 10)][inp.getAttribute('data-cf')] = inp.value;
            });
          });
          box.querySelectorAll('[data-cdel]').forEach(function (b) {
            b.addEventListener('click', function () {
              cards.splice(parseInt(b.getAttribute('data-cdel'), 10), 1);
              renderCardsEditor();
            });
          });
        }
        layoutSel.addEventListener('change', syncLayoutUI);
        body.querySelector('#sb-add-card').addEventListener('click', function () {
          cards.push({ title: 'New Item', text: 'Enter details here.' });
          renderCardsEditor();
        });
        syncLayoutUI();
        renderCardsEditor();

        body.querySelector('#sb-cancel').addEventListener('click', closeEditorModal);
        body.querySelector('#sb-save').addEventListener('click', function () {
          var d = window.CMSStore.getData();
          if (!d.media) d.media = {};
          var secMediaKey = sec.mediaKey || ('media_' + sec.id);
          if (!d.media[secMediaKey]) {
            d.media[secMediaKey] = {
              type: 'placeholder', src: '', placeholderScene: 'gathering',
              placeholderTitle: body.querySelector('#sb-title').value.trim() || 'Custom Section Photo',
              placeholderSubtitle: 'Click Edit Photo to upload a local image',
              caption: 'Placeholder image for this section.', alt: 'Section image placeholder',
              consentVerified: false, consentNote: ''
            };
          }
          var next = {
            id: sec.id,
            label: body.querySelector('#sb-label').value.trim() || 'Custom Section',
            layout: layoutSel.value,
            theme: 'alabaster',
            visible: sec.visible !== false,
            eyebrow: body.querySelector('#sb-eyebrow').value.trim(),
            title: body.querySelector('#sb-title').value.trim(),
            body: body.querySelector('#sb-body').value,
            ctaText: body.querySelector('#sb-cta-text').value.trim(),
            ctaHref: normalizeInputUrl(body.querySelector('#sb-cta-href').value),
            mediaKey: secMediaKey,
            html: body.querySelector('#sb-html').value,
            cards: cards
          };
          if (!d.customSections) d.customSections = [];
          var foundIdx = d.customSections.findIndex(function (x) { return x.id === sec.id; });
          if (foundIdx >= 0) d.customSections[foundIdx] = next;
          else {
            d.customSections.push(next);
            d.homeSectionsOrder.push(next.id);
          }
          window.CMSStore.saveData(d);
          closeEditorModal();
          window.AppRenderer.renderAll(true);
          if (drawerOpen) renderDrawerTab(activeTab);
          toast(existing ? 'Custom section updated.' : 'Custom section added.', 'success');
        });
      }
    );
  }

  // ==========================================================================
  // NEWSLETTER ISSUE EDITOR MODAL
  // ==========================================================================
  function openIssueModal(issueId) {
    var data = window.CMSStore.getData();
    var existing = issueId ? (data.newsletter.issues || []).find(function (i) { return i.id === issueId; }) : null;
    var newIssueId = 'issue-' + Date.now();
    var newIssueMediaKey = 'media_' + newIssueId;
    var issue = existing || {
      id: newIssueId,
      issueNumber: 'Issue ' + ((data.newsletter.issues || []).length + 1),
      season: 'Spring 2026',
      publishDate: new Date().toISOString().slice(0, 10),
      status: 'draft',
      featured: false,
      mediaKey: newIssueMediaKey,
      title: 'New Quarterly Edition',
      summary: 'A short summary welcoming readers to this seasonal edition.',
      quote: '“The earth is but one country, and mankind its citizens.” — Bahá’u’lláh',
      articles: [{ heading: 'Opening Reflection', body: 'Write your local Wollongong story here.' }]
    };
    var articles = JSON.parse(JSON.stringify(issue.articles || []));
    var mediaKeys = Object.keys(data.media || {});
    if (mediaKeys.indexOf(issue.mediaKey) === -1) mediaKeys.unshift(issue.mediaKey);

    openEditorModal(
      '<span class="eyebrow">Newsletter Sub-Site CMS</span>' +
      '<h2>' + (existing ? 'Edit Quarterly Issue' : 'Create Quarterly Issue') + '</h2>' +
      '<div class="form-grid-2">' +
        '<div class="form-group"><label class="form-label">Issue Number</label><input class="form-control" id="ni-num" value="' + esc(issue.issueNumber) + '"></div>' +
        '<div class="form-group"><label class="form-label">Season</label><input class="form-control" id="ni-season" value="' + esc(issue.season) + '"></div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">Issue Title</label><input class="form-control" id="ni-title" value="' + esc(issue.title) + '"></div>' +
      '<div class="form-grid-2">' +
        '<div class="form-group"><label class="form-label">Publish Date</label><input class="form-control" type="date" id="ni-date" value="' + esc(issue.publishDate || '') + '"></div>' +
        '<div class="form-group"><label class="form-label">Status</label>' +
          '<select class="form-control" id="ni-status">' +
            '<option value="draft"' + (issue.status === 'draft' ? ' selected' : '') + '>Draft Preview</option>' +
            '<option value="published"' + (issue.status === 'published' ? ' selected' : '') + '>Published</option>' +
          '</select>' +
        '</div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="form-group"><label class="form-label">Cover Media Slot</label>' +
          '<select class="form-control" id="ni-media">' +
            mediaKeys.map(function (k) {
              return '<option value="' + esc(k) + '"' + (issue.mediaKey === k ? ' selected' : '') + '>' + esc(k) + '</option>';
            }).join('') +
          '</select>' +
        '</div>' +
        '<div class="form-group" style="display:flex;align-items:flex-end;">' +
          '<label class="toggle-row" style="width:100%;"><span><strong>Set as Featured Issue</strong></span><input type="checkbox" id="ni-featured"' + (issue.featured ? ' checked' : '') + '></label>' +
        '</div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">Summary</label><textarea class="form-control" id="ni-summary" rows="2">' + esc(issue.summary || '') + '</textarea></div>' +
      '<div class="form-group"><label class="form-label">Featured Quotation</label><input class="form-control" id="ni-quote" value="' + esc(issue.quote || '') + '"></div>' +
      '<div class="admin-panel-section">' +
        '<h3>Articles inside this Issue</h3><div id="ni-articles-box"></div>' +
        '<button type="button" class="btn btn-sm btn-secondary" id="ni-add-art">+ Add Article</button>' +
      '</div>' +
      '<div style="display:flex;gap:0.75rem;justify-content:flex-end;">' +
        '<button type="button" class="btn btn-secondary" id="ni-cancel">Cancel</button>' +
        '<button type="button" class="btn btn-primary" id="ni-save">Save Issue</button>' +
      '</div>',
      function (body) {
        function renderArts() {
          var box = body.querySelector('#ni-articles-box');
          box.innerHTML = articles.map(function (a, i) {
            return '<div style="padding:0.65rem;background:#fff;border:1px solid var(--color-border);border-radius:7px;margin-bottom:0.5rem;">' +
              '<div style="display:flex;gap:0.4rem;margin-bottom:0.4rem;">' +
                '<input class="form-control" data-ai="' + i + '" data-af="heading" value="' + esc(a.heading || '') + '" placeholder="Article heading">' +
                '<button type="button" class="btn btn-sm btn-danger" data-adel="' + i + '">Remove</button>' +
              '</div>' +
              '<textarea class="form-control" rows="3" data-ai="' + i + '" data-af="body" placeholder="Article body">' + esc(a.body || '') + '</textarea>' +
            '</div>';
          }).join('');
          box.querySelectorAll('[data-ai]').forEach(function (inp) {
            inp.addEventListener('input', function () {
              articles[parseInt(inp.getAttribute('data-ai'), 10)][inp.getAttribute('data-af')] = inp.value;
            });
          });
          box.querySelectorAll('[data-adel]').forEach(function (b) {
            b.addEventListener('click', function () {
              articles.splice(parseInt(b.getAttribute('data-adel'), 10), 1);
              renderArts();
            });
          });
        }
        renderArts();
        body.querySelector('#ni-add-art').addEventListener('click', function () {
          articles.push({ heading: 'New Story', body: 'Write details here.' });
          renderArts();
        });
        body.querySelector('#ni-cancel').addEventListener('click', closeEditorModal);
        body.querySelector('#ni-save').addEventListener('click', function () {
          var d = window.CMSStore.getData();
          var chosenMediaKey = body.querySelector('#ni-media').value;
          if (!d.media) d.media = {};
          if (!d.media[chosenMediaKey]) {
            d.media[chosenMediaKey] = {
              type: 'placeholder', src: '', placeholderScene: 'newsletter',
              placeholderTitle: body.querySelector('#ni-title').value.trim() || 'Quarterly Cover',
              placeholderSubtitle: body.querySelector('#ni-season').value.trim() || 'Seasonal Edition',
              caption: 'Placeholder cover image for this newsletter edition.', alt: 'Newsletter cover placeholder',
              consentVerified: false, consentNote: ''
            };
          }
          var featured = body.querySelector('#ni-featured').checked;
          if (featured) {
            (d.newsletter.issues || []).forEach(function (x) { x.featured = false; });
          }
          var next = {
            id: issue.id,
            issueNumber: body.querySelector('#ni-num').value.trim(),
            season: body.querySelector('#ni-season').value.trim(),
            publishDate: body.querySelector('#ni-date').value,
            status: body.querySelector('#ni-status').value,
            featured: featured,
            mediaKey: body.querySelector('#ni-media').value,
            title: body.querySelector('#ni-title').value.trim(),
            summary: body.querySelector('#ni-summary').value.trim(),
            quote: body.querySelector('#ni-quote').value.trim(),
            articles: articles
          };
          var idx = d.newsletter.issues.findIndex(function (x) { return x.id === issue.id; });
          if (idx >= 0) d.newsletter.issues[idx] = next;
          else d.newsletter.issues.unshift(next);
          window.CMSStore.saveData(d);
          closeEditorModal();
          window.AppRenderer.renderAll(true);
          if (drawerOpen) renderDrawerTab('newsletter');
          toast('Newsletter issue saved.', 'success');
        });
      }
    );
  }

  // ==========================================================================
  // DRAWER TABS
  // ==========================================================================
  function renderDrawerTab(tab) {
    var body = document.getElementById('admin-drawer-body');
    if (!body) return;
    var data = window.CMSStore.getData();

    if (tab === 'page') {
      var order = data.homeSectionsOrder || [];
      var secRows = order.map(function (secId, idx) {
        var meta = (data.sectionsMeta && data.sectionsMeta[secId]) || null;
        var custom = (data.customSections || []).find(function (c) { return c.id === secId; });
        var label = custom ? custom.label : (meta ? meta.label : secId);
        var visible = custom ? (custom.visible !== false) : (meta ? meta.visible !== false : true);
        var theme = custom ? custom.theme : (meta ? meta.theme : 'alabaster');
        return '<div class="admin-list-row">' +
          '<div class="admin-list-row-info"><strong>' + esc(label) + (custom ? ' (Custom)' : '') + '</strong><small>' + (visible ? 'Visible' : 'Hidden') + '</small></div>' +
          '<div class="admin-row-actions">' +
            '<button type="button" class="btn btn-sm btn-secondary" data-psec="up" data-id="' + esc(secId) + '"' + (idx === 0 ? ' disabled' : '') + '>Up</button>' +
            '<button type="button" class="btn btn-sm btn-secondary" data-psec="down" data-id="' + esc(secId) + '"' + (idx === order.length - 1 ? ' disabled' : '') + '>Down</button>' +
            '<button type="button" class="btn btn-sm btn-secondary" data-psec="toggle" data-id="' + esc(secId) + '">' + (visible ? 'Hide' : 'Show') + '</button>' +
            (custom ? '<button type="button" class="btn btn-sm btn-secondary" data-psec="edit" data-id="' + esc(secId) + '">Edit</button><button type="button" class="btn btn-sm btn-danger" data-psec="delete" data-id="' + esc(secId) + '">Del</button>' : '') +
          '</div>' +
        '</div>';
      }).join('');

      var princRows = (data.about.principles || []).map(function (p, i) {
        return '<div class="admin-list-row">' +
          '<div class="admin-list-row-info"><strong>' + esc(p.title) + '</strong></div>' +
          '<div class="admin-row-actions"><button type="button" class="btn btn-sm btn-danger" data-del-princ="' + i + '">Remove</button></div>' +
        '</div>';
      }).join('');

      var actRows = (data.activities.items || []).map(function (a, i) {
        return '<div class="admin-list-row">' +
          '<div class="admin-list-row-info"><strong>' + esc(a.title) + '</strong><small>' + esc(a.badge) + '</small></div>' +
          '<div class="admin-row-actions">' +
            '<button type="button" class="btn btn-sm btn-secondary" data-add-ev-for="' + esc(a.id) + '">+ Event</button>' +
            '<button type="button" class="btn btn-sm btn-danger" data-del-act="' + i + '">Remove</button>' +
          '</div>' +
        '</div>';
      }).join('');

      var quoteRows = (data.hero.quotes || []).map(function (q, i) {
        return '<div class="admin-list-row">' +
          '<div class="admin-list-row-info"><strong>' + esc(q.author) + '</strong><small>' + esc(q.text.slice(0, 48)) + '...</small></div>' +
          '<div class="admin-row-actions"><button type="button" class="btn btn-sm btn-danger" data-del-quote="' + i + '">Remove</button></div>' +
        '</div>';
      }).join('');

      body.innerHTML =
        '<div class="admin-panel-section">' +
          '<h3>Home Page Sections</h3>' +
          secRows +
          '<button type="button" class="btn btn-primary btn-sm btn-block" id="ad-add-custom-sec" style="margin-top:0.5rem;">+ Add Custom Section</button>' +
        '</div>' +
        '<div class="admin-panel-section">' +
          '<h3>About Principles Cards</h3>' + princRows +
          '<button type="button" class="btn btn-sm btn-secondary" id="ad-add-princ">+ Add Principle Card</button>' +
        '</div>' +
        '<div class="admin-panel-section">' +
          '<h3>Local Activities Cards</h3>' + actRows +
          '<button type="button" class="btn btn-sm btn-secondary" id="ad-add-act">+ Add Activity Card</button>' +
        '</div>' +
        '<div class="admin-panel-section">' +
          '<h3>Hero Rotating Quotes</h3>' + quoteRows +
          '<button type="button" class="btn btn-sm btn-secondary" id="ad-add-quote">+ Add Quote</button>' +
        '</div>';

      body.querySelectorAll('[data-psec]').forEach(function (b) {
        b.addEventListener('click', function () {
          handleSectionAction(b.getAttribute('data-id'), b.getAttribute('data-psec'));
        });
      });
      body.querySelector('#ad-add-custom-sec').addEventListener('click', function () { openSectionModal(null); });
      body.querySelector('#ad-add-princ').addEventListener('click', function () {
        openQuickFieldsModal('Add Principle Card', [
          { label: 'Principle Title', value: 'Harmony of Science & Religion' },
          { label: 'Short Description', type: 'textarea', value: 'Science and faith work together to guide human progress.' }
        ], function (vals) {
          var t = String(vals[0] || '').trim();
          if (!t) return;
          var d = window.CMSStore.getData();
          d.about.principles.push({ id: 'p-' + Date.now(), title: t, description: String(vals[1] || '').trim() });
          window.CMSStore.saveData(d);
          window.AppRenderer.renderAll(true);
          renderDrawerTab('page');
        });
      });
      body.querySelectorAll('[data-del-princ]').forEach(function (b) {
        b.addEventListener('click', function () {
          var d = window.CMSStore.getData();
          d.about.principles.splice(parseInt(b.getAttribute('data-del-princ'), 10), 1);
          window.CMSStore.saveData(d);
          window.AppRenderer.renderAll(true);
          renderDrawerTab('page');
        });
      });
      body.querySelector('#ad-add-act').addEventListener('click', function () {
        openQuickFieldsModal('Add Activity Card', [
          { label: 'Activity Title', value: 'Community Tea & Conversation' }
        ], function (vals) {
          var t = String(vals[0] || '').trim();
          if (!t) return;
          var d = window.CMSStore.getData();
          var newActId = 'act-' + Date.now();
          var newActMedia = 'media_' + newActId;
          if (!d.media) d.media = {};
          d.media[newActMedia] = {
            type: 'placeholder', src: '', placeholderScene: 'gathering',
            placeholderTitle: t,
            placeholderSubtitle: 'Click Edit Photo to upload a local image',
            caption: 'Placeholder image for ' + t + '.', alt: t + ' placeholder',
            consentVerified: false, consentNote: ''
          };
          d.activities.items.push({
            id: newActId, badge: 'Open', title: t,
            description: 'Click here to edit this description inline.',
            scheduleHeading: 'Scheduled Gatherings',
            specificBtnText: 'View ' + t,
            allEventsBtnText: 'All Events',
            meta: 'Greater Wollongong — Enquire for dates',
            mediaKey: newActMedia
          });
          window.CMSStore.saveData(d);
          window.AppRenderer.renderAll(true);
          renderDrawerTab('page');
        });
      });
      body.querySelectorAll('[data-add-ev-for]').forEach(function (b) {
        b.addEventListener('click', function () {
          openEventModal(null, b.getAttribute('data-add-ev-for'));
        });
      });
      body.querySelectorAll('[data-del-act]').forEach(function (b) {
        b.addEventListener('click', function () {
          var d = window.CMSStore.getData();
          d.activities.items.splice(parseInt(b.getAttribute('data-del-act'), 10), 1);
          window.CMSStore.saveData(d);
          window.AppRenderer.renderAll(true);
          renderDrawerTab('page');
        });
      });
      body.querySelector('#ad-add-quote').addEventListener('click', function () {
        openQuickFieldsModal('Add Hero Quote', [
          { label: 'Quote Text', type: 'textarea', value: '“Let your vision be world-embracing, rather than confined to your own self.”' },
          { label: 'Author', value: 'Bahá’u’lláh' }
        ], function (vals) {
          var q = String(vals[0] || '').trim();
          if (!q) return;
          var a = String(vals[1] || '').trim() || 'Bahá’u’lláh';
          var d = window.CMSStore.getData();
          d.hero.quotes.push({ text: q, author: a });
          window.CMSStore.saveData(d);
          window.AppRenderer.renderAll(true);
          renderDrawerTab('page');
        });
      });
      body.querySelectorAll('[data-del-quote]').forEach(function (b) {
        b.addEventListener('click', function () {
          var d = window.CMSStore.getData();
          if (d.hero.quotes.length <= 1) { toast('Keep at least one hero quote.', 'info'); return; }
          d.hero.quotes.splice(parseInt(b.getAttribute('data-del-quote'), 10), 1);
          window.CMSStore.saveData(d);
          window.AppRenderer.renderAll(true);
          renderDrawerTab('page');
        });
      });
    }

    if (tab === 'events') {
      var evList = (data.events && Array.isArray(data.events.items)) ? data.events.items : [];
      var activities = (data.activities && data.activities.items) || [];
      var rows = evList.length
        ? evList.map(function (ev) {
            var act = activities.find(function (a) { return a.id === ev.activityId; });
            var rec = window.AppRenderer.getRecurrenceMeta(ev.recurrence);
            var dates = window.AppRenderer.computeEventDates(ev.date, ev.recurrence);
            return '<div class="admin-list-row" style="align-items:flex-start;">' +
              '<div class="admin-list-row-info">' +
                '<strong>' + esc(ev.title) + '</strong>' +
                '<small>' + esc(act ? act.title : 'General / Holy Day') + ' | ' + esc(rec.label) + '</small><br>' +
                '<small>' + esc(dates.formattedNext) + (ev.time ? ' at ' + esc(ev.time) : '') + '</small><br>' +
                '<small>Location: ' + esc(ev.location || 'TBA') + ' | Host: ' + esc(ev.host || 'TBA') + '</small>' +
              '</div>' +
              '<div class="admin-row-actions">' +
                '<button type="button" class="btn btn-sm btn-secondary" data-evedit="' + esc(ev.id) + '">Edit</button>' +
                '<button type="button" class="btn btn-sm btn-danger" data-evdel="' + esc(ev.id) + '">Remove</button>' +
              '</div>' +
            '</div>';
          }).join('')
        : '<p style="font-size:0.84rem;color:var(--color-text-muted);">No events scheduled yet. Click Add Event below to schedule gatherings under your local activities.</p>';

      body.innerHTML =
        '<div class="admin-panel-section">' +
          '<h3>Community Events Schedule (' + evList.length + ')</h3>' +
          '<p style="font-size:0.83rem;color:var(--color-text-muted);">Events assigned to an activity appear underneath that card on the Home page and on the dedicated Events sub-site. Supports One-off, Weekly, Bi-weekly, and Every 19 Days schedules.</p>' +
          rows +
          '<button type="button" class="btn btn-primary btn-sm btn-block" id="ev-add-drawer-btn" style="margin-top:0.5rem;">+ Add Event</button>' +
          '<button type="button" class="btn btn-secondary btn-sm btn-block" id="ev-open-subsite-btn" style="margin-top:0.45rem;">Open Events Sub-Site</button>' +
        '</div>';

      body.querySelector('#ev-add-drawer-btn').addEventListener('click', function () { openEventModal(null); });
      body.querySelector('#ev-open-subsite-btn').addEventListener('click', function () {
        navigateAdmin('events');
        closeDrawer();
      });
      body.querySelectorAll('[data-evedit]').forEach(function (b) {
        b.addEventListener('click', function () { openEventModal(b.getAttribute('data-evedit')); });
      });
      body.querySelectorAll('[data-evdel]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-evdel');
          openConfirmModal('Remove this event from the schedule?', function () {
            var d = window.CMSStore.getData();
            d.events.items = (d.events.items || []).filter(function (x) { return x.id !== id; });
            window.CMSStore.saveData(d);
            window.AppRenderer.renderAll(true);
            renderDrawerTab('events');
            toast('Event removed.', 'info');
          });
        });
      });
    }

    if (tab === 'newsletter') {
      var issues = (data.newsletter && data.newsletter.issues) || [];
      var nlRows = issues.map(function (iss) {
        return '<div class="admin-list-row">' +
          '<div class="admin-list-row-info"><strong>' + esc(iss.title) + '</strong><small>' + esc(iss.season) + ' | ' + esc(iss.status) + (iss.featured ? ' | Featured' : '') + '</small></div>' +
          '<div class="admin-row-actions">' +
            '<button type="button" class="btn btn-sm btn-secondary" data-nledit="' + esc(iss.id) + '">Edit</button>' +
            '<button type="button" class="btn btn-sm btn-danger" data-nldel="' + esc(iss.id) + '">Remove</button>' +
          '</div>' +
        '</div>';
      }).join('');

      body.innerHTML =
        '<div class="admin-panel-section">' +
          '<h3>Quarterly Newsletter Issues</h3>' +
          '<p style="font-size:0.83rem;color:var(--color-text-muted);">Manage editions displayed on the Newsletter sub-site.</p>' +
          nlRows +
          '<button type="button" class="btn btn-primary btn-sm btn-block" id="nl-add-btn" style="margin-top:0.5rem;">+ New Quarterly Issue</button>' +
          '<button type="button" class="btn btn-secondary btn-sm btn-block" id="nl-open-subsite-btn" style="margin-top:0.45rem;">Open Newsletter Sub-Site</button>' +
        '</div>';

      body.querySelector('#nl-open-subsite-btn').addEventListener('click', function () {
        navigateAdmin('newsletter');
        closeDrawer();
      });
      body.querySelector('#nl-add-btn').addEventListener('click', function () { openIssueModal(null); });
      body.querySelectorAll('[data-nledit]').forEach(function (b) {
        b.addEventListener('click', function () { openIssueModal(b.getAttribute('data-nledit')); });
      });
      body.querySelectorAll('[data-nldel]').forEach(function (b) {
        b.addEventListener('click', function () {
          var issueId = b.getAttribute('data-nldel');
          openConfirmModal('Delete this newsletter issue?', function () {
            var d = window.CMSStore.getData();
            d.newsletter.issues = d.newsletter.issues.filter(function (x) { return x.id !== issueId; });
            window.CMSStore.saveData(d);
            window.AppRenderer.renderAll(true);
            renderDrawerTab('newsletter');
          });
        });
      });
    }

    if (tab === 'design') {
      var th = data.theme;
      var br = data.brand;
      body.innerHTML =
        '<div class="admin-panel-section">' +
          '<h3>Identity</h3>' +
          '<div class="form-group"><label class="form-label">Site Title</label><input class="form-control" id="ds-title" value="' + esc(br.siteTitle) + '"></div>' +
          '<div class="form-group"><label class="form-label">Region Subtitle</label><input class="form-control" id="ds-sub" value="' + esc(br.regionSubtitle) + '"></div>' +
          '<p style="font-size:0.8rem;color:var(--color-text-muted);margin:0;">Click the emblem in the top-left corner of the header to change or restore it.</p>' +
        '</div>' +
        '<div class="admin-panel-section">' +
          '<h3>Color Palette</h3>' +
          '<div class="form-grid-2">' +
            '<div class="form-group"><label class="form-label">Primary</label><div class="color-input-row"><input type="color" id="th-primary" value="' + esc(th.primary) + '"><input class="form-control" id="th-primary-hex" value="' + esc(th.primary) + '"></div></div>' +
            '<div class="form-group"><label class="form-label">Primary Accent</label><div class="color-input-row"><input type="color" id="th-accent" value="' + esc(th.accent) + '"><input class="form-control" id="th-accent-hex" value="' + esc(th.accent) + '"></div></div>' +
            '<div class="form-group"><label class="form-label">Secondary Accent</label><div class="color-input-row"><input type="color" id="th-gold" value="' + esc(th.gold) + '"><input class="form-control" id="th-gold-hex" value="' + esc(th.gold) + '"></div></div>' +
            '<div class="form-group"><label class="form-label">Background</label><div class="color-input-row"><input type="color" id="th-bg" value="' + esc(th.bg) + '"><input class="form-control" id="th-bg-hex" value="' + esc(th.bg) + '"></div></div>' +
          '</div>' +
          '<div class="form-group"><label class="form-label">Typography Pairing</label>' +
            '<select class="form-control" id="th-font">' +
              '<option value="lora-jakarta"' + (th.fontPreset === 'lora-jakarta' ? ' selected' : '') + '>Lora + Plus Jakarta Sans (Recommended)</option>' +
              '<option value="georgia-system"' + (th.fontPreset === 'georgia-system' ? ' selected' : '') + '>Georgia + System Sans (Offline Classic)</option>' +
              '<option value="palatino-clean"' + (th.fontPreset === 'palatino-clean' ? ' selected' : '') + '>Palatino + Clean Sans</option>' +
            '</select>' +
          '</div>' +
          '<div class="form-group"><label class="form-label">Corner Radius: <span id="th-rad-val">' + esc(th.radiusBase) + 'px</span></label>' +
            '<input type="range" id="th-radius" min="0" max="24" value="' + esc(th.radiusBase) + '" style="width:100%;"></div>' +
          '<button type="button" class="btn btn-primary btn-block" id="ds-save">Apply &amp; Save Design</button>' +
        '</div>';

      function applyLivePreviewColors() {
        var dLive = window.CMSStore.getData();
        dLive.theme.primary = body.querySelector('#th-primary').value;
        dLive.theme.accent = body.querySelector('#th-accent').value;
        dLive.theme.gold = body.querySelector('#th-gold').value;
        dLive.theme.bg = body.querySelector('#th-bg').value;
        dLive.theme.radiusBase = parseInt(body.querySelector('#th-radius').value, 10);
        window.CMSStore.saveData(dLive);
        window.AppRenderer.renderAll(true);
      }

      [['th-primary', 'th-primary-hex'], ['th-accent', 'th-accent-hex'], ['th-gold', 'th-gold-hex'], ['th-bg', 'th-bg-hex']].forEach(function (pair) {
        var c = body.querySelector('#' + pair[0]);
        var t = body.querySelector('#' + pair[1]);
        c.addEventListener('input', function () {
          t.value = c.value;
          applyLivePreviewColors();
        });
        t.addEventListener('input', function () {
          if (/^#[0-9a-f]{6}$/i.test(t.value)) {
            c.value = t.value;
            applyLivePreviewColors();
          }
        });
      });
      var rad = body.querySelector('#th-radius');
      rad.addEventListener('input', function () {
        body.querySelector('#th-rad-val').textContent = rad.value + 'px';
        applyLivePreviewColors();
      });

      body.querySelector('#ds-save').addEventListener('click', function () {
        var d = window.CMSStore.getData();
        d.brand.siteTitle = body.querySelector('#ds-title').value.trim();
        d.brand.regionSubtitle = body.querySelector('#ds-sub').value.trim();
        d.theme.primary = body.querySelector('#th-primary').value;
        d.theme.accent = body.querySelector('#th-accent').value;
        d.theme.gold = body.querySelector('#th-gold').value;
        d.theme.bg = body.querySelector('#th-bg').value;
        d.theme.fontPreset = body.querySelector('#th-font').value;
        d.theme.radiusBase = parseInt(rad.value, 10);
        window.CMSStore.saveData(d);
        window.AppRenderer.renderAll(true);
        toast('Design updated live.', 'success');
      });
    }

    if (tab === 'inbox') {
      var allSubs = window.CMSStore.getSubmissions();
      var subs = inboxFilter === 'all' ? allSubs : allSubs.filter(function (s) { return s.type === inboxFilter; });
      var listHtml = subs.length
        ? subs.map(function (s) {
            var d = s.data || {};
            return '<div class="inbox-card">' +
              '<div class="inbox-card-head">' +
                '<span class="plain-kicker">' + esc(s.type) + '</span>' +
                '<button type="button" class="btn btn-sm btn-danger" data-subdel="' + esc(s.id) + '">Remove</button>' +
              '</div>' +
              '<div><strong>' + esc(d.name || 'Unnamed') + '</strong> — ' + esc(d.email || '') + '</div>' +
              (d.phone ? '<div>WhatsApp: ' + esc(d.phone) + '</div>' : '') +
              (d.suburb ? '<div>Suburb: ' + esc(d.suburb) + '</div>' : '') +
              (d.channels ? '<div>Channels: ' + esc(Array.isArray(d.channels) ? d.channels.join(', ') : d.channels) + '</div>' : '') +
              (d.subject ? '<div>Topic: ' + esc(d.subject) + '</div>' : '') +
              (d.message ? '<div style="margin-top:0.35rem;color:var(--color-text-muted);">' + esc(d.message) + '</div>' : '') +
              '<small style="display:block;margin-top:0.35rem;color:var(--color-text-muted);">' + esc(new Date(s.submittedAt).toLocaleString()) + '</small>' +
            '</div>';
          }).join('')
        : '<p style="font-size:0.86rem;color:var(--color-text-muted);">No submissions recorded yet. Submit the Get Involved or Contact form to test.</p>';

      body.innerHTML =
        '<div class="admin-panel-section">' +
          '<h3>Submissions Inbox (' + allSubs.length + ')</h3>' +
          '<div style="display:flex;gap:0.45rem;flex-wrap:wrap;margin-bottom:0.85rem;">' +
            '<select class="form-control" id="in-filter" style="flex:1;min-width:120px;">' +
              '<option value="all"' + (inboxFilter === 'all' ? ' selected' : '') + '>All</option>' +
              '<option value="signup"' + (inboxFilter === 'signup' ? ' selected' : '') + '>Sign-ups</option>' +
              '<option value="newsletter"' + (inboxFilter === 'newsletter' ? ' selected' : '') + '>Newsletter</option>' +
              '<option value="contact"' + (inboxFilter === 'contact' ? ' selected' : '') + '>Contact</option>' +
            '</select>' +
            '<button type="button" class="btn btn-sm btn-primary" id="in-csv">Export CSV</button>' +
          '</div>' +
          listHtml +
        '</div>';

      body.querySelector('#in-filter').addEventListener('change', function (e) {
        inboxFilter = e.target.value;
        renderDrawerTab('inbox');
      });
      body.querySelector('#in-csv').addEventListener('click', function () {
        downloadFile('wollongong-bahai-submissions.csv', window.CMSStore.exportCSV(inboxFilter), 'text/csv;charset=utf-8');
        toast('CSV downloaded.', 'success');
      });
      body.querySelectorAll('[data-subdel]').forEach(function (b) {
        b.addEventListener('click', function () {
          window.CMSStore.deleteSubmission(b.getAttribute('data-subdel'));
          renderDrawerTab('inbox');
        });
      });
    }

    if (tab === 'backup') {
      body.innerHTML =
        '<div class="admin-panel-section">' +
          '<h3>How Saving Works &amp; Publishing</h3>' +
          '<p style="font-size:0.83rem;color:var(--color-text-muted);">In this static mock-up, edits save immediately to <strong>your own browser</strong> (localStorage). To share or publish your edits to everyone on a live URL, download the updated single-file HTML below and upload it — or connect a free cloud database when ready to launch.</p>' +
          '<button type="button" class="btn btn-primary btn-block" id="bk-export-html" style="margin-bottom:0.55rem;">Download Updated Single-File Website (.html)</button>' +
          '<button type="button" class="btn btn-secondary btn-block" id="bk-export-json" style="margin-bottom:0.55rem;">Download Site Backup (JSON)</button>' +
          '<label class="btn btn-secondary btn-block" style="margin-bottom:0.55rem;cursor:pointer;">Import Site Backup (JSON)<input type="file" id="bk-import-json" accept="application/json,.json" hidden></label>' +
          '<button type="button" class="btn btn-secondary btn-block" id="bk-snapshot">Export Clean Read-Only Page Snapshot</button>' +
        '</div>' +
        '<div class="admin-panel-section">' +
          '<h3>Reset Mock-up</h3>' +
          '<p style="font-size:0.84rem;color:var(--color-text-muted);">Restore all text, placeholders, events, themes, custom sections, and newsletter issues to factory defaults.</p>' +
          '<button type="button" class="btn btn-danger btn-block" id="bk-reset">Reset to Default Mock-up</button>' +
        '</div>';

      body.querySelector('#bk-export-html').addEventListener('click', function () {
        if (!window.__SINGLE_FILE_SPA__) {
          toast('Open wollongong-bahai-all-in-one.html to export a full self-contained bundle with edits baked in.', 'info');
          return;
        }
        var clone = document.documentElement.cloneNode(true);
        var adminRoot = clone.querySelector('#admin-studio-root');
        if (adminRoot) adminRoot.remove();
        var toastWrap = clone.querySelector('#toast-container');
        if (toastWrap) toastWrap.innerHTML = '';
        var readerModal = clone.querySelector('#newsletter-reader-modal');
        if (readerModal) readerModal.classList.add('hidden');
        clone.querySelectorAll('.section-admin-bar,.media-edit-btn,#canvas-add-section-btn,.activity-event-admin-row,.social-edit-url-btn,.js-add-event,.js-edit-event,.js-delete-event,.js-edit-issue,#nl-quick-new-issue-btn').forEach(function (el) { el.remove(); });
        var clonedBody = clone.querySelector('body');
        clonedBody.classList.remove('admin-logged-in', 'live-edit-active', 'admin-modal-open', 'modal-open');
        clonedBody.setAttribute('data-page', 'home');
        clone.querySelectorAll('[contenteditable]').forEach(function (el) { el.removeAttribute('contenteditable'); });
        var oldBaked = clone.querySelector('#baked-cms-data');
        if (oldBaked) oldBaked.remove();
        var scriptEl = document.createElement('script');
        scriptEl.id = 'baked-cms-data';
        var safeJson = JSON.stringify(window.CMSStore.getData()).replace(/<\//g, '<\\/');
        scriptEl.textContent = 'window.__INITIAL_CMS_DATA__ = ' + safeJson + ';';
        clonedBody.insertBefore(scriptEl, clonedBody.querySelector('script'));
        downloadFile('wollongong-bahai-updated.html', '<!DOCTYPE html>\n' + clone.outerHTML, 'text/html;charset=utf-8');
        toast('Updated single-file website downloaded.', 'success');
      });
      body.querySelector('#bk-export-json').addEventListener('click', function () {
        downloadFile('wollongong-bahai-cms-backup.json', window.CMSStore.exportJSON(), 'application/json');
        toast('JSON backup exported.', 'success');
      });
      body.querySelector('#bk-import-json').addEventListener('change', function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function (ev) {
          var res = window.CMSStore.importJSON(ev.target.result);
          if (!res.ok) { toast(res.error, 'error'); return; }
          window.AppRenderer.renderAll(true);
          renderDrawerTab('backup');
          toast('Backup imported successfully.', 'success');
        };
        reader.readAsText(file);
      });
      body.querySelector('#bk-snapshot').addEventListener('click', function () {
        var clone = document.documentElement.cloneNode(true);
        var adminRoot = clone.querySelector('#admin-studio-root');
        if (adminRoot) adminRoot.remove();
        var toastWrap = clone.querySelector('#toast-container');
        if (toastWrap) toastWrap.innerHTML = '';
        var readerModal = clone.querySelector('#newsletter-reader-modal');
        if (readerModal) readerModal.classList.add('hidden');
        clone.querySelectorAll('.section-admin-bar,.media-edit-btn,#canvas-add-section-btn,.activity-event-admin-row,.social-edit-url-btn,.js-add-event,.js-edit-event,.js-delete-event,.js-edit-issue,#nl-quick-new-issue-btn').forEach(function (el) { el.remove(); });
        clone.querySelector('body').classList.remove('admin-logged-in', 'live-edit-active');
        clone.querySelectorAll('[contenteditable]').forEach(function (el) { el.removeAttribute('contenteditable'); });
        downloadFile('wollongong-bahai-snapshot-' + (document.body.dataset.page || 'page') + '.html', '<!DOCTYPE html>\n' + clone.outerHTML, 'text/html;charset=utf-8');
        toast('HTML snapshot exported.', 'success');
      });
      body.querySelector('#bk-reset').addEventListener('click', function () {
        openConfirmModal('Reset ALL site edits back to the original Wollongong mock-up defaults?', function () {
          window.CMSStore.resetData();
          window.AppRenderer.renderAll(true);
          renderDrawerTab('backup');
          toast('Site reset to default mock-up.', 'info');
        });
      });
    }
  }

  function handleSectionAction(secId, action, value) {
    var d = window.CMSStore.getData();
    var order = d.homeSectionsOrder || [];
    var idx = order.indexOf(secId);
    var customIdx = (d.customSections || []).findIndex(function (c) { return c.id === secId; });
    var isCustom = customIdx >= 0;

    if (action === 'up' && idx > 0) {
      var tmp = order[idx - 1]; order[idx - 1] = order[idx]; order[idx] = tmp;
    } else if (action === 'down' && idx >= 0 && idx < order.length - 1) {
      var tmp2 = order[idx + 1]; order[idx + 1] = order[idx]; order[idx] = tmp2;
    } else if (action === 'toggle') {
      if (isCustom) d.customSections[customIdx].visible = d.customSections[customIdx].visible === false;
      else if (d.sectionsMeta[secId]) d.sectionsMeta[secId].visible = d.sectionsMeta[secId].visible === false;
    } else if (action === 'theme') {
      if (isCustom) d.customSections[customIdx].theme = value;
      else if (d.sectionsMeta[secId]) d.sectionsMeta[secId].theme = value;
    } else if (action === 'edit' && isCustom) {
      openSectionModal(secId);
      return;
    } else if (action === 'delete' && isCustom) {
      openConfirmModal('Delete this custom section?', function () {
        var dataNow = window.CMSStore.getData();
        dataNow.customSections = (dataNow.customSections || []).filter(function (c) { return c.id !== secId; });
        dataNow.homeSectionsOrder = (dataNow.homeSectionsOrder || []).filter(function (id) { return id !== secId; });
        window.CMSStore.saveData(dataNow);
        window.AppRenderer.renderAll(true);
        if (drawerOpen && activeTab === 'page') renderDrawerTab('page');
      });
      return;
    }
    window.CMSStore.saveData(d);
    window.AppRenderer.renderAll(true);
    if (drawerOpen && activeTab === 'page') renderDrawerTab('page');
  }

  function onAfterRender() {
    ensureAdminDom();
    var session = window.CMSStore.getSession();
    var topbar = document.getElementById('admin-topbar');

    if (topbar) {
      topbar.classList.toggle('hidden', !session);
      if (session) {
        document.getElementById('ab-user-label').textContent = 'Signed in: ' + session.displayName;
        syncLiveEditButton();
        document.body.classList.toggle('live-edit-active', liveEditEnabled);
      }
    }

    var footerBtn = document.getElementById('footer-admin-login-btn');
    if (footerBtn) {
      footerBtn.onclick = function () {
        if (window.CMSStore.getSession()) openDrawer(activeTab);
        else openLoginModal();
      };
    }
    var archBtn = document.getElementById('archive-admin-login-btn');
    if (archBtn) archBtn.onclick = openLoginModal;

    if (session) {
      applyEditableAttributes();

      // Explicit Edit Photo buttons (keeps inline placeholder captions editable)
      document.querySelectorAll('.js-edit-media').forEach(function (btn) {
        btn.onclick = function (e) {
          e.preventDefault();
          e.stopPropagation();
          openMediaModal(btn.getAttribute('data-edit-media'));
        };
      });

      // Clickable corner emblem editor
      document.querySelectorAll('[data-edit-emblem]').forEach(function (emb) {
        emb.onclick = function (e) {
          e.preventDefault();
          e.stopPropagation();
          openEmblemModal();
        };
      });

      // Direct inline social URL edit buttons
      document.querySelectorAll('.js-edit-social-url').forEach(function (btn) {
        btn.onclick = function (e) {
          e.preventDefault();
          e.stopPropagation();
          openSocialUrlModal(btn.getAttribute('data-social-key'));
        };
      });

      // Events actions on activity cards & Events sub-site
      document.querySelectorAll('.js-add-event').forEach(function (btn) {
        btn.onclick = function (e) {
          e.preventDefault();
          e.stopPropagation();
          openEventModal(null, btn.getAttribute('data-activity-id'));
        };
      });
      document.querySelectorAll('.js-edit-event').forEach(function (btn) {
        btn.onclick = function (e) {
          e.preventDefault();
          e.stopPropagation();
          openEventModal(btn.getAttribute('data-event-id'));
        };
      });
      document.querySelectorAll('.js-delete-event').forEach(function (btn) {
        btn.onclick = function (e) {
          e.preventDefault();
          e.stopPropagation();
          var evId = btn.getAttribute('data-event-id');
          openConfirmModal('Remove this event from the schedule?', function () {
            var d = window.CMSStore.getData();
            d.events.items = (d.events.items || []).filter(function (x) { return x.id !== evId; });
            window.CMSStore.saveData(d);
            window.AppRenderer.renderAll(true);
            if (drawerOpen && activeTab === 'events') renderDrawerTab('events');
            toast('Event removed.', 'info');
          });
        };
      });

      document.querySelectorAll('.section-admin-bar').forEach(function (bar) {
        var secId = bar.getAttribute('data-sec-id');
        bar.querySelectorAll('button[data-sec-act]').forEach(function (b) {
          b.addEventListener('click', function (e) {
            e.stopPropagation();
            handleSectionAction(secId, b.getAttribute('data-sec-act'));
          });
        });
        var sel = bar.querySelector('select[data-sec-act="theme"]');
        if (sel) {
          sel.addEventListener('change', function () {
            handleSectionAction(secId, 'theme', sel.value);
          });
        }
      });

      var addSecCanvas = document.getElementById('canvas-add-section-btn');
      if (addSecCanvas) addSecCanvas.addEventListener('click', function () { openSectionModal(null); });

      var quickNewIssue = document.getElementById('nl-quick-new-issue-btn');
      if (quickNewIssue) quickNewIssue.addEventListener('click', function () { openIssueModal(null); });

      document.querySelectorAll('.js-edit-issue').forEach(function (btn) {
        btn.addEventListener('click', function () { openIssueModal(btn.getAttribute('data-issue-id')); });
      });
    }
  }

  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      if (window.CMSStore.getSession()) openDrawer(activeTab);
      else openLoginModal();
    }
  });

  window.addEventListener('DOMContentLoaded', function () {
    ensureAdminDom();
    if (window.CMSStore.getSession()) {
      liveEditEnabled = true;
      document.body.classList.add('live-edit-active');
    }
    if (window.location.hash === '#admin') {
      if (window.CMSStore.getSession()) openDrawer('page');
      else openLoginModal();
    }
  });

  window.addEventListener('hashchange', function () {
    if (window.location.hash === '#admin') {
      if (window.CMSStore.getSession()) openDrawer('page');
      else openLoginModal();
    }
  });

  window.AdminStudio = {
    openLoginModal: openLoginModal,
    openDrawer: openDrawer,
    closeDrawer: closeDrawer,
    openMediaModal: openMediaModal,
    openEmblemModal: openEmblemModal,
    openSocialUrlModal: openSocialUrlModal,
    openSectionModal: openSectionModal,
    openIssueModal: openIssueModal,
    openEventModal: openEventModal,
    onAfterRender: onAfterRender
  };
})(window, document);
