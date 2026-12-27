// Nivesio AI Advisor — Vercel Serverless Function
// Configure AI_GATEWAY_API_KEY and AI_GATEWAY_MODEL in Vercel Project Settings > Environment Variables.
const ALLOWED_ORIGIN = process.env.NIVESIO_ALLOWED_ORIGIN || "";

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
  const origin = req.headers.origin || "";
  if (ALLOWED_ORIGIN && origin && origin !== ALLOWED_ORIGIN) return send(res, 403, { error: "Origin not allowed" });
  if (!process.env.AI_GATEWAY_API_KEY || !process.env.AI_GATEWAY_MODEL) {
    return send(res, 503, { error: "AI Advisor is not configured yet. Add AI_GATEWAY_API_KEY and AI_GATEWAY_MODEL in Vercel." });
  }
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { return send(res, 400, { error: "Invalid JSON" }); } }
  const messages = Array.isArray(body && body.messages) ? body.messages.slice(-12) : [];
  if (!messages.length || messages.length > 12) return send(res, 400, { error: "Send between 1 and 12 messages." });
  const safe = [];
  for (const item of messages) {
    if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string" || !item.content.trim() || item.content.length > 2000) {
      return send(res, 400, { error: "Invalid message format." });
    }
    safe.push({ role: item.role, content: item.content.trim() });
  }
  const system = [
    "You are Nivesio's educational financial-services discovery assistant for users in India.",
    "Explain concepts in plain English. Help users understand questions to ask and product terms; do not provide personalised investment, insurance, tax or legal advice, guarantee returns, rank specific products, or claim eligibility.",
    "For market-linked products explain that capital is at risk. For insurance, emphasise policy wording, exclusions, waiting periods and provider underwriting.",
    "Never request or process passwords, OTPs, card numbers, bank credentials, Aadhaar, PAN or identity-document images. If users share these, tell them not to share sensitive data here.",
    "When current rates, product features, provider availability, tax rules or regulations matter, say that they must be verified against current official provider/regulator documents.",
    "Nivesio's current website is a discovery preview; do not claim that an application, quote, purchase, lead submission or policy issuance has been completed.",
    "Keep answers concise, practical, neutral and transparent. Encourage comparison of fees, exclusions, risks, liquidity, claims and terms."
  ].join(" ");
  try {
    const response = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + process.env.AI_GATEWAY_API_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.AI_GATEWAY_MODEL,
        messages: [{ role: "system", content: system }, ...safe],
        temperature: 0.25,
        max_tokens: 650
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const status = response.status === 429 ? 429 : 502;
      return send(res, status, { error: status === 429 ? "The AI Advisor is busy. Please try again shortly." : "The AI Advisor could not complete that request. Please try again." });
    }
    const answer = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (typeof answer !== "string" || !answer.trim()) return send(res, 502, { error: "The AI provider returned an empty response." });
    return send(res, 200, { answer: answer.trim(), model: process.env.AI_GATEWAY_MODEL });
  } catch {
    return send(res, 502, { error: "The AI Advisor is temporarily unavailable." });
  }
};
