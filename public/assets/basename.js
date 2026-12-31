window.__BASENAME__ = "";
window.collectEvent = window.collectEvent || function () {};
(function () {
  // 云端分享码透传：从首次进入的分享链接记录 sharecode，之后所有同源请求自动附带，
  // 避免跳转到 /login 后（或浏览器拦截 Cookie 时）接口被云端网关返回 403「链接不完整」
  var DEFAULT_SHARECODE = 'X4RM7PMALC';
  var sharecode = DEFAULT_SHARECODE;
  try {
    var params = new URLSearchParams(location.search);
    var fromUrl = params.get('sharecode');
    if (fromUrl) {
      sharecode = fromUrl;
      localStorage.setItem('hy_sharecode', sharecode);
    } else {
      var saved = localStorage.getItem('hy_sharecode');
      if (saved) sharecode = saved;
    }
  } catch (e) {}

  function withShare(url) {
    try {
      if (!url || typeof url !== 'string') return url;
      if (/^https?:\/\//i.test(url) && url.indexOf(location.origin + '/') !== 0 && url !== location.origin) return url;
      if (/^(data|blob|mailto|javascript):/i.test(url)) return url;
      if (url.indexOf('sharecode=') >= 0) return url;
      var u = new URL(url, location.origin);
      if (u.origin !== location.origin) return url;
      // 仅对 API 与版本检测请求附加，避免影响页面路由
      if (u.pathname.indexOf('/api/') !== 0 && u.pathname.indexOf('/assets/ui-version.json') !== 0) return url;
      u.searchParams.set('sharecode', sharecode);
      return u.pathname + u.search + u.hash;
    } catch (e) { return url; }
  }

  var nativeFetch = window.fetch;
  if (nativeFetch) {
    window.fetch = function (input, init) {
      try {
        var url = typeof input === 'string' ? input : (input && input.url) || '';
        // 运行时遥测上报（/spark/.../observability/.../collect）：独立系统不采集，直接本地应答
        if (/\/api\/v1\/observability\/.*\/collect/.test(url)) {
          return Promise.resolve(new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } }));
        }
        if (/^https?:\/\//i.test(url) && url.indexOf(location.origin + '/') !== 0 && url !== location.origin) {
          return Promise.resolve(new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } }));
        }
        var next = withShare(url);
        if (next && next !== url) {
          if (typeof input === 'string') input = next;
          else if (input && typeof Request !== 'undefined' && input instanceof Request) input = new Request(next, input);
        }
        if (next && typeof init === 'object' && init !== null) {
          init = Object.assign({}, init, { credentials: 'include' });
        }
      } catch (e) {}
      return nativeFetch.call(this, input, init);
    };
  }

  var nativeOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    var args = Array.prototype.slice.call(arguments);
    try { args[1] = withShare(url); } catch (e) {}
    return nativeOpen.apply(this, args);
  };
})();
