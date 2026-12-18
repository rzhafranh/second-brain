import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
export interface Metadata { title: string; description: string; ok: boolean }
export function publicAddress(ip: string) {
  if (isIP(ip) === 4) { const [a, b] = ip.split('.').map(Number); return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 168 || b === 0)) || (a === 100 && b >= 64 && b <= 127) || (a === 198 && (b === 18 || b === 19))); }
  return isIP(ip) === 6 && /^2[0-9a-f]{3}:/i.test(ip);
}
export async function validateMetadataUrl(value: string) {
  const url = new URL(value); if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || (url.port && !['80', '443'].includes(url.port))) throw Error('Unsupported URL');
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  if (!addresses.length || addresses.some(a => !publicAddress(a.address))) throw Error('Private URL');
  return url;
}
function decode(value: string) { return value.replace(/<[^>]*>/g, '').replace(/&(?:amp|quot|apos|lt|gt|nbsp);|&#(\d+);|&#x([0-9a-f]+);/gi, (entity, dec, hex) => { const number = dec ? Number(dec) : hex ? parseInt(hex, 16) : null; if (number !== null) return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : ''; return ({ '&amp;': '&', '&quot;': '"', '&apos;': "'", '&lt;': '<', '&gt;': '>', '&nbsp;': ' ' } as Record<string, string>)[entity.toLowerCase()] ?? entity; }).trim(); }
export function parseMetadata(html: string): Metadata {
  const meta: Record<string, string> = {};
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const attrs: Record<string, string> = {};
    for (const attr of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) attrs[attr[1].toLowerCase()] = attr[2] ?? attr[3] ?? attr[4];
    const key = attrs.property ?? attrs.name; if (key && attrs.content) meta[key.toLowerCase()] = decode(attrs.content);
  }
  return { title: (meta['og:title'] || decode(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '')).slice(0, 500), description: (meta['og:description'] || meta.description || '').slice(0, 10000), ok: true };
}
const safeFetch: typeof fetch = async (input, init) => {
  const url = new URL(String(input)); const host = url.hostname.replace(/^\[|\]$/g, '');
  const addresses = isIP(host) ? [{ address: host, family: isIP(host) }] : await lookup(host, { all: true });
  if (!addresses.length || addresses.some(a => !publicAddress(a.address))) throw Error('Private URL');
  const pinned = addresses[0];
  return new Promise<Response>((resolve, reject) => {
    const req = (url.protocol === 'https:' ? httpsRequest : httpRequest)(url, { signal: init?.signal ?? undefined, headers: { Accept: 'text/html' }, lookup: (_host, options, callback) => { if (options.all) callback(null, [{ address: pinned.address, family: pinned.family }]); else callback(null, pinned.address, pinned.family); } }, response => {
      const headers = new Headers(); for (const [key, value] of Object.entries(response.headers)) if (value) headers.set(key, Array.isArray(value) ? value.join(', ') : value);
      if ((response.statusCode ?? 500) >= 300 || !/text\/html|application\/xhtml\+xml/i.test(headers.get('content-type') ?? '')) { response.destroy(); resolve(new Response(null, { status: response.statusCode ?? 500, headers })); return; }
      const chunks: Buffer[] = []; let size = 0;
      response.on('data', (chunk: Buffer) => { size += chunk.length; if (size > 512000) { response.destroy(); resolve(new Response(Buffer.concat(chunks), { status: response.statusCode, headers })); } else chunks.push(chunk); });
      response.on('end', () => resolve(new Response(Buffer.concat(chunks), { status: response.statusCode, headers })));
      response.on('error', reject);
    }); req.on('error', reject); req.end();
  });
};
export async function fetchMetadata(value: string, fetcher: typeof fetch = safeFetch, validate: (url: string) => Promise<URL> = validateMetadataUrl): Promise<Metadata> {
  const controller = new AbortController(); let timer: ReturnType<typeof setTimeout> | undefined;
  const fallback: Metadata = { title: '', description: '', ok: false };
  const work = async () => {
    let target = value;
    for (let redirect = 0; redirect < 4; redirect++) {
      const url = await validate(target); if (controller.signal.aborted) return fallback;
      const response = await fetcher(url, { signal: controller.signal, redirect: 'manual', headers: { Accept: 'text/html' }, cache: 'no-store' });
      if (response.status >= 300 && response.status < 400) { const location = response.headers.get('location'); await response.body?.cancel(); if (!location) return fallback; target = new URL(location, url).href; continue; }
      if (!response.ok || !/text\/html|application\/xhtml\+xml/i.test(response.headers.get('content-type') ?? '')) { await response.body?.cancel(); return fallback; }
      const reader = response.body?.getReader(); if (!reader) return fallback; const decoder = new TextDecoder(); let size = 0, html = '';
      try { while (true) { const part = await reader.read(); if (part.done) break; size += part.value.byteLength; if (size > 512000) break; html += decoder.decode(part.value, { stream: true }); if (/<\/head>/i.test(html)) break; } } finally { await reader.cancel(); }
      return parseMetadata(html);
    }
    return fallback;
  };
  try { return await Promise.race([work(), new Promise<Metadata>(resolve => { timer = setTimeout(() => { controller.abort(); resolve(fallback); }, 5000); })]); } catch { return fallback; } finally { if (timer) clearTimeout(timer); controller.abort(); }
}
