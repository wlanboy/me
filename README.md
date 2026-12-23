## me
GitHub Page über mich und meine Arbeit. Schwerpunkt ist DevSecOps mit Python, Go, Spring Boot, Ansible, libvirt, Podman,
kind, k3s, k8s, Istio, Helm, ArgoCD, Tekton und Prometheus auf x86-64, arm64 und armhf.

## Link
- https://wlanboy.github.io/
- https://wlanboy.github.io/me

## Sternkarte
Die Seite zeigt alle öffentlichen Repositories als Sternkarte. In der Mitte steht `wlanboy` mit der Zahl der
Repositories und dem Zeitraum. Acht Themen liegen im Kreis darum, von Kubernetes & Istio über Container,
Monitoring, Lokale KI, Spring & Java, Web & Hardware und Werkzeuge bis Automation & Systeme. Jedes Repo ist
ein Stern:

- Die Größe richtet sich nach der Größe des Repos, die Farbe nach der Hauptsprache.
- Ein Ring um den Stern heißt, dass das Repo GitHub-Sterne hat.
- Repos mit einem Push in den letzten drei Monaten glimmen, ältere sind blasser. Das Zeitfenster steht in
  `AKTIV_MONATE` in `arbeit.js`.
- Beim Überfahren oder Fokussieren erscheinen Beschreibung, Sprache, Jahr, letzter Push und Sterne. Ein Klick
  öffnet das Repo auf GitHub. Auf Touch-Geräten zeigt der erste Tipp den Tooltip, erst der zweite öffnet das
  Repo.
- In der Legende hebt ein Klick auf eine Sprache deren Repos hervor. „Zuletzt aktiv“ lässt sich dazuschalten.
- Auf schmalen Displays behält die Karte eine feste Breite und lässt sich waagerecht scrollen.

Unter der Karte stehen alle Repos als Liste, nach Themen gruppiert. Ein Suchfeld filtert nach Name,
Beschreibung und Sprache, die Filter der Legende gelten auch für die Liste.

Die Zuordnung zu den Themen steht in `THEMEN` in `arbeit.js`. Neue Repos ohne Eintrag landen bei
„Werkzeuge“.

## Dateien
- `index.html`: Seite mit Motto, SVG für die Karte, Liste und Fußzeile mit Links
- `arbeit.js`: zeichnet Karte, Legende und Liste aus `repos.json`
- `arbeit.css`: Gestaltung

## Daten
`repos.json` enthält die öffentlichen Repositories ohne Forks mit dem Monat des letzten Push (`p`) und speist Karte und
Liste. `update.py` holt sie
aus der GitHub-API (`uv run update.py`). Der Workflow `update-repos.yml` läuft täglich und committet Änderungen.
