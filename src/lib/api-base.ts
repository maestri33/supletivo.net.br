/** Base URL of the Supletivo API (no trailing slash). Override with PUBLIC_API_URL. */
export const API_BASE_URL = (
  import.meta.env.PUBLIC_API_URL ?? 'https://api.supletivo.net.br'
).replace(/\/+$/, '');
