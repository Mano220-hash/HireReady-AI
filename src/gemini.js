export function describeGeminiFailure(message = "") {
  const text = String(message || "").toLowerCase();

  if (/no gemini key|api key|not configured|missing/i.test(text)) {
    return "Gemini isn't configured right now, so the built-in practice bank is being used instead. Fix: check your Gemini API key, make sure billing/quota is enabled, and restart the app. If you do not want live AI, the built-in practice bank will keep working.";
  }

  if (/429|quota|rate limit|too many requests|exceeded your current quota|resource exhausted|temporarily unavailable|service unavailable/i.test(text)) {
    return "Gemini is temporarily rate-limited or out of quota. Fix: check your billing/quota or retry later, then restart the app. The built-in practice bank remains available.";
  }

  return "Gemini generation is unavailable right now. Fix: check your Gemini API key, billing/quota, and restart the app. If you do not want live AI, the built-in practice bank will keep working.";
}
