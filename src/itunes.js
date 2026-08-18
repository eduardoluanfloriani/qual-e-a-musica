'use strict';
/* ============================================================================
 * Matching faixa -> iTunes Search API
 * https://performance-partners.apple.com/search-api
 * Retorna previewUrl (trecho de 30s) + capa do álbum.
 * Fallback: se o iTunes não tiver a faixa, usa o preview nativo do Spotify.
 * ========================================================================== */

const cache = new Map(); // chave -> resultado (inclui "não encontrado" = null)

/* normaliza para comparação: minúsculas, sem acentos, sem pontuação */
function norm(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’'`´]/g, "'")
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/* limpa ruído comum em nomes do Spotify: "(Remastered 2011)", "- Single", "feat. X"... */
function cleanForQuery(s) {
  return String(s || '')
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s*\[[^\]]*\]\s*/g, ' ')
    .replace(/\s*[-–—]\s*(remaster(ed)?|radio edit|single|deluxe|album version|live|acoustic|demo|version|official).*$/i, '')
    .replace(/\bfeat\.?\s+.*$/i, '')
    .replace(/\bft\.?\s+.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const cleanNorm = (s) => norm(cleanForQuery(s));

/* busca no iTunes; tenta loja US e, se vazio, loja BR */
async function itunesSearch(term) {
  const base =
    'https://itunes.apple.com/search?media=music&entity=song&limit=10&term=' +
    encodeURIComponent(term);
  for (const extra of ['', '&country=BR']) {
    try {
      const r = await fetch(base + extra, { signal: AbortSignal.timeout(10000) });
      if (r.ok) {
        const data = await r.json();
        const withPreview = (data.results || []).filter((x) => x.previewUrl);
        if (withPreview.length) return withPreview;
      }
    } catch {
      /* tenta o próximo */
    }
  }
  return [];
}

/* pontua candidatos: nome exato (3) + artista exato (2), parciais valem 1 */
function scoreResult(r, tn, an) {
  const rn = cleanNorm(r.trackName);
  const ra = cleanNorm(r.artistName);
  let s = 0;
  if (rn && tn && rn === tn) s += 3;
  else if (rn && tn && (rn.includes(tn) || tn.includes(rn))) s += 1;
  if (an && ra) {
    if (ra === an) s += 2;
    else if (ra.includes(an) || an.includes(ra)) s += 1;
  }
  return s;
}

/* ========================================================================
 * matchPreview(trackName, artistName, spotifyUrl) -> {
 *   previewUrl, artworkUrl, itunesName, itunesArtist, source
 * } | null
 * ======================================================================== */
async function matchPreview(trackName, artistName, spotifyUrl) {
  const key = cleanNorm(trackName) + '||' + cleanNorm(artistName);
  if (cache.has(key)) return cache.get(key);

  const tn = cleanNorm(trackName);
  const an = cleanNorm(artistName);
  const artistFirst =
    (artistName || '').split(/\s*[,&]\s*|\s+feat\.?\s+/i)[0] || '';

  /* ordem de tentativas: artista+faixa, faixa+artista, só faixa */
  const queries = [];
  const q1 = `${cleanForQuery(artistFirst)} ${cleanForQuery(trackName)}`.trim();
  const q2 = `${cleanForQuery(trackName)} ${cleanForQuery(artistFirst)}`.trim();
  const q3 = cleanForQuery(trackName);
  if (q1) queries.push(q1);
  if (q2 && !queries.includes(q2)) queries.push(q2);
  if (q3 && !queries.includes(q3)) queries.push(q3);

  let best = null;
  for (const q of queries) {
    const results = await itunesSearch(q);
    let top = null;
    let topScore = -1;
    for (const r of results) {
      const s = scoreResult(r, tn, an);
      if (s > topScore) {
        topScore = s;
        top = r;
      }
    }
    if (top && (!best || topScore > best.score)) best = { r: top, score: topScore };
    if (best && best.score >= 4) break; // nome exato + artista compatível: bom o suficiente
  }

  let result = null;
  if (best) {
    const r = best.r;
    result = {
      previewUrl: r.previewUrl,
      artworkUrl: String(r.artworkUrl100 || '').replace('100x100', '300x300'),
      itunesName: r.trackName || null,
      itunesArtist: r.artistName || null,
      trackViewUrl: r.trackViewUrl || null, // link para a faixa na loja (Apple Music/iTunes)
      trackId: r.trackId || null,
      source: 'itunes',
    };
  } else if (spotifyUrl) {
    /* fallback: preview nativo de 30s do próprio Spotify */
    result = {
      previewUrl: spotifyUrl,
      artworkUrl: null,
      itunesName: null,
      itunesArtist: null,
      trackViewUrl: null,
      trackId: null,
      source: 'spotify',
    };
  }

  cache.set(key, result);
  return result;
}

module.exports = { matchPreview };
