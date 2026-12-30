const day = 86400000;
const date = (year, month, dayOfMonth) => Date.UTC(year, month - 1, dayOfMonth);

function easterSunday(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return date(year, Math.floor(n / 31), n % 31 + 1);
}

export function holidayGreeting(now = new Date()) {
  const parts = new Intl.DateTimeFormat('de-DE', {
    timeZone: 'Europe/Berlin', year: 'numeric', month: 'numeric', day: 'numeric'
  }).formatToParts(now);
  const number = type => Number(parts.find(part => part.type === type).value);
  const year = number('year');
  const today = date(year, number('month'), number('day'));
  const holidays = [year - 1, year, year + 1].flatMap(y => {
    const easter = easterSunday(y);
    return [
      [date(y, 1, 1), date(y, 1, 1), 'Ich wünsche Dir ein frohes neues Jahr und immer eine Handbreit Wasser unterm Kiel!'],
      [easter - 2 * day, easter + day, 'Ich wünsche Dir ein frohes Osterfest und sonnige Feiertage!'],
      [easter + 39 * day, easter + 39 * day, 'Ich wünsche Dir einen schönen Himmelfahrtstag!'],
      [easter + 49 * day, easter + 50 * day, 'Ich wünsche Dir frohe Pfingsten und ein erholsames Wochenende!'],
      [date(y, 12, 24), date(y, 12, 26), 'Ich wünsche Dir frohe Weihnachten und wunderschöne Feiertage!']
    ];
  });
  const active = holidays.filter(([start, end]) => today >= start - 14 * day && today <= end + 2 * day);
  const distance = ([start, end]) => Math.max(start - today, today - end, 0);
  active.sort((a, b) => distance(a) - distance(b));
  return active[0]?.[2] || '';
}

const escapeHtml = text => text.replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

export function giftResponse(request, name, icon) {
  const path = '/' + encodeURIComponent(name);
  const cookie = 'hafen-gift-' + encodeURIComponent(name.toLocaleLowerCase('de'));
  const headers = new Headers({'Cache-Control': 'private, no-store', 'Vary': 'Cookie'});
  if ((request.headers.get('Cookie') || '').split(';').some(value => value.trim() === cookie + '=1')) {
    headers.set('Location', path);
    return new Response(null, {status: 302, headers});
  }
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  headers.set('Set-Cookie', `${cookie}=1; Path=/; Max-Age=34560000; SameSite=Lax; HttpOnly${secure}`);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  const displayName = escapeHtml(name);
  const greeting = holidayGreeting();
  const background = icon === 'app-icon' ? 'harbor-title' : icon;
  return new Response(`<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#102e3a">
  <title>Ein Geschenk für ${displayName} – Hafen-Taxi</title>
  <link rel="icon" href="/assets/${icon}-48.png" type="image/png">
  <link rel="stylesheet" href="/gift.css?v=2">
</head>
<body style="--gift-background:url('/assets/${background}.png')">
  <main class="gift">
    <article class="card">
      <img class="portrait" src="/assets/${icon}-192.png" width="96" height="96" alt="">
      <h1>Hallo, ${displayName}!</h1>
      <p>Ich habe ein Spiel für Dich gebaut und wünsche Dir viel Spaß dabei.</p>
      ${greeting ? `<p>${escapeHtml(greeting)}</p>` : ''}
      <p class="signature">Viele Grüße,<br>Christian</p>
      <button class="install-info" id="install-info" type="button" aria-label="Hinweis zum Vollbild öffnen" hidden>ⓘ Vollbild auf Handy und Tablet</button>
      <a class="open-gift" href="${path}">Geschenk öffnen ⚓</a>
    </article>
  </main>
  <dialog id="install-help" aria-labelledby="install-title">
    <h2 id="install-title">Spiel im Vollbild öffnen</h2>
    <p>Öffne zuerst das Geschenk. Füge anschließend die Spielseite zum Home-Bildschirm hinzu und starte das Spiel über das neue Symbol.</p>
    <ol>
      <li><strong>iPhone und iPad</strong><br>Tippe in Safari auf <span class="share-icon" aria-label="Teilen-Symbol">□↑</span> <strong>Teilen</strong>. Wähle dann <strong>Zum Home-Bildschirm</strong> und „Hinzufügen“.</li>
      <li><strong>Android</strong><br>Öffne im Browser das Menü <span class="share-icon" aria-label="Drei-Punkte-Menü">⋮</span> und wähle <strong>Zum Startbildschirm hinzufügen</strong> oder „App installieren“.</li>
    </ol>
    <form method="dialog"><button class="install-close">Verstanden</button></form>
  </dialog>
  <script>
    (() => {
      const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      if (!mobile) return;
      const button = document.getElementById('install-info');
      const dialog = document.getElementById('install-help');
      button.hidden = false;
      button.addEventListener('click', () => dialog.showModal());
      let seen = false;
      try { seen = localStorage.getItem('harbor.gift.installHint') === '1'; } catch {}
      if (!seen) {
        dialog.showModal();
        try { localStorage.setItem('harbor.gift.installHint', '1'); } catch {}
      }
    })();
  </script>
</body>
</html>`, {headers});
}
