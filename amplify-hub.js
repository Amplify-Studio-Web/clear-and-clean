/*! amplify-hub.js: sends a copy of a Netlify form submit to the AMPLIFY hub (client-lead).
 *  Fire and forget. Never blocks, delays or changes the Netlify submission or the thank-you UI. */
(function () {
  var ENDPOINT = 'https://crykmqlxzyonrjzubmgh.supabase.co/functions/v1/client-lead';
  var script = document.currentScript;
  if (!script) {
    var tags = document.getElementsByTagName('script');
    for (var i = tags.length - 1; i >= 0; i--) {
      if ((tags[i].getAttribute('src') || '').indexOf('amplify-hub.js') !== -1) {
        script = tags[i];
        break;
      }
    }
  }
  var SITE_KEY = (script && script.getAttribute('data-site')) || '';
  var STORE = 'amp_lead_utm';
  var utm = {};
  try { utm = JSON.parse(sessionStorage.getItem(STORE) || '{}'); } catch (e) {}
  var q = new URLSearchParams(location.search);
  ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (k) { if (q.get(k)) utm[k] = q.get(k).slice(0, 120); });
  try { sessionStorage.setItem(STORE, JSON.stringify(utm)); } catch (e) {}

  function uid() {
    try { return crypto.randomUUID(); } catch (e) {}
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  }
  function s(v, max) { return v == null ? '' : String(v).trim().slice(0, max || 2000); }

  window.amplifyHub = {
    send: function (lead, opts) {
      try {
        if (!SITE_KEY) return;
        if (opts && opts.honeypot) return;            // bot filled the honeypot: send nothing
        var key = opts && opts.form ? opts.form : null;
        // One id per submit. Retries reuse it so the hub stores a single row.
        var sub = key && key.__ampSub ? key.__ampSub : uid();
        if (key) key.__ampSub = sub;
        var body = {
          site_key: SITE_KEY,
          first_name: s(lead.first_name, 80),
          last_name: s(lead.last_name, 80),
          name: s(lead.name, 160),
          email: s(lead.email, 200),
          phone: s(lead.phone, 40),
          service_requested: s(lead.service_requested, 200),
          address_city: s(lead.address_city, 200),
          message: s(lead.message, 4000),
          landing_page: (location.pathname || '/').slice(0, 300),
          utm_source: utm.utm_source || '',
          utm_medium: utm.utm_medium || '',
          utm_campaign: utm.utm_campaign || '',
          submission_id: sub
        };
        fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          keepalive: true
        }).catch(function () {});
      } catch (e) { /* never affect the visitor or the Netlify post */ }
    },
    // Clear the stored id after the Netlify post succeeds so the next quote is a new lead.
    reset: function (form) {
      try { if (form) delete form.__ampSub; } catch (e) {}
    }
  };
})();
