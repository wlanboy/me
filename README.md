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
- Beim Überfahren oder Fokussieren erscheinen Beschreibung, Sprache, Jahr und Sterne. Ein Klick öffnet das
  Repo auf GitHub.
- Ein Klick auf eine Sprache in der Legende hebt deren Repos hervor.

Die Zuordnung zu den Themen steht in `THEMEN` in `arbeit.js`. Neue Repos ohne Eintrag landen bei
„Werkzeuge“.

## Dateien
- `index.html`: Seite mit Motto und SVG für die Karte
- `arbeit.js`: zeichnet die Karte aus `repos.json`
- `arbeit.css`: Gestaltung

## Daten
`repos.json` enthält die öffentlichen Repositories ohne Forks und speist die Sternkarte. `update.py` holt sie
aus der GitHub-API (`uv run update.py`). Der Workflow `update-repos.yml` läuft täglich und committet Änderungen.
