// Zeichnet die Repositories aus repos.json als Sternkarte in das SVG #karte.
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

  const el = (name, attrs = {}, eltern) => {
    const e = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (eltern) eltern.appendChild(e);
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

  const staub = el('g', { class: 'staub' }, svg);
  for (let i = 0; i < 260; i++) {
    el('circle', { cx: (zufall() * B).toFixed(1), cy: (zufall() * H).toFixed(1), r: (0.4 + zufall() * 1.1).toFixed(2) }, staub);
  }

  const linien = el('g', {}, svg);
  const sterne = el('g', {}, svg);

  // Repos den Themen zuordnen
  const nachName = new Map(REPOS.map((r) => [r.n, r]));
  const vergeben = new Set();
  const gruppen = THEMEN.map(([titel, namen]) => {
    const repos = namen.map((n) => nachName.get(n)).filter(Boolean);
    repos.forEach((r) => vergeben.add(r.n));
    return { titel, repos };
  });
  gruppen.find((g) => g.titel === 'Werkzeuge').repos.push(...REPOS.filter((r) => !vergeben.has(r.n)));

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
      const klasse = klasseVon(repo.l);

      el('line', { class: `faden repo ${klasse}`, 'data-sprache': klasse, x1: gx, y1: gy, x2: x, y2: y }, linien);

      const a = el('a', {
        class: `repo ${klasse}`,
        'data-sprache': klasse,
        href: `https://github.com/wlanboy/${repo.n}`,
        target: '_blank',
        rel: 'noopener',
        'aria-label': `${repo.n}: ${repo.d}`,
      }, sterne);
      el('circle', { class: 'halo', cx: x, cy: y, r: r * 2.4 }, a);
      el('circle', { class: 'kern', cx: x, cy: y, r }, a);
      if (repo.st > 0) el('circle', { class: 'stern', cx: x, cy: y, r: r + 4 }, a);

      const zeigen = (ev) => {
        tipp.replaceChildren();
        const kopf = document.createElement('strong');
        kopf.textContent = repo.n;
        const fuss = document.createElement('small');
        fuss.textContent = [repo.l || 'ohne Sprache', `seit ${repo.y}`, repo.st ? `${repo.st} ★` : '']
          .filter(Boolean).join(' · ');
        tipp.append(kopf, repo.d, fuss);
        tipp.hidden = false;
        const box = ev.type === 'focus' ? a.getBoundingClientRect() : { right: ev.clientX, bottom: ev.clientY };
        const tx = Math.min(box.right + 14, window.innerWidth - tipp.offsetWidth - 8);
        const ty = Math.min(box.bottom + 14, window.innerHeight - tipp.offsetHeight - 8);
        tipp.style.left = `${Math.max(8, tx)}px`;
        tipp.style.top = `${Math.max(8, ty)}px`;
      };
      a.addEventListener('mousemove', zeigen);
      a.addEventListener('focus', zeigen);
      a.addEventListener('mouseleave', () => { tipp.hidden = true; });
      a.addEventListener('blur', () => { tipp.hidden = true; });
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

  // Legende, ein Klick hebt eine Sprache hervor
  const legende = document.getElementById('legende');
  let aktiv = null;
  for (const [klasse, name] of SPRACHEN) {
    const anzahl = REPOS.filter((r) => klasseVon(r.l) === klasse).length;
    if (!anzahl) continue;
    const li = document.createElement('li');
    const knopf = document.createElement('button');
    knopf.type = 'button';
    knopf.setAttribute('aria-pressed', 'false');
    knopf.style.setProperty('--farbe', `var(--${klasse})`);
    const punkt = document.createElement('i');
    const zahl = document.createElement('span');
    zahl.textContent = anzahl;
    knopf.append(punkt, name, zahl);
    knopf.addEventListener('click', () => {
      aktiv = aktiv === klasse ? null : klasse;
      svg.classList.toggle('gefiltert', aktiv !== null);
      svg.querySelectorAll('[data-sprache]').forEach((n) => n.classList.toggle('aktiv', n.dataset.sprache === aktiv));
      legende.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === knopf && aktiv !== null)));
    });
    li.appendChild(knopf);
    legende.appendChild(li);
  }
})();
