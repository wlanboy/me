// Zeichnet die Repositories aus repos.json als Sternkarte in das SVG #karte und als Liste in #repo-liste.
(async () => {
  const REPOS = await (await fetch('./repos.json')).json();
  const NS = 'http://www.w3.org/2000/svg';
  const B = 1400, H = 880, MX = B / 2, MY = H / 2;

  // Themen im Uhrzeigersinn, beginnend oben. Was hier fehlt, landet bei "Werkzeuge".
  const THEMEN = [
    ['Kubernetes & Istio', ['create-closed-namespace', 'istio-usecases', 'Java-within-kubernetes',
      'Nodejs-within-kubernetes-', 'kubectl_analytics', 'kubeevent', 'kubernetes-crds', 'kubernetes-volumes',
      'kubestats', 'localports', 'volumen-events', 'virtualbox-kubernets', 'haproxy-crds', 'randomfail',
      'randomfail-golang']],
    ['Container', ['Dockerfiles', 'dotnet-container', 'pi-container', 'redis-from-source', 'valkey-compose',
      'minioaccess', 'mirrorapi']],
    ['Monitoring', ['ansible-scrape-config', 'blackbox', 'hadoop-exporter', 'hadoop-lasttest',
      'haproxy-monitoring', 'lgtm', 'mysqlrouter_metriccollector', 'mysqlrouter_metriccollector_golang',
      'prometheus_helper']],
    ['Lokale KI', ['hermes-local', 'openclaw-local', 'vram-model-calculator']],
    ['Spring & Java', ['cloudconfig', 'CloudConfigPropertyGenerator', 'connectionpools', 'logbacktest',
      'MirrorService', 'ServiceConfig', 'ServiceRegistry', 'spring-ai-mcp', 'spring-arrango',
      'spring-metric-bomb', 'spring-persistent-worker', 'spring-worker', 'WebShell', 'eurekaclient',
      'hadoop-metrics-exporter']],
    ['Web & Hardware', ['md', 'me', 'testing', 'uhren', 'wlanboy.github.io', 'ArduinoSketches', 'DashButton',
      'gowebarduino']],
    ['Werkzeuge', ['bcrypt', 'burll', 'gokafkaclient', 'gosmtp', 'kanban', 'kanbantabs', 'mailserver_mock',
      'privatesync', 'tlsscan']],
    ['Automation & Systeme', ['ansible_uml', 'kafka-config', 'kafka-install', 'debian-cloud-init',
      'intel-arc-for-ubuntu', 'redhat-helpers', 'socketfinder', 'failoverdns', 'ldap-check',
      'python-sqlplus-checker']],
  ];

  const SPRACHEN = [
    ['python', 'Python', ['Python']],
    ['java', 'Java', ['Java']],
    ['go', 'Go', ['Go']],
    ['shell', 'Shell', ['Shell']],
    ['jinja', 'Ansible/Jinja', ['Jinja']],
    ['web', 'Web', ['JavaScript', 'HTML', 'CSS']],
    ['andere', 'Andere', []],
  ];
  const klasseVon = (sprache) => (SPRACHEN.find(([, , l]) => l.includes(sprache)) || SPRACHEN.at(-1))[0];

  // Frisch ist, wer in den letzten AKTIV_MONATE Monaten einen Push hatte (p = "JJJJ-MM").
  const AKTIV_MONATE = 3;
  const start = new Date();
  start.setDate(1);
  start.setMonth(start.getMonth() - AKTIV_MONATE + 1);
  const GRENZE = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`;
  const istFrisch = (r) => Boolean(r.p) && r.p >= GRENZE;
  const monat = (p) => `${p.slice(5, 7)}/${p.slice(0, 4)}`;
  const infoZeile = (r) => [
    r.l || 'ohne Sprache',
    `seit ${r.y}`,
    r.p ? `zuletzt aktiv ${monat(r.p)}` : '',
    r.st ? `${r.st} ★` : '',
  ].filter(Boolean).join(' · ');

  const el = (name, attrs = {}, eltern) => {
    const e = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (eltern) eltern.appendChild(e);
    return e;
  };
  const html = (name, attrs = {}, ...kinder) => {
    const e = document.createElement(name);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    e.append(...kinder);
    return e;
  };

  // Fester Zufall, damit das Bild bei jedem Laden gleich aussieht.
  let saat = 20261220;
  const zufall = () => {
    saat = (saat * 1664525 + 1013904223) >>> 0;
    return saat / 4294967296;
  };

  const svg = document.getElementById('karte');
  const tipp = document.getElementById('tipp');

  // Repos den Themen zuordnen
  const nachName = new Map(REPOS.map((r) => [r.n, r]));
  const vergeben = new Set();
  const gruppen = THEMEN.map(([titel, namen]) => {
    const repos = namen.map((n) => nachName.get(n)).filter(Boolean);
    repos.forEach((r) => vergeben.add(r.n));
    return { titel, repos };
  });
  gruppen.find((g) => g.titel === 'Werkzeuge').repos.push(...REPOS.filter((r) => !vergeben.has(r.n)));

  // Filter aus der Legende: Sprache und/oder "zuletzt aktiv"
  const filter = { sprache: null, frisch: false };
  const passt = (r) => (!filter.sprache || klasseVon(r.l) === filter.sprache) && (!filter.frisch || istFrisch(r));
  const kartenKnoten = []; // [repo, [SVG-Elemente]]

  // Tooltip. Auf Touch-Geräten zeigt der erste Tipp den Tooltip, der zweite öffnet das Repo.
  let zeiger = 'mouse';
  let offen = null;
  const verstecken = () => {
    tipp.hidden = true;
    offen = null;
  };
  document.addEventListener('pointerdown', (ev) => {
    zeiger = ev.pointerType;
    if (!ev.target.closest('#karte a')) verstecken();
  });
  document.addEventListener('keydown', () => { zeiger = 'keyboard'; });

  const zeigen = (repo, a, ev) => {
    tipp.replaceChildren(html('strong', {}, repo.n), repo.d, html('small', {}, infoZeile(repo)));
    if (zeiger === 'touch') tipp.append(html('small', { class: 'hinweis' }, 'Nochmal tippen öffnet GitHub'));
    tipp.hidden = false;
    const box = ev?.type === 'mousemove' ? { right: ev.clientX, bottom: ev.clientY } : a.getBoundingClientRect();
    const tx = Math.min(box.right + 14, window.innerWidth - tipp.offsetWidth - 8);
    const ty = Math.min(box.bottom + 14, window.innerHeight - tipp.offsetHeight - 8);
    tipp.style.left = `${Math.max(8, tx)}px`;
    tipp.style.top = `${Math.max(8, ty)}px`;
  };

  // Karte
  const staub = el('g', { class: 'staub' }, svg);
  for (let i = 0; i < 260; i++) {
    el('circle', { cx: (zufall() * B).toFixed(1), cy: (zufall() * H).toFixed(1), r: (0.4 + zufall() * 1.1).toFixed(2) }, staub);
  }

  const linien = el('g', {}, svg);
  const sterne = el('g', {}, svg);

  const GOLDEN = Math.PI * (3 - Math.sqrt(5));
  const radiusVon = (r) => 4.5 + Math.min(9, Math.log2(1 + r.s) * 0.75);

  gruppen.forEach((gruppe, gi) => {
    const winkel = -Math.PI / 2 + (gi / gruppen.length) * 2 * Math.PI;
    const gx = MX + Math.cos(winkel) * 470;
    const gy = MY + Math.sin(winkel) * 265;
    const abstand = 25;
    const aussen = abstand * Math.sqrt(gruppe.repos.length) + 18;

    el('line', { class: 'arm', x1: MX, y1: MY, x2: gx, y2: gy }, linien);
    el('circle', { class: 'ring', cx: gx, cy: gy, r: aussen }, linien);

    // Größte Repos nach innen
    const sortiert = [...gruppe.repos].sort((a, b) => b.s - a.s);
    sortiert.forEach((repo, i) => {
      const rr = abstand * Math.sqrt(i + 0.6);
      const w = i * GOLDEN + gi;
      const x = gx + Math.cos(w) * rr;
      const y = gy + Math.sin(w) * rr;
      const r = radiusVon(repo);
      const klasse = `${klasseVon(repo.l)} ${istFrisch(repo) ? 'frisch' : 'alt'}`;

      const faden = el('line', { class: `faden repo ${klasse}`, x1: gx, y1: gy, x2: x, y2: y }, linien);

      const a = el('a', {
        class: `repo ${klasse}`,
        href: `https://github.com/wlanboy/${repo.n}`,
        target: '_blank',
        rel: 'noopener',
        'aria-label': `${repo.n}: ${repo.d}`,
      }, sterne);
      el('circle', { class: 'halo', cx: x, cy: y, r: r * 2.4 }, a);
      el('circle', { class: 'kern', cx: x, cy: y, r }, a);
      if (repo.st > 0) el('circle', { class: 'stern', cx: x, cy: y, r: r + 4 }, a);
      kartenKnoten.push([repo, [faden, a]]);

      a.addEventListener('mousemove', (ev) => { if (zeiger === 'mouse') zeigen(repo, a, ev); });
      a.addEventListener('focus', () => zeigen(repo, a));
      a.addEventListener('mouseleave', () => { if (zeiger === 'mouse') verstecken(); });
      a.addEventListener('blur', () => { if (zeiger !== 'touch') verstecken(); });
      a.addEventListener('click', (ev) => {
        if (zeiger !== 'touch' || offen === a) return;
        ev.preventDefault();
        zeigen(repo, a);
        offen = a;
      });
    });

    // Beschriftung außerhalb des Rings, oben oder unten je nach Lage
    const oben = gy < MY - 1;
    const ty = oben ? gy - aussen - 26 : gy + aussen + 22;
    el('text', { class: 'thema-name', x: gx, y: ty }, sterne).textContent = gruppe.titel;
    el('text', { class: 'thema-zahl', x: gx, y: ty + 17 }, sterne).textContent =
      `${gruppe.repos.length} Repositories`;
  });

  // Mitte
  const jahre = REPOS.map((r) => r.y);
  el('circle', { class: 'mitte-halo', cx: MX, cy: MY, r: 120 }, sterne);
  el('circle', { class: 'mitte-kreis', cx: MX, cy: MY, r: 92 }, sterne);
  el('text', { class: 'mitte-name', x: MX, y: MY - 2 }, sterne).textContent = 'wlanboy';
  el('text', { class: 'mitte-info', x: MX, y: MY + 22 }, sterne).textContent = `${REPOS.length} Repositories`;
  el('text', { class: 'mitte-info', x: MX, y: MY + 41 }, sterne).textContent =
    `${Math.min(...jahre)}–${Math.max(...jahre)}`;

  // Auf schmalen Displays scrollt die Karte waagerecht; mit der Mitte beginnen.
  const rahmen = svg.parentElement;
  rahmen.scrollLeft = (rahmen.scrollWidth - rahmen.clientWidth) / 2;

  // Liste
  const suche = document.getElementById('suche');
  const leer = document.getElementById('leer');
  const listenGruppen = gruppen.map((gruppe) => {
    const eintraege = [...gruppe.repos]
      .sort((a, b) => a.n.toLowerCase().localeCompare(b.n.toLowerCase()))
      .map((repo) => {
        const li = html('li', { class: istFrisch(repo) ? 'frisch' : 'alt' },
          html('a', { href: `https://github.com/wlanboy/${repo.n}` }, repo.n),
          html('p', {}, repo.d || 'ohne Beschreibung'),
          html('small', {}, infoZeile(repo)));
        li.style.setProperty('--farbe', `var(--${klasseVon(repo.l)})`);
        return { repo, li, text: `${repo.n} ${repo.d} ${repo.l}`.toLowerCase() };
      });
    const abschnitt = html('section', { class: 'thema' },
      html('h3', {}, gruppe.titel, ' ', html('span', {}, String(gruppe.repos.length))),
      html('ul', {}, ...eintraege.map((e) => e.li)));
    document.getElementById('repo-liste').appendChild(abschnitt);
    return { abschnitt, eintraege };
  });

  const listeFiltern = () => {
    const q = suche.value.trim().toLowerCase();
    let sichtbar = 0;
    for (const { abschnitt, eintraege } of listenGruppen) {
      let inGruppe = 0;
      for (const { repo, li, text } of eintraege) {
        const zeigen = passt(repo) && text.includes(q);
        li.hidden = !zeigen;
        if (zeigen) inGruppe++;
      }
      abschnitt.hidden = inGruppe === 0;
      sichtbar += inGruppe;
    }
    leer.hidden = sichtbar > 0;
  };
  suche.addEventListener('input', listeFiltern);

  const anwenden = () => {
    svg.classList.toggle('gefiltert', filter.sprache !== null || filter.frisch);
    for (const [repo, knoten] of kartenKnoten) {
      const treffer = passt(repo);
      knoten.forEach((k) => k.classList.toggle('treffer', treffer));
    }
    listeFiltern();
  };

  // Legende: ein Klick auf eine Sprache hebt sie hervor, "Zuletzt aktiv" lässt sich dazuschalten (kombinierbar).
  const legende = document.getElementById('legende');
  const knopf = (name, anzahl, farbe, onClick) => {
    const b = html('button', { type: 'button', 'aria-pressed': 'false' },
      html('i'), name, html('span', {}, String(anzahl)));
    b.style.setProperty('--farbe', farbe);
    b.addEventListener('click', () => onClick(b));
    legende.appendChild(html('li', {}, b));
    return b;
  };
  const sprachKnoepfe = [];
  for (const [klasse, name] of SPRACHEN) {
    const anzahl = REPOS.filter((r) => klasseVon(r.l) === klasse).length;
    if (!anzahl) continue;
    sprachKnoepfe.push(knopf(name, anzahl, `var(--${klasse})`, (b) => {
      filter.sprache = filter.sprache === klasse ? null : klasse;
      sprachKnoepfe.forEach((k) => k.setAttribute('aria-pressed', String(k === b && filter.sprache !== null)));
      anwenden();
    }));
  }
  const frischAnzahl = REPOS.filter(istFrisch).length;
  if (frischAnzahl) {
    knopf(`Zuletzt aktiv (${AKTIV_MONATE} Monate)`, frischAnzahl, '#fff', (b) => {
      filter.frisch = !filter.frisch;
      b.setAttribute('aria-pressed', String(filter.frisch));
      anwenden();
    });
  }
})();
