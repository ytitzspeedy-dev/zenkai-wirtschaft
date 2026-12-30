# Zenkai Wirtschaft lokal starten

Die Website benötigt jetzt den enthaltenen Node.js-Server; ein rein statisches Hosting wie GitHub Pages kann den Login nicht ausführen. Installiere Node.js 18 oder neuer.

1. Erstelle im Projektordner eine Kopie von `.env.example` mit dem Namen `.env`.
2. Trage dort ein:
   - `ADMIN_MODE_PASSWORD`: separates Passwort für den Wechsel in den Adminmodus (mindestens 12 Zeichen).
   - `BOOTSTRAP_ADMIN_USERNAME`: Benutzername des ersten Admin-Kontos (3–32 Zeichen; Buchstaben, Zahlen, Punkt, Bindestrich oder Unterstrich).
   - `BOOTSTRAP_ADMIN_PASSWORD`: Passwort des ersten Admin-Kontos (mindestens 12 Zeichen).
3. Starte im Projektordner `npm start` und öffne `http://127.0.0.1:3000`.

Das erste Admin-Konto wird beim Start einmalig in `data/users.json` angelegt. Die Datei und `.env` sind von Git ausgeschlossen. Erstelle danach weitere Benutzerkonten in der Kontenverwaltung. Für Administrator-Login wählst du auf der Anmeldeseite „Administrator“; ein Benutzerkonto kann nach der Anmeldung über den Button unten links mit `ADMIN_MODE_PASSWORD` in den Adminmodus wechseln.

Konten und Sitzungen werden serverseitig verwaltet. Passwörter werden mit PBKDF2 gehasht, die Sitzung ist HTTP-only und SameSite-geschützt. Sitzungen laufen nach 12 Stunden ab und enden bei einem Serverneustart. Die Inhalte des Wirtschaftsrechners und der Werkstatt bleiben – wie bisher – im lokalen Browser und werden nicht zwischen Konten oder Geräten synchronisiert.

Für einen Betrieb außerhalb des eigenen Rechners muss der Server auf einem Node.js-fähigen Hosting mit HTTPS laufen. Setze dort dieselben Umgebungsvariablen und `HOST=0.0.0.0`. Wenn HTTPS über einen vertrauenswürdigen Reverse-Proxy terminiert wird, setze zusätzlich `TRUST_PROXY=1` und stelle sicher, dass nur dieser Proxy den Server erreichen kann und den `X-Forwarded-Proto`-Header selbst setzt. Veröffentliche `.env` und `data/users.json` niemals.
