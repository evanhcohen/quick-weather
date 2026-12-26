# Quick Weather

One-page iPhone web app (PWA) for ZIP 10583. Plain HTML, CSS and JavaScript:
no framework, no build step, no dependencies.

## Workflow
- One branch per feature. Run `npm test` and check the page, then merge to `main` with `--no-ff`.
- GitHub Pages publishes `main` at https://evanhcohen.github.io/quick-weather/
- The repo is public. Commit with the GitHub noreply address, never a personal email.
- Update the progress list below in each feature branch.

## What the page shows
- 7am, 8am, 12pm and 1pm ET: actual temperature, feels-like, precipitation %.
- From 2pm ET the page switches to tomorrow.
- The three days after the day shown: low, high, precipitation %.
  - Low is from the night before (the morning low).
  - Precipitation is the highest hourly chance from 7am to 11pm.
- Always Eastern Time, whatever the phone's time zone.

## Design
- Inspired by Edward Tufte: cream background, no icons, boxes or decoration.
- Sans-serif system font (San Francisco), equal-width digits.
- Feels-like is the same color as the other numbers. No red.
- The three day ranges share one temperature scale.

## Data
- Everything comes from `https://api.weather.gov/gridpoints/OKX/39,56` (from `/points/40.99,-73.78`).
  No key needed; browsers may call it directly.
- Values are Celsius with ISO intervals such as `2026-12-27T00:00:00+00:00/PT14H`.
- Feels-like is `apparentTemperature`. In mild weather it equals the actual temperature.

## Progress
- [x] Project setup
- [x] Forecast data (`forecast.js`, tested against a saved response)
- [x] Page layout (`index.html`, `style.css`, `app.js`)
- [x] Home Screen and offline support (`manifest.webmanifest`, `sw.js`, `icons/`)
- [x] Published on GitHub Pages

## Notes
- `sw.js` serves the saved copy first, so a change appears the second time the app is opened.
- New page files must be added to `FILES` in `sw.js`.
- The last forecast is kept in localStorage; a failed refresh shows it and says so.
