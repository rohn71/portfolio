// Builds a real-looking JWT whose header and payload genuinely decode.
// The signature is made up; the card says so.

const b64url = obj =>
  btoa(unescape(encodeURIComponent(JSON.stringify(obj))))
    .replace(/=+$/, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

export const TOKEN_HEADER = { alg: 'ES256', typ: 'JWT', kid: 'rl-2024' };

export const TOKEN_PAYLOAD = {
  sub: 'rohhun',
  name: 'Rohhun Laiju',
  role: 'Software Engineer II',
  team: 'AI Agents & Marketplace',
  org: 'Ping Identity',
  based_in: 'Bangalore',
  since: '2024-01',
};

function fakeSignature(seed, length = 86) {
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  let out = '';
  for (let i = 0; i < length; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) ^ i;
    out += abc[(h >>> 0) % 64];
  }
  return out;
}

export function buildToken() {
  const header = b64url(TOKEN_HEADER);
  const payload = b64url(TOKEN_PAYLOAD);
  const signature = fakeSignature(header + '.' + payload);
  return { header, payload, signature };
}
