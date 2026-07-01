# MB Agency – Dashboard

Das Frontend (die eigentliche Webseite mit Login, Creator-Ordnern, Upload und
Reel-Verwaltung), das sich mit dem Backend verbindet.

## Was es kann

- Login fuer Owner und Mitarbeiter (mit den Zugaengen, die im Backend angelegt sind)
- Creator-Ordner anzeigen, neue anlegen (nur Owner)
- Bilder hochladen -> Reel wird automatisch angestossen
- Reels mit Zeitstempel anzeigen, Status live sehen (wird generiert / fertig / fehlgeschlagen)
- Fertige Reels direkt herunterladen
- Owner kann neue Mitarbeiter-Zugaenge anlegen (Button oben rechts)

## Setup lokal (zum Testen)

```bash
npm install
cp .env.example .env
# .env anpassen falls noetig (VITE_API_URL zeigt auf dein Backend)
npm run dev
```

## Deployment auf Render (als Static Site)

1. Neues Repository bei GitHub anlegen, diesen Ordner hochladen
2. Bei Render: "New +" -> "Static Site" (NICHT "Web Service", das ist wichtig!)
3. Repository verbinden
4. Build Command: `npm install && npm run build`
5. Publish Directory: `dist`
6. Environment Variable hinzufuegen:
   - `VITE_API_URL` = die Adresse deines Backends (z.B. `https://mb-agency-backend.onrender.com`)
7. Deploy klicken

Static Sites sind bei Render **immer kostenlos** (kein Instance-Type-Upgrade noetig,
kein Einschlafen nach 15 Minuten) - im Gegensatz zum Backend braucht das Dashboard
selbst keine eigene Rechenleistung, es ist nur die fertige Webseite.

## Wichtig

Stelle sicher, dass das Backend (das andere Render-Projekt) bereits laeuft und
`VITE_API_URL` exakt auf dessen Adresse zeigt, sonst kann sich niemand einloggen.
