# Nivesio — deployment and integrations

## Current architecture

- `index.html`: public site and interactive four-step DIY journey.
- `api/advisor.js`: server-side Nivesio AI Advisor endpoint. Calls Vercel AI Gateway; no provider key is exposed to the browser.
- `api/leads.js`: consent-gated lead intake adapter. Forwards enquiries to a CRM/webhook; it does not persist personal data itself.

## Vercel environment variables

Configure these in **Vercel → the Nivesio project → Settings → Environment Variables**. Apply them to Production and Preview as appropriate, then redeploy.

| Variable | Required for | Value |
|---|---|---|
| `AI_GATEWAY_API_KEY` | Live AI Advisor | Create an AI Gateway API key in Vercel AI Gateway. Store it as an encrypted/sensitive variable. Never put it in browser code or GitHub. |
| `AI_GATEWAY_MODEL` | Live AI Advisor | Exact `provider/model` identifier available to your AI Gateway account. |
| `NIVESIO_LEADS_WEBHOOK_URL` | Lead delivery | HTTPS webhook URL for your CRM or controlled intake service. |
| `NIVESIO_ALLOWED_ORIGIN` | Optional Advisor origin restriction | `https://nivesio.vercel.app` |

The live AI Advisor returns a clear configuration error until both AI Gateway variables exist. The lead endpoint returns a configuration error until the webhook is configured. This is intentional: no fake success messages and no silent loss of customer enquiries.

## Lead webhook contract

The endpoint sends a JSON POST with:
- `source`
- `name`, `email`, `phone`
- `category`, `option`, `goal`, `follow`
- `consent: true`, `consentTimestamp`

The webhook should use HTTPS, authenticate requests (prefer a secret-bearing endpoint or add a signature check before launch), apply its own rate limiting and validation, and write to a database/CRM with access controls and a retention policy. Do not point this at an unprotected public spreadsheet endpoint.

## Before production launch

1. Connect the Vercel project serving `nivesio.vercel.app` to this GitHub repository and production branch `main`.
2. Add the environment variables above in Vercel. Do not send secrets in ChatGPT or commit them.
3. Configure and test the CRM webhook in a non-production environment first.
4. Add a verified SMS OTP provider before enabling phone verification; the current journey does not claim phone ownership.
5. Publish reviewed Privacy Policy, Terms, consent language, legal entity/contact information and grievance contact before collecting real customer data.
6. Test AI safety, rate limits, error handling, webhook failure/retry behaviour, accessibility and mobile layouts.

## Important product boundary

The Advisor provides general financial education and discovery support, not personalised investment, insurance, tax or legal advice. It does not provide insurer quotes, product eligibility, policy issuance or transaction execution. Verify all current product details against authorised provider and regulator documents.
