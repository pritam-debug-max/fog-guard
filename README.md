# Fog Guard

Fog Guard is a weather dashboard that shows current conditions, visibility and an estimated fog likelihood for six Indian cities: Kolkata, Siliguri, Delhi, Mumbai, Chennai and Bengaluru.

All weather values come from the [Open-Meteo](https://open-meteo.com/) forecast API (no API key needed for non-commercial use). They are weather-model values, not readings from physical sensors. The fog likelihood is calculated by Fog Guard and is always labelled as an estimate.

## Features

- Search any place, use your own location or pick a point on a map; optional browser alerts while the site is open.
- Selecting an area makes a real request for that city's coordinates and updates the hero, metrics, visibility, alerts, hourly forecast, charts and area summary together.
- Temperature, humidity, wind speed, cloud cover, dew point and modelled visibility for the current hour.
- Estimated fog likelihood (0-100%) with a per-variable breakdown.
- Alerts for the next 24 hours when modelled visibility drops below 1 km or estimated fog likelihood reaches 50%, with an empty state when there are none.
- Next-24-hour forecast: temperature, condition, rain probability and visibility.
- Trend charts for temperature and dew point, visibility, and fog likelihood. The previous 24 hours are model analysis, the rest is forecast, and both are labelled as such.
- Summary of all six areas from one batched request, flagging those that need attention.
- CSV export for the selected area, with timestamps and the estimated columns identified.
- Automatic refresh every 10 minutes, manual refresh, loading states, friendly error and offline states, and the last saved reading as a fallback.
- Responsive layout. Photography falls back to bundled generated scenes if remote photos cannot load.

## How the fog likelihood is estimated

A weighted score from six variables (visibility 35%, dew-point spread 25%, humidity 15%, wind 10%, cloud cover 10%, temperature 5%). Missing inputs are skipped. Modelled visibility under 1 km sets a floor of 70%; 10 km or more caps the score at 40%. Levels: Low (<25), Moderate (25-49), Elevated (50-74), High (75+). See `src/lib/fog.js` (mirrored in `aws/lambda/fogguard/core.py`). It is a guide, not an official forecast.

## Tech stack

Vite, vanilla JavaScript (ES modules), plain CSS, an SVG chart written for this project. Optional backend: Node.js + Express (local) or Python on AWS Lambda (deployment scaffold).

## Run locally

Requires Node.js 18.17 or newer.

```bash
npm install
npm run dev          # frontend on http://localhost:5173 plus the optional API on :3001
```

Frontend only: `npm run client`. Tests: `npm test`. Static build: `npm run build` (output in `dist/`).

To serve the built site and API together from Express: `npm run build:full && npm start` (http://localhost:3001). Copy `server/.env.example` to `server/.env` first if you want to change settings.

## Project structure

```
index.html            page markup
src/main.js           state, rendering, refresh, export
src/lib/              locations, Open-Meteo client, fog estimate, CSV (unit tested)
src/ui/               chart, photo backdrop, icons
src/styles.css
public/assets/        logo and generated fallback scenes
server/index.js       optional Express API (history, settings, alerts, scheduled checks)
aws/template.yaml     AWS SAM template (scaffold)
aws/lambda/fogguard/  Python Lambda handlers
tests/                Node tests
```

## Optional backend API

The dashboard works without it. When it is available (`vite dev`, or a build with `VITE_API_BASE_URL` set), the Trends section also shows saved snapshots.

| Method and path | Purpose |
| --- | --- |
| GET `/api/health` | Status and capabilities |
| GET `/api/locations` | Monitoring areas (Express only) |
| GET `/api/history?location=<id>&limit=<n>` | Stored snapshots for an area |
| GET `/api/alerts` | Recent alerts (Express only) |
| GET/POST `/api/settings` | Alert thresholds. POST needs `Authorization: Bearer <ADMIN_API_KEY>` (Express) or `x-admin-key` (Lambda) |
| POST `/api/check`, `/api/alerts/test` | Run a check now / send a test alert. Admin only, Express only |
| POST `/api/explain` | AI explanation via Bedrock (Lambda only, off by default) |

Environment variables are listed in `server/.env.example` and `.env.example`. Never commit `.env` files or put credentials in frontend code. Anything prefixed `VITE_` is public.

## AWS architecture

Target design (`aws/template.yaml`, deployed with AWS SAM):

CloudFront serves the frontend from a private S3 bucket and forwards `/api/*` to API Gateway. API Gateway invokes a Lambda (Python) that reads and writes DynamoDB. EventBridge runs a second Lambda on a schedule; it fetches Open-Meteo data, stores snapshots in DynamoDB and publishes alerts to an SNS topic. An optional Bedrock call explains the forecast in plain language. CloudWatch collects logs and an error alarm. IAM roles are generated per function with least-privilege policies.

### Status: what is and is not done

| Service | Status |
| --- | --- |
| S3, CloudFront, API Gateway, Lambda, DynamoDB, EventBridge, SNS, Bedrock, CloudWatch, IAM | Written as a SAM template and Python code. **Not deployed or tested against a real AWS account.** |
| SNS alerts in the local Express server | Implemented, needs `SNS_TOPIC_ARN` and AWS credentials. Not tested against AWS. |
| Bedrock explanations | Implemented in the Lambda only; disabled unless `EnableBedrock=true` and a model is enabled in your account. |
| Email/SMS subscriptions | Email via the `AlertEmail` parameter (must be confirmed). SMS subscriptions are added in the SNS console and may need account-level SMS setup. |

### Deploy sketch

```bash
npm run build:full
cd aws
sam build --template template.yaml
sam deploy --guided                     # enter parameters, never commit samconfig.toml
aws s3 sync ../dist s3://<SiteBucketName> --delete
```

## Limitations

- Data is modelled, not observed. Visibility is an Open-Meteo model value and can differ from conditions on the ground.
- Not for safety-critical decisions. Follow official advisories (India Meteorological Department, local authorities).
- Open-Meteo's free tier is for non-commercial use; attribution is shown in the footer.
- Photographs load from Unsplash when reachable; otherwise generated scenes are shown. Self-host photos in `public/assets` for a production site.

## Future improvements

Per-user saved areas and thresholds with sign-in, SMS opt-in flow, more cities, comparison with official observations, and unit toggles.
##Live At
https://fogguard.netlify.app
