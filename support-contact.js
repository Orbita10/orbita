// Public contact configuration; no private data or account identifiers are put in outgoing links.
function orbitaSupportEmail() {
  const raw = typeof window.ORBITA_SUPPORT_EMAIL === "string" ? window.ORBITA_SUPPORT_EMAIL.trim() : "";
  return window.ORBITA_MANUAL_SUPPORT_ENABLED === true &&
    raw.length <= 254 && /^[a-z0-9][a-z0-9._+-]{0,63}@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,63}$/i.test(raw) ? raw : "";
}
