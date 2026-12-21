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
    // v79: room below the page for the box, so the last links and fields can always be scrolled above it
    var pb = document.body.style.paddingBottom; try { document.body.style.paddingBottom = (d.offsetHeight + 32) + 'px'; } catch (e) {}
    var gone = function () { d.remove(); try { document.body.style.paddingBottom = pb; } catch (e) {} };
    document.getElementById('rvCookieYes').addEventListener('click', function () { set('yes'); gone(); load(); });
    document.getElementById('rvCookieNo').addEventListener('click', function () { set('no'); gone(); });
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
/* v79: (1) The cookie choice box sits at the bottom of the screen, and a visitor using the keyboard could tab into a form
   field hidden behind it. While the box shows, a field that lands under it is scrolled up above it.
   (2) Arabic typed into a text box ran left to right, so a full stop or a number at the end showed on the wrong side.
   Text boxes now follow the direction of what is typed (dir="auto"). English is unchanged. */
(function(){try{
  document.addEventListener('focusin',function(e){var d=document.getElementById('rvCookie'),t=e.target;if(!d||!t||!t.getBoundingClientRect||d.contains(t))return;
    var r=t.getBoundingClientRect(),b=d.getBoundingClientRect();if(r.bottom>b.top-8&&r.top<b.bottom){var by=Math.max(0,Math.min(r.bottom-b.top+24,r.top-80));if(by)window.scrollBy(0,by);}});
  var fix=function(root){if(!root||!root.querySelectorAll)return;var l=root.querySelectorAll('textarea:not([dir]),input:not([dir])');for(var i=0;i<l.length;i++){var y=(l[i].getAttribute('type')||'text').toLowerCase();if(l[i].tagName==='TEXTAREA'||y==='text'||y==='search')l[i].setAttribute('dir','auto');}};
  var go=function(){fix(document);if(window.MutationObserver&&document.body)new MutationObserver(function(m){for(var i=0;i<m.length;i++)for(var j=0;j<m[i].addedNodes.length;j++){var n=m[i].addedNodes[j];if(n.nodeType===1)fix(/^(INPUT|TEXTAREA)$/.test(n.tagName)?n.parentNode:n);}}).observe(document.body,{childList:true,subtree:true});};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
}catch(e){}})();
