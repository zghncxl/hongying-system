(function () {
  if (window.__hySessionGuardInit) return;
  window.__hySessionGuardInit = true;
  try {
    var ls = window.localStorage;
    var TOKEN_KEY = 'red_eagle_token';
    var USER_KEY = 'red_eagle_user';
    var SESSION_COOKIE = 'hy_auth_session';
    var POST_LOGIN_KEY = 'hy_post_login_target';
    var base = (window.__BASENAME__ || '').replace(/\/$/, '');
    var pathname = location.pathname || '';
    var isAuthPage = pathname.indexOf(base + '/login') === 0 || pathname.indexOf(base + '/register') === 0;
    var hasSessionCookie = new RegExp('(?:^|; )' + SESSION_COOKIE + '=1(?:;|$)').test(document.cookie);
    if (!hasSessionCookie) {
      ls.removeItem(TOKEN_KEY);
      ls.removeItem(USER_KEY);
    }
    function loginTargetForRole(role) {
      return role === 'member' ? base + '/member/profile' : base + '/admin/dashboard';
    }
    function applyLoginTarget(user) {
      if (!user || !user.role) return false;
      var target = loginTargetForRole(user.role);
      try { sessionStorage.setItem(POST_LOGIN_KEY, target); } catch (e) {}
      if (location.pathname !== target) {
        location.replace(target);
        setTimeout(function () { if (location.pathname !== target) location.replace(target); }, 200);
      }
      return true;
    }
    var loginRedirectTimer = null;
    function scheduleLoginRedirect() {
      if (loginRedirectTimer) return;
      var attempts = 0;
      loginRedirectTimer = setInterval(function () {
        attempts++;
        var token = ls.getItem(TOKEN_KEY);
        var user = null;
        try { user = JSON.parse(ls.getItem(USER_KEY) || 'null'); } catch (e) {}
        if (token && user && user.role) {
          clearInterval(loginRedirectTimer);
          loginRedirectTimer = null;
          applyLoginTarget(user);
        } else if (attempts > 60) {
          clearInterval(loginRedirectTimer);
          loginRedirectTimer = null;
        }
      }, 50);
    }
    var nativeSetItem = Storage.prototype.setItem;
    var nativeRemoveItem = Storage.prototype.removeItem;
    Storage.prototype.setItem = function (key, value) {
      nativeSetItem.call(this, key, value);
      if (this === ls && key === TOKEN_KEY && value) {
        document.cookie = SESSION_COOKIE + '=1; path=/; SameSite=Lax';
        if (isAuthPage) {
          try {
            var existingUser = JSON.parse(ls.getItem(USER_KEY) || 'null');
            if (!applyLoginTarget(existingUser)) scheduleLoginRedirect();
          } catch (e) { scheduleLoginRedirect(); }
        }
      } else if (this === ls && key === USER_KEY && isAuthPage) {
        try {
          if (ls.getItem(TOKEN_KEY)) applyLoginTarget(JSON.parse(value));
          else scheduleLoginRedirect();
        } catch (e) { scheduleLoginRedirect(); }
      }
    };
    Storage.prototype.removeItem = function (key) {
      nativeRemoveItem.call(this, key);
      if (this === ls && key === TOKEN_KEY) {
        document.cookie = SESSION_COOKIE + '=; Max-Age=0; path=/';
      }
    };
    var pendingTarget = null;
    try { pendingTarget = sessionStorage.getItem(POST_LOGIN_KEY); } catch (e) {}
    if (pendingTarget) {
      try { sessionStorage.removeItem(POST_LOGIN_KEY); } catch (e) {}
      if (pathname !== pendingTarget) {
        location.replace(pendingTarget);
        return;
      }
    }
    function isNoProfileUser() {
      try {
        var user = JSON.parse(ls.getItem(USER_KEY) || 'null');
        return !!(user && !user.personnelId);
      } catch (e) { return false; }
    }
    function jsonResponse(obj) {
      return new Response(JSON.stringify(obj), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    function syntheticProfile() {
      var user = null;
      try { user = JSON.parse(ls.getItem(USER_KEY) || 'null'); } catch (e) {}
      return {
        id: (user && (user.personnelId || user.id)) || 'admin-profile',
        name: (user && (user.realName || user.username)) || '管理员',
        policeNumber: null,
        gender: '男',
        region: '',
        unit: '',
        position: '管理员',
        specialty: null,
        onDutyStatus: '在岗',
        lastLocationScope: 'inside',
        lastReportDate: null,
        updatedAt: new Date().toISOString(),
        avatarUrl: ''
      };
    }
    function emptyCalendar(url) {
      var startDate = '';
      var endDate = '';
      try {
        var query = (url.split('?')[1] || '');
        var params = new URLSearchParams(query);
        startDate = params.get('startDate') || '';
        endDate = params.get('endDate') || '';
      } catch (e) {}
      return { today: new Date().toISOString().slice(0, 10), startDate: startDate, endDate: endDate, days: [], summary: [], totalDays: 0, unknownDays: 0 };
    }
    var nativeFetch = window.fetch;
    if (nativeFetch) {
      window.fetch = function (input, init) {
        var url = typeof input === 'string' ? input : ((input && input.url) || '');
        if (isNoProfileUser()) {
          if (url.indexOf('/api/personnel/me/profile') >= 0) {
            document.documentElement.classList.add('hy-synthetic-profile');
            return Promise.resolve(jsonResponse(syntheticProfile()));
          }
          if (url.indexOf('/api/dispatch/me/duty-calendar') >= 0) {
            document.documentElement.classList.add('hy-synthetic-profile');
            return Promise.resolve(jsonResponse(emptyCalendar(url)));
          }
          if (url.indexOf('/api/dispatch/me/status-history') >= 0) {
            return Promise.resolve(jsonResponse({ items: [], total: 0 }));
          }
          if (url.indexOf('/api/duty-reports/today') >= 0) {
            return Promise.resolve(jsonResponse({ reported: false, report: null, items: [] }));
          }
        }
        return nativeFetch.apply(this, arguments);
      };
    }
    (function () {
      if (!window.history) return;
      var nativePush = history.pushState;
      var nativeReplace = history.replaceState;
      function rewritePostLoginUrl(url) {
        if (!url || !(isAuthPage || pathname.indexOf(base + '/login') === 0 || pathname.indexOf(base + '/register') === 0)) return url;
        var current = location.pathname || '';
        if (current.indexOf(base + '/login') !== 0 && current.indexOf(base + '/register') !== 0) return url;
        try {
          var targetUrl = new URL(typeof url === 'string' ? url : (url.href || String(url)), location.href);
          if (targetUrl.pathname.indexOf(base + '/') !== 0) return url;
          var user = JSON.parse(ls.getItem(USER_KEY) || 'null');
          if (!user || !user.role) return url;
          var finalPath = user.role === 'member' ? base + '/member/profile' : base + '/admin/dashboard';
          if (targetUrl.pathname !== finalPath) return finalPath + targetUrl.search + targetUrl.hash;
        } catch (e) {}
        return url;
      }
      history.pushState = function (state, title, url) {
        return nativePush.call(this, state, title, rewritePostLoginUrl(url));
      };
      history.replaceState = function (state, title, url) {
        return nativeReplace.call(this, state, title, rewritePostLoginUrl(url));
      };
    })();
    (function () {
      if (!window.XMLHttpRequest) return;
      var nativeOpen = XMLHttpRequest.prototype.open;
      var nativeSend = XMLHttpRequest.prototype.send;
      function fakeXhr(xhr, data) {
        document.documentElement.classList.add('hy-synthetic-profile');
        var text = JSON.stringify(data);
        setTimeout(function () {
          try {
            Object.defineProperty(xhr, 'readyState', { value: 4, configurable: true });
            Object.defineProperty(xhr, 'status', { value: 200, configurable: true });
            Object.defineProperty(xhr, 'statusText', { value: 'OK', configurable: true });
            Object.defineProperty(xhr, 'responseText', { value: text, configurable: true });
            Object.defineProperty(xhr, 'response', { value: xhr.responseType === 'json' ? data : text, configurable: true });
            Object.defineProperty(xhr, 'responseURL', { value: String(xhr.__hyUrl || ''), configurable: true });
            xhr.getResponseHeader = function (name) { return String(name).toLowerCase() === 'content-type' ? 'application/json' : null; };
            xhr.getAllResponseHeaders = function () { return 'content-type: application/json\r\n'; };
            if (typeof xhr.onreadystatechange === 'function') xhr.onreadystatechange();
            if (typeof xhr.onload === 'function') xhr.onload();
            if (typeof xhr.onloadend === 'function') xhr.onloadend();
            try { xhr.dispatchEvent(new Event('readystatechange')); xhr.dispatchEvent(new Event('load')); xhr.dispatchEvent(new Event('loadend')); } catch (e) {}
          } catch (e) {}
        }, 0);
      }
      XMLHttpRequest.prototype.open = function (method, url) {
        this.__hyUrl = url;
        return nativeOpen.apply(this, arguments);
      };
      XMLHttpRequest.prototype.send = function () {
        var url = String(this.__hyUrl || '');
        if (isNoProfileUser()) {
          if (url.indexOf('/api/personnel/me/profile') >= 0) { fakeXhr(this, syntheticProfile()); return; }
          if (url.indexOf('/api/dispatch/me/duty-calendar') >= 0) { fakeXhr(this, emptyCalendar(url)); return; }
          if (url.indexOf('/api/dispatch/me/status-history') >= 0) { fakeXhr(this, { items: [], total: 0 }); return; }
          if (url.indexOf('/api/duty-reports/today') >= 0) { fakeXhr(this, { reported: false, report: null, items: [] }); return; }
        }
        return nativeSend.apply(this, arguments);
      };
    })();
    if (!hasSessionCookie && !isAuthPage && pathname.indexOf(base) === 0) {
      location.replace(base + '/login');
    }
  } catch (e) {}
})();
(function () {
  if (window.__hyRadarHoverInit) return;
  window.__hyRadarHoverInit = true;
  const labels = ['射击能力', '速耐能力', '核心力量', '专业能力', '综合能力'];
  const keys = ['shooting', 'endurance', 'core', 'professional', 'comprehensive'];
  const angles = [90, 162, 234, 306, 18];
  const style = document.createElement('style');
  style.textContent = `
    .hy-radar-overlay { position:absolute; inset:0; pointer-events:none; z-index:8; overflow:visible; }
    .hy-radar-ring { position:absolute; width:18px; height:18px; margin-left:-9px; margin-top:-9px; border:1.5px solid #ffd5a4; border-radius:50%; box-sizing:border-box; opacity:0; transition:opacity .15s ease; box-shadow:0 0 10px rgba(244,169,95,.65); }
    .hy-radar-ring.show { opacity:1; animation:hyPulse 1.1s ease-out infinite; }
    @keyframes hyPulse { 0% { transform:scale(1); opacity:1; } 70% { transform:scale(1.65); opacity:.25; } 100% { transform:scale(1.9); opacity:0; } }
    .hy-radar-tip { position:absolute; z-index:11; padding:6px 9px; border:1px solid #2c3648; border-radius:6px; background:rgba(15,22,34,.96); color:#d4dceb; font-size:12px; line-height:1.2; white-space:nowrap; opacity:0; pointer-events:none; transition:opacity .12s ease; transform:translateY(-2px); box-shadow:0 6px 18px rgba(0,0,0,.25); }
    .hy-radar-tip.show { opacity:1; }
    .hy-radar-tip b { color:#f4aa61; font-size:14px; margin-left:6px; }
    .hy-radar-tip .hy-tip-title { color:#f4aa61; font-size:11px; margin-bottom:4px; font-weight:600; }
    .hy-radar-tip .hy-tip-row { display:flex; align-items:center; gap:4px; line-height:1.5; color:#e6edf7; font-size:12px; }
    .hy-radar-tip .hy-tip-row b { color:#fff; font-size:12px; margin-left:auto; padding-left:10px; }
    .hy-radar-tip .hy-tip-dot { display:inline-block; width:6px; height:6px; border-radius:50%; margin-right:2px; flex:none; }
    .hy-radar-tip .hy-tip-dot.orange { background:#f4a95f; }
    .hy-radar-tip .hy-tip-dot.purple { background:#c8b2ff; }
    .hy-radar-legend { position:absolute; right:12px; bottom:10px; display:flex; align-items:center; gap:10px; color:#e6edf7; font-size:12px; line-height:1.2; pointer-events:none; z-index:10; white-space:nowrap; }
    .hy-radar-legend .dot { display:inline-block; width:8px; height:8px; border-radius:50%; margin-right:4px; vertical-align:middle; }
    .hy-radar-legend .orange { background:#f4a95f; box-shadow:0 0 6px rgba(244,169,95,.55); }
    .hy-radar-legend .purple { background:#c8b2ff; box-shadow:0 0 6px rgba(200,178,255,.7); }
    .hy-radar-legend .self { display:none; align-items:center; color:#d7c8ff; }
    .hy-radar-legend.show-self .self { display:inline-flex; }
    .hy-radar-compare { position:absolute; left:12px; bottom:8px; display:flex; align-items:center; gap:6px; color:#8f9bad; font-size:12px; line-height:1.2; pointer-events:auto; cursor:pointer; user-select:none; z-index:10; }
    .hy-radar-compare input { appearance:none; -webkit-appearance:none; width:14px; height:14px; margin:0; border:1.5px solid #7d899b; border-radius:3px; background:transparent; position:relative; box-sizing:border-box; cursor:pointer; transition:border-color .15s ease, background .15s ease; }
    .hy-radar-compare input:checked { border-color:#f0a04b; background:#f0a04b; }
    .hy-radar-compare input:checked::after { content:''; position:absolute; left:3px; top:1px; width:5px; height:8px; border:solid #121926; border-width:0 2px 2px 0; transform:rotate(45deg); }
    .hy-radar-compare-note { color:#8f9bad; font-size:11px; margin-left:2px; }
    .hy-radar-compare.hy-hidden, .hy-radar-compare-note.hy-hidden, .hy-radar-legend.hy-hidden { display:none !important; }
    .hy-self-svg { position:absolute; inset:0; width:100%; height:100%; overflow:visible; pointer-events:none; z-index:1; }
    html.hy-synthetic-profile .hy-duty-current { display:none !important; }
  `;
  document.head.appendChild(style);

  const attached = new WeakSet();
  let mePromise = null;
  function getMe() {
    if (!mePromise) {
      const token = localStorage.getItem('red_eagle_token');
      mePromise = token ? fetch('/api/auth/me', { headers: { 'X-App-Auth-Token': 'Bearer ' + token } }).then(res => res.ok ? res.json() : null).catch(() => null) : Promise.resolve(null);
    }
    return mePromise;
  }
  let myProfilePromise = null;
  function getMyProfile() {
    if (!myProfilePromise) {
      myProfilePromise = getMe().then(me => {
        if (!me || !me.personnelId) return null;
        const token = localStorage.getItem('red_eagle_token');
        if (!token) return { id: me.personnelId, name: '' };
        return fetch('/api/personnel/me/profile', { headers: { 'X-App-Auth-Token': 'Bearer ' + token } })
          .then(res => res.ok ? res.json() : null)
          .catch(() => null)
          .then(p => ({ id: me.personnelId, name: p && p.name ? String(p.name).trim() : '' }));
      });
    }
    return myProfilePromise;
  }
  let compareCheckSeq = 0;
  function updateCompareVisibility(compare, note) {
    if (!compare || !note) return;
    const overlayEl = compare.parentElement;
    const legendEl = overlayEl ? overlayEl.querySelector('.hy-radar-legend') : null;
    if (location.pathname.indexOf('/member/profile') >= 0) {
      compare.classList.add('hy-hidden');
      note.classList.add('hy-hidden');
      if (legendEl) legendEl.classList.add('hy-hidden');
      return;
    }
    if (legendEl) legendEl.classList.remove('hy-hidden');
    const seq = ++compareCheckSeq;
    const path = location.pathname;
    const match = path.match(/\/personnel\/([^/?#]+)/);
    const viewedId = match ? decodeURIComponent(match[1]) : '';
    const viewedName = (personName() || '').trim();
    getMyProfile().then(me => {
      if (seq !== compareCheckSeq) return;
      const own = !!(me && (viewedId ? viewedId === me.id : (me.name && viewedName && me.name === viewedName)));
      compare.classList.toggle('hy-hidden', own);
      note.classList.toggle('hy-hidden', own);
      if (own) {
        const input = compare.querySelector('input');
        if (input && input.checked) {
          input.checked = false;
          input.dispatchEvent(new Event('change'));
        }
      }
    });
  }
  function placeControls(container) {
    const overlay = container.querySelector('.hy-radar-overlay');
    if (!overlay) return;
    const legend = overlay.querySelector('.hy-radar-legend');
    const compare = overlay.querySelector('.hy-radar-compare');
    if (!legend || !compare) return;
    const bars = container.querySelector('.grid-cols-5');
    if (!bars || !bars.querySelector('.tnum')) return;
    const cr = container.getBoundingClientRect();
    const br = bars.getBoundingClientRect();
    if (!cr.height || !br.height || br.top < cr.top + cr.height * 0.35) return;
    const bottom = Math.max(8, Math.round(cr.bottom - br.top + 46));
    legend.style.bottom = bottom + 'px';
    compare.style.bottom = bottom + 'px';
  }
  function findChart() {
    for (const el of document.querySelectorAll('body *')) {
      if (/^(SCRIPT|STYLE)$/.test(el.tagName) || el.textContent.trim() !== '五维战力雷达图') continue;
      let p = el;
      while (p && p !== document.body) {
        const canvas = p.querySelector('canvas');
        if (canvas && p.getBoundingClientRect().height >= 150) return { container: p, canvas };
        p = p.parentElement;
      }
    }
    for (const card of document.querySelectorAll('.rounded-xl, section')) {
      if (!card.textContent.includes('我的五维战力')) continue;
      const canvas = card.querySelector('canvas');
      if (!canvas) continue;
      const host = canvas.closest('.echarts-for-react') || canvas.parentElement;
      if (host && host.getBoundingClientRect().height >= 150) return { container: host, canvas };
    }
    for (const pane of document.querySelectorAll('.hy-profile-radar-pane')) {
      const canvas = pane.querySelector('canvas');
      if (!canvas) continue;
      const host = canvas.closest('.echarts-for-react') || canvas.parentElement;
      if (host && host.getBoundingClientRect().height >= 150) return { container: host, canvas };
    }
    return null;
  }
  function values(container) {
    if (container.closest && container.closest('.hy-profile-radar-pane')) {
      const hiddenCard = document.querySelector('.hy-profile-five-hidden');
      if (hiddenCard) {
        const text = (hiddenCard.textContent || '').replace(/\s+/g, ' ');
        return labels.map(label => {
          const m = text.match(new RegExp('([0-9]+(?:\\.[0-9]+)?)\\s*' + label));
          return m ? Math.max(0, Math.min(100, parseFloat(m[1]))) : 0;
        });
      }
    }
    let card = container;
    while (card && card !== document.body && !card.innerText.includes('五维得分（满分100）') && !card.innerText.includes('我的五维战力')) card = card.parentElement;
    if (!card) return null;
    if (card.innerText.includes('我的五维战力')) {
      const text = card.innerText.replace(/\s+/g, ' ');
      return labels.map(label => {
        const m = text.match(new RegExp('([0-9]+(?:\\.[0-9]+)?)\\s*' + label));
        return m ? Math.max(0, Math.min(100, parseFloat(m[1]))) : 0;
      });
    }
    const lines = [];
    const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (!n.nodeValue || !n.nodeValue.trim()) continue;
      if (n.parentElement && n.parentElement.closest('.hy-radar-overlay')) continue;
      lines.push(n.nodeValue.trim());
    }
    return labels.map(label => {
      const idx = lines.findIndex(l => l.includes(label));
      if (idx < 0) return 0;
      let m = lines[idx].match(/([0-9]+(?:\.[0-9]+)?)\s*$/);
      for (let k = 1; !m && k <= 3 && idx + k < lines.length; k++) {
        const next = lines[idx + k];
        if (labels.some(l => next.includes(l))) break;
        m = next.match(/^([0-9]+(?:\.[0-9]+)?)$/);
      }
      return m ? Math.max(0, Math.min(100, parseFloat(m[1]))) : 0;
    });
  }
  function personName() {
    const title = document.querySelector('h2.type-name');
    if (title && title.textContent.trim()) return title.textContent.trim();
    const desc = [...document.querySelectorAll('body *')].find(el => !/^(SCRIPT|STYLE)$/.test(el.tagName) && el.children.length === 0 && /的个人战力画像/.test(el.textContent));
    if (desc) return desc.textContent.replace(/\s*的个人战力画像.*/, '').trim();
    const h = document.querySelector('main h1, main h2');
    if (h) return h.textContent.replace(/人员详情/g, '').trim();
    return '当前队员';
  }
  function geometry(container, canvas) {
    const cr = canvas.getBoundingClientRect(), r = container.getBoundingClientRect();
    return {
      cx: cr.left - r.left + cr.width / 2,
      cy: cr.top - r.top + cr.height * 0.51,
      rad: 0.65 * Math.min(cr.width, cr.height) / 2,
      w: r.width,
      h: r.height
    };
  }
  const scoreColors = { '射击能力': '#3b9cff', '速耐能力': '#ef4d4d', '核心力量': '#31c27c', '专业能力': '#f0bf3a', '综合能力': '#b47cf2' };
  function paintScorePanel() {
    const title = [...document.querySelectorAll('body span, body div')].find(el => el.children.length === 0 && el.textContent.trim() === '五维得分（满分100）');
    const card = title && title.closest('div.rounded-lg');
    if (!card) return;
    for (const row of card.querySelectorAll('.space-y-3 > .min-w-0')) {
      const labelEl = row.querySelector('.truncate');
      if (!labelEl) continue;
      const color = scoreColors[labelEl.textContent.trim()];
      if (!color) continue;
      labelEl.style.color = color;
      const numEl = row.querySelector('.tnum');
      if (numEl) numEl.style.color = color;
      row.querySelectorAll('.bg-primary').forEach(el => { el.style.backgroundColor = color; });
    }
  }
  function attach() {
    paintScorePanel();
    const found = findChart();
    if (!found) return;
    const { container, canvas } = found;
    if (attached.has(container)) {
      const nameEl = container.querySelector('.hy-person-name');
      if (nameEl) nameEl.textContent = personName();
      updateCompareVisibility(container.querySelector('.hy-radar-compare'), container.querySelector('.hy-radar-compare-note'));
      placeControls(container);
      return;
    }
    if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
    const overlay = document.createElement('div'); overlay.className = 'hy-radar-overlay';
    const selfSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); selfSvg.setAttribute('class', 'hy-self-svg');
    const ring = document.createElement('div'); ring.className = 'hy-radar-ring';
    const tip = document.createElement('div'); tip.className = 'hy-radar-tip';
    const legend = document.createElement('div'); legend.className = 'hy-radar-legend';
    legend.innerHTML = '<span class="self"><span class="dot purple"></span>我</span><span><span class="dot orange"></span><span class="hy-person-name"></span></span>';
    const compare = document.createElement('label'); compare.className = 'hy-radar-compare';
    compare.innerHTML = '<input type="checkbox"><span>对比</span>';
    const note = document.createElement('span'); note.className = 'hy-radar-compare-note';
    overlay.appendChild(selfSvg); overlay.appendChild(ring); overlay.appendChild(tip); overlay.appendChild(legend); overlay.appendChild(compare); overlay.appendChild(note);
    container.appendChild(overlay);
    updateCompareVisibility(compare, note);
    placeControls(container);
    const nameEl = legend.querySelector('.hy-person-name');
    nameEl.textContent = personName();
    let selfValues = null;

    function drawSelf() {
      if (!selfValues) { selfSvg.innerHTML = ''; return; }
      const g = geometry(container, canvas);
      const pts = selfValues.map((v, i) => {
        const a = angles[i] * Math.PI / 180, d = g.rad * Math.max(0, Math.min(100, v)) / 100;
        return [g.cx + Math.cos(a) * d, g.cy - Math.sin(a) * d];
      });
      const joined = pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
      selfSvg.setAttribute('viewBox', '0 0 ' + g.w + ' ' + g.h);
      selfSvg.innerHTML = '<polygon points="' + joined + '" fill="rgba(185,162,255,.12)" stroke="rgba(206,185,255,.95)" stroke-width="2" stroke-linejoin="round" style="filter:drop-shadow(0 0 5px rgba(185,160,255,.45))"/>' +
        pts.map(p => '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.6" fill="#cbb5ff" stroke="#f2ebff" stroke-width="1"/>').join('');
    }
    async function loadSelf() {
      const token = localStorage.getItem('red_eagle_token');
      if (!token) throw new Error('请先登录');
      const headers = { 'X-App-Auth-Token': 'Bearer ' + token };
      const meRes = await fetch('/api/auth/me', { headers });
      if (!meRes.ok) throw new Error('读取当前账号失败');
      const me = await meRes.json();
      if (!me.personnelId) throw new Error('当前账号未关联队员档案');
      const r = await fetch('/api/combat/personnel/' + encodeURIComponent(me.personnelId), { headers });
      if (!r.ok) throw new Error('读取我的战力失败');
      const d = await r.json();
      return keys.map(k => {
        const x = d && d[k];
        return Math.max(0, Math.min(100, Number(x && x.score) || 0));
      });
    }
    compare.querySelector('input').addEventListener('change', async (e) => {
      const on = e.target.checked;
      note.textContent = '';
      if (!on) {
        selfValues = null; drawSelf(); legend.classList.remove('show-self'); return;
      }
      note.textContent = '加载中…';
      try {
        const v = await loadSelf();
        selfValues = v; drawSelf(); legend.classList.add('show-self'); note.textContent = '';
      } catch (err) {
        e.target.checked = false; note.textContent = err.message || '无法读取我的档案'; setTimeout(() => { if (note.textContent === (err.message || '无法读取我的档案')) note.textContent = ''; }, 3500);
      }
    });
    function hide() { ring.classList.remove('show'); tip.classList.remove('show'); }
    function escapeHtml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
    function move(e) {
      const vals = values(container); if (!vals) { hide(); return; }
      const g = geometry(container, canvas);
      const rect = container.getBoundingClientRect();
      const mx = e.clientX - rect.left, my = e.clientY - rect.top;
      const selfOn = !!(selfValues && legend.classList.contains('show-self'));
      const points = [];
      for (let i = 0; i < 5; i++) {
        const a = angles[i] * Math.PI / 180;
        const d = g.rad * vals[i] / 100;
        points.push({ i, kind: 'current', x: g.cx + Math.cos(a) * d, y: g.cy - Math.sin(a) * d });
        if (selfOn) {
          const ds = g.rad * selfValues[i] / 100;
          points.push({ i, kind: 'self', x: g.cx + Math.cos(a) * ds, y: g.cy - Math.sin(a) * ds });
        }
      }
      let best = null, bestD = 12;
      for (const p of points) {
        const dist = Math.hypot(mx - p.x, my - p.y);
        if (dist < bestD) { bestD = dist; best = p; }
      }
      if (!best) { hide(); return; }
      ring.style.left = best.x + 'px'; ring.style.top = best.y + 'px';
      if (best.kind === 'self') { ring.style.borderColor = '#d5c6ff'; ring.style.boxShadow = '0 0 11px rgba(191,166,255,.85)'; }
      else { ring.style.borderColor = '#ffd5a4'; ring.style.boxShadow = '0 0 10px rgba(244,169,95,.65)'; }
      ring.classList.add('show');
      const name = (legend.querySelector('.hy-person-name') || {}).textContent || '当前队员';
      if (selfOn) {
        tip.innerHTML = '<div class="hy-tip-title">' + labels[best.i] + '</div>' +
          '<div class="hy-tip-row"><span class="hy-tip-dot orange"></span>' + escapeHtml(name) + '<b>' + vals[best.i].toFixed(1) + '</b></div>' +
          '<div class="hy-tip-row"><span class="hy-tip-dot purple"></span>我<b>' + selfValues[best.i].toFixed(1) + '</b></div>';
        tip.style.left = Math.max(4, Math.min(g.w - 170, best.x - 40)) + 'px';
        tip.style.top = Math.max(4, best.y - 74) + 'px';
      } else {
        tip.innerHTML = '<div class="hy-tip-row"><span class="hy-tip-dot orange"></span>' + labels[best.i] + '<b>' + vals[best.i].toFixed(1) + '</b></div>';
        tip.style.left = Math.max(4, Math.min(g.w - 190, best.x - 40)) + 'px';
        tip.style.top = Math.max(4, best.y - 42) + 'px';
      }
      tip.classList.add('show');
    }
    container.addEventListener('mousemove', move);
    container.addEventListener('mouseleave', hide);
    window.addEventListener('resize', () => { if (selfValues) drawSelf(); });
    attached.add(container);
  }
  let queued = false;
  function schedule() { if (queued) return; queued = true; setTimeout(() => { queued = false; attach(); }, 120); }
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('resize', schedule);
  schedule();
})();