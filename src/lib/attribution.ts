const campaignKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'] as const;
type Attribution = Partial<Record<'ref' | (typeof campaignKeys)[number], string>>;
const refFormat = /^[A-Za-z0-9_:@-]{1,64}$/;
const campaignFormat = /^[A-Za-z0-9_.:@/+\-]{1,120}$/;
const maxAge = 90 * 24 * 60 * 60;

function filterFields(raw: Record<string, unknown>): Attribution {
  const fields: Attribution = {};
  if (typeof raw.ref === 'string' && refFormat.test(raw.ref)) fields.ref = raw.ref;
  for (const key of campaignKeys) {
    const value = raw[key];
    if (typeof value === 'string' && campaignFormat.test(value.trim())) fields[key] = value.trim();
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

/** Share the www cookie names, domain, lifetime and storage format. Only attribution leaves this module. */
export function captureAttribution(search = location.search): Attribution {
  const previous = stored(() => cookie('supletivo.attr')) ?? stored(() => localStorage.getItem('sb_attribution')) ?? {};
  const sharedRef = cookie('sb_ref');
  if (sharedRef && refFormat.test(sharedRef)) previous.ref = sharedRef;
  const current = filterFields(Object.fromEntries(new URLSearchParams(search)));
  if (!Object.keys(current).length) return previous;

  const fields = { ...previous };
  if (current.ref) fields.ref = current.ref;
  if (!campaignKeys.some(key => previous[key])) Object.assign(fields, current);
  if (JSON.stringify(previous) === JSON.stringify(fields)) return fields;

  const value = JSON.stringify({ ...fields, ts: Date.now() });
  try { localStorage.setItem('sb_attribution', value); } catch { /* Cookies also carry the attribution. */ }
  const domain = /(^|\.)supletivo\.net\.br$/.test(location.hostname) ? '; Domain=.supletivo.net.br' : '';
  const flags = '; Path=/; SameSite=Lax; Max-Age=' + maxAge + domain + (location.protocol === 'https:' ? '; Secure' : '');
  try {
    document.cookie = 'supletivo.attr=' + encodeURIComponent(value) + flags;
    if (fields.ref) document.cookie = 'sb_ref=' + encodeURIComponent(fields.ref) + flags;
  } catch { /* Storage may be disabled. The current request can still use the URL. */ }
  return fields;
}
