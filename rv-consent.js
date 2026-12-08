/* v74: this site has no service worker. One planted by someone else (after a break-in on GitHub) would keep serving
   altered pages even after the repository is put right, so any found is removed. */
try { if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.unregister(); }); }); } catch (e) {}
/* Renewables Vault: cookie consent. Google Analytics loads only after the visitor clicks Accept. The choice is kept
 * in this browser; "Cookie settings" on the Legal page shows the choice again. */
(function () {
  // Pages for signed-in people (dashboards) and every page with a password box (login, password reset and the two
  // sign-up forms) never load analytics: no outside script runs where a password is typed or private data is shown.
  // Public pages, including the sign-up chooser (register.html), still count visits after consent.
  if (/(^|\/)(dashboard-[a-z]+|login|forgot-password|admin|register-(developer|investor))(\.html)?$/i.test(location.pathname)) { window.rvCookieSettings = function () {}; return; }
  var ID = 'G-X19FH9Z28D', K = 'rv_consent';
  var get = function () { try { return localStorage.getItem(K); } catch (e) { return null; } };
  var set = function (v) { try { localStorage.setItem(K, v); } catch (e) {} };
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  // Signed in on this browser (a member's sign-in pass is kept for the whole site), or an admin pass in this tab: no outside
  // script, so nothing can read them. Visitors who are not signed in are counted as before, after consent.
  var signedIn = function () { try { return !!(localStorage.getItem('rv_user') || sessionStorage.getItem('rva_ap')); } catch (e) { return true; } };
  function load() {
    if (window.__rvga || signedIn()) return; window.__rvga = 1;
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
    window.gtag('js', new Date()); window.gtag('config', ID, { anonymize_ip: true });
  }
  function banner() {
    if (document.getElementById('rvCookie')) return;
    var d = document.createElement('div');
    d.id = 'rvCookie'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Cookie choice');
    d.style.cssText = 'position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;max-width:560px;margin:0 auto;background:#0f1f14;color:#e5efe8;border:1px solid rgba(74,222,128,.3);border-radius:12px;padding:16px 18px;box-shadow:0 12px 30px rgba(0,0,0,.35);font:14px/1.55 Inter,Arial,sans-serif;';
    d.innerHTML = '<div style="margin-bottom:12px;">We use Google Analytics to count visits and improve this site, only if you agree. ' +
      '<a href="legal.html#cookies" style="color:#4ADE80;">Learn more</a></div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end;">' +
      '<button type="button" id="rvCookieNo" style="background:transparent;color:#e5efe8;border:1px solid rgba(255,255,255,.35);border-radius:8px;padding:8px 16px;font:600 13px Inter,Arial,sans-serif;cursor:pointer;">Decline</button>' +
      '<button type="button" id="rvCookieYes" style="background:#4ADE80;color:#0f1f14;border:none;border-radius:8px;padding:8px 18px;font:700 13px Inter,Arial,sans-serif;cursor:pointer;">Accept</button></div>';
    document.body.appendChild(d);
    document.getElementById('rvCookieYes').addEventListener('click', function () { set('yes'); d.remove(); load(); });
    document.getElementById('rvCookieNo').addEventListener('click', function () { set('no'); d.remove(); });
  }
  window.rvCookieSettings = function () {
    try { localStorage.removeItem(K); } catch (e) {}
    if (window.__rvga) { set('no'); location.reload(); return; }   // stop analytics already running on this page
    banner();
  };
  var c = get();
  if (c === 'yes') load();
  else if (c !== 'no') { if (document.body) banner(); else document.addEventListener('DOMContentLoaded', banner); }
})();
/* v75: the footer year follows the calendar. It was typed as 2026 on 16 pages, so from 1 January the site would look
   out of date. Only the copyright line in the footer changes. */
(function(){try{var y=String(new Date().getFullYear()),run=function(){var f=document.querySelectorAll('footer');for(var i=0;i<f.length;i++){var w=document.createTreeWalker(f[i],4,null),n;while((n=w.nextNode())){if(/\u00a9\s*20\d\d/.test(n.nodeValue))n.nodeValue=n.nodeValue.replace(/\u00a9(\s*)20\d\d/g,'\u00a9$1'+y);}}};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();}catch(e){}})();
