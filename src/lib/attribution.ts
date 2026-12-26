const campaignKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'] as const;
type Attribution = Partial<Record<'ref' | (typeof campaignKeys)[number], string>>;
// 64 is the limit of POST /v1/auth/register; a longer `ref` would make the API refuse the whole registration.
const refFormat = /^[A-Za-z0-9_.:@/+-]{1,64}$/;
// Same trim and cut as the API (255), so a long `fbclid` is kept as it was before this module existed.
const maxCampaignLength = 255;
const maxAge = 90 * 24 * 60 * 60;

function cleanRef(value: unknown) {
  const ref = typeof value === 'string' ? value.trim() : '';
  return refFormat.test(ref) ? ref : undefined;
}

function filterFields(raw: Record<string, unknown>): Attribution {
  const fields: Attribution = {};
  const ref = cleanRef(raw.ref);
  if (ref) fields.ref = ref;
  for (const key of campaignKeys) {
    const value = raw[key];
    const text = typeof value === 'string' ? value.trim().slice(0, maxCampaignLength) : '';
    if (text) fields[key] = text;
  }
  return fields;
}

function cookie(name: string) {
  try {
    const entry = document.cookie.split(/;\s*/).find(part => part.startsWith(name + '='));
    return entry ? decodeURIComponent(entry.slice(name.length + 1)) : null;
  } catch { return null; }
}

function stored(read: () => string | null) {
  try {
    const raw = JSON.parse(read() ?? 'null');
    if (!raw || typeof raw !== 'object' || (raw.ts && Date.now() - raw.ts > maxAge * 1000)) return null;
    return filterFields(raw);
  } catch { return null; }
}

/**
 * Follows the www site's `initAttribution`, which reads the same cookies: an explicit `ref` in the URL replaces
 * everything stored; a stored `ref` keeps the stored values; otherwise new campaign fields replace the old ones.
 * Cookie names, domain, lifetime and JSON format are the www ones. Only allowlisted fields are returned or stored.
 */
export function captureAttribution(search = location.search): Attribution {
  const params = new URLSearchParams(search);
  const current = filterFields(Object.fromEntries(['ref', ...campaignKeys].map(key => [key, params.get(key)])));
  let previous = stored(() => localStorage.getItem('sb_attribution')) ?? stored(() => cookie('supletivo.attr'));
  const sharedRef = previous?.ref ? undefined : cleanRef(cookie('sb_ref'));
  if (sharedRef) previous = { ...previous, ref: sharedRef };

  let fields: Attribution;
  if (current.ref) fields = current;
  else if (previous?.ref) return previous;
  else if (Object.keys(current).length) fields = { ...previous, ...current };
  else return previous ?? {};

  const value = JSON.stringify({ ...fields, ts: Date.now() });
  try { localStorage.setItem('sb_attribution', value); } catch { /* Cookies also carry the attribution. */ }
  const domain = /(^|\.)supletivo\.net\.br$/.test(location.hostname) ? '; Domain=.supletivo.net.br' : '';
  const flags = '; Path=/; SameSite=Lax; Max-Age=' + maxAge + domain + (location.protocol === 'https:' ? '; Secure' : '');
  try {
    document.cookie = 'supletivo.attr=' + encodeURIComponent(value) + flags;
    if (fields.ref) document.cookie = 'sb_ref=' + encodeURIComponent(fields.ref) + flags;
  } catch { /* Cookies may be blocked. The returned fields do not depend on them. */ }
  return fields;
}
