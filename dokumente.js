// Schaltet zwischen den Ansichten "Projekte" und "Dokumente" (per URL-Hash) und zeichnet die Liste aller
// Markdown-Dateien aus readme-data.json, die wlanboy.github.io täglich erzeugt.
(() => {
  const DATEN = 'https://wlanboy.github.io/readme-data.json';
  const ANSICHTEN = ['projekte', 'dokumente'];
  // So viele Dateien zeigt ein Repo, bevor der Rest eingeklappt wird
  const KURZ = 5;

  const TYPEN = [
    ['readme', 'README'],
    ['module', 'Modul'],
    ['docs', 'Docs'],
    ['guide', 'Anleitung'],
    ['api', 'API'],
    ['text', 'Text'],
  ];
  const typName = new Map(TYPEN);
  const datum = new Intl.DateTimeFormat('de-DE', { month: '2-digit', year: 'numeric' });

  const html = (name, attrs = {}, ...kinder) => {
    const e = document.createElement(name);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    e.append(...kinder);
    return e;
  };

  // Ansicht wechseln
  const links = [...document.querySelectorAll('.schalter a')];
  let geladen = false;

  const zeige = () => {
    const ziel = location.hash.slice(1);
    const aktiv = ANSICHTEN.includes(ziel) ? ziel : 'projekte';
    document.body.dataset.ansicht = aktiv;
    for (const name of ANSICHTEN) {
      document.getElementById(`ansicht-${name}`).hidden = name !== aktiv;
    }
    for (const a of links) {
      if (a.dataset.ansicht === aktiv) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    document.getElementById('tipp').hidden = true;
    // Die Karte scrollt auf schmalen Displays waagerecht; war sie beim Laden versteckt, jetzt mittig ausrichten.
    const rahmen = document.querySelector('.karte-rahmen');
    if (aktiv === 'projekte' && !rahmen.scrollLeft) rahmen.scrollLeft = (rahmen.scrollWidth - rahmen.clientWidth) / 2;
    document.title = aktiv === 'dokumente' ? 'Dokumente · me@wlanboy.com' : 'me@wlanboy.com';
    if (aktiv === 'dokumente' && !geladen) {
      geladen = true;
      laden();
    }
  };

  window.addEventListener('hashchange', () => {
    zeige();
    window.scrollTo({ top: 0 });
  });
  zeige();

  // Dokumente
  async function laden() {
    const info = document.getElementById('doku-info');
    let repos;
    try {
      const antwort = await fetch(DATEN);
      if (!antwort.ok) throw new Error(`HTTP ${antwort.status}`);
      repos = await antwort.json();
    } catch (fehler) {
      info.replaceChildren('Die Dokumente ließen sich nicht laden (', fehler.message, '). Die Übersicht steht auch auf ',
        html('a', { href: 'https://wlanboy.github.io/' }, 'wlanboy.github.io'), '.');
      return;
    }

    // Zuletzt geänderte Repos zuerst
    repos.sort((a, b) => (Date.parse(b.pushed_at) || 0) - (Date.parse(a.pushed_at) || 0));
    const anzahl = repos.reduce((n, r) => n + r.readmes.length, 0);
    info.textContent = `${anzahl} Dateien aus ${repos.length} Repositories, zuletzt geänderte Repos zuerst.`;

    const filter = { typ: null };
    const suche = document.getElementById('doku-suche');
    const leer = document.getElementById('doku-leer');
    const liste = document.getElementById('doku-liste');

    const bloecke = repos.filter((r) => r.readmes.length).map((repo) => {
      const zweig = repo.default_branch || 'main';
      const eintraege = repo.readmes.map((md) => {
        const typ = typName.has(md.type) ? md.type : 'text';
        const li = html('li', { class: `typ-${typ}` },
          html('a', { href: `${repo.url}/blob/${zweig}/${md.path}` }, md.title || md.path),
          html('small', {}, html('b', {}, typName.get(typ)), ' ', md.path),
          md.description ? html('p', {}, md.description) : '');
        const text = `${md.title} ${md.description} ${md.path} ${repo.name}`.toLowerCase();
        return { typ, li, text };
      });
      const zeit = Date.parse(repo.pushed_at);
      const zahl = html('span', {});
      const mehr = html('button', { type: 'button', class: 'doku-mehr' });
      const abschnitt = html('section', { class: 'thema doku-repo' },
        html('h3', {}, html('a', { href: repo.url }, repo.name), ' ', zahl),
        html('p', { class: 'doku-beschreibung' },
          [repo.description, Number.isNaN(zeit) ? '' : `zuletzt aktiv ${datum.format(zeit)}`].filter(Boolean).join(' · ')),
        html('ul', {}, ...eintraege.map((e) => e.li)),
        mehr);
      liste.appendChild(abschnitt);
      const block = { abschnitt, zahl, mehr, eintraege, offen: false };
      mehr.addEventListener('click', () => {
        block.offen = !block.offen;
        filtern();
      });
      return block;
    });

    const filtern = () => {
      const woerter = suche.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      let sichtbar = 0;
      for (const block of bloecke) {
        const { abschnitt, zahl, mehr, eintraege } = block;
        const treffer = eintraege.filter(({ typ, text }) =>
          (!filter.typ || typ === filter.typ) && woerter.every((w) => text.includes(w)));
        // Große Repos zeigen zunächst nur die ersten Dateien
        const kuerzen = !block.offen && treffer.length > KURZ + 1;
        const gezeigt = new Set(kuerzen ? treffer.slice(0, KURZ) : treffer);
        for (const e of eintraege) e.li.hidden = !gezeigt.has(e);
        mehr.hidden = treffer.length <= KURZ + 1;
        mehr.textContent = block.offen ? 'weniger anzeigen' : `${treffer.length - KURZ} weitere anzeigen`;
        const imRepo = treffer.length;
        abschnitt.hidden = imRepo === 0;
        zahl.textContent = imRepo === eintraege.length ? String(imRepo) : `${imRepo} von ${eintraege.length}`;
        sichtbar += imRepo;
      }
      leer.hidden = sichtbar > 0;
    };
    suche.addEventListener('input', filtern);

    // Dateiarten als Filter, wie die Sprachen in der Legende der Karte
    const typen = document.getElementById('doku-typen');
    const knoepfe = [];
    for (const [typ, name] of TYPEN) {
      const n = bloecke.reduce((s, b) => s + b.eintraege.filter((e) => e.typ === typ).length, 0);
      if (!n) continue;
      const b = html('button', { type: 'button', 'aria-pressed': 'false', class: `typ-${typ}` },
        html('i'), name, html('span', {}, String(n)));
      b.addEventListener('click', () => {
        filter.typ = filter.typ === typ ? null : typ;
        knoepfe.forEach((k) => k.setAttribute('aria-pressed', String(k === b && filter.typ !== null)));
        filtern();
      });
      knoepfe.push(b);
      typen.appendChild(html('li', {}, b));
    }
    filtern();
  }
})();
