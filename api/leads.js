// Nivesio lead intake adapter — forwards only consented enquiries to a configured CRM/webhook.
// Configure NIVESIO_LEADS_WEBHOOK_URL in Vercel. No lead data is stored by this function.
function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}
module.exports = async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
  if (!process.env.NIVESIO_LEADS_WEBHOOK_URL) return send(res, 503, { error: "Lead submission is not configured. Please contact Nivesio directly." });
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { return send(res, 400, { error: "Invalid JSON" }); } }
  const { name, email, phone, category, option, goal, follow, consent } = body || {};
  if (consent !== true) return send(res, 400, { error: "Contact consent is required." });
  if (![name, email, phone, category, option].every(v => typeof v === "string" && v.trim() && v.length <= 180)) return send(res, 400, { error: "Please complete the required enquiry fields." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send(res, 400, { error: "Please enter a valid email address." });
  if (!/^[0-9+\s-]{8,16}$/.test(phone)) return send(res, 400, { error: "Please enter a valid phone number." });
  const payload = {
    source: "Nivesio website",
    name: name.trim(), email: email.trim().toLowerCase(), phone: phone.trim(),
    category: category.trim(), option: option.trim(),
    goal: typeof goal === "string" ? goal.slice(0, 180) : "",
    follow: typeof follow === "string" ? follow.slice(0, 40) : "Email",
    consent: true, consentTimestamp: new Date().toISOString()
  };
  try {
    const upstream = await fetch(process.env.NIVESIO_LEADS_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!upstream.ok) return send(res, 502, { error: "We could not submit your enquiry. Please try again later." });
    return send(res, 200, { ok: true, message: "Your enquiry has been received." });
  } catch {
    return send(res, 502, { error: "We could not submit your enquiry. Please try again later." });
  }
};
