'use strict';
/* ============================================================================
 * Integração com a API do Spotify (client credentials)
 * https://developer.spotify.com/documentation/web-api
 * ========================================================================== */

const API = 'https://api.spotify.com/v1';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';

let tokenCache = { token: null, expiresAt: 0 };

function hasCredentials() {
  return Boolean(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET);
}

/* token de aplicação (client credentials), com cache em memória */
async function getAccessToken() {
  if (tokenCache.token && Date.now() < tokenCache.expiresAt) return tokenCache.token;

  const basic = Buffer.from(
    `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`
  ).toString('base64');

  const r = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + basic,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
    signal: AbortSignal.timeout(15000),
  });

  if (!r.ok) {
    const body = await r.text().catch(() => '');
    throw new Error(
      'Falha ao autenticar com o Spotify (HTTP ' + r.status +
      '). Verifique SPOTIFY_CLIENT_ID e SPOTIFY_CLIENT_SECRET no .env. ' + body.slice(0, 160)
    );
  }

  const data = await r.json();
  tokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + ((data.expires_in || 3600) * 1000) - 60_000,
  };
  return tokenCache.token;
}

/* Aceita:
 *  https://open.spotify.com/playlist/{id}?si=...
 *  https://open.spotify.com/intl-pt/playlist/{id}
 *  https://open.spotify.com/embed/playlist/{id}
 *  spotify:playlist:{id}
 *  {id} puro
 */
function parsePlaylistUrl(input) {
  const s = String(input || '').trim();
  const m = s.match(
    /(?:open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(?:playlist|embed\/playlist)\/|spotify:playlist:)([A-Za-z0-9]+)/
  );
  if (m) return m[1];
  if (/^[A-Za-z0-9]{10,40}$/.test(s)) return s;
  return null;
}

/* resolve links curtos do tipo https://spotify.link/xxxx */
async function resolveShortLink(url) {
  try {
    let r = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(8000) });
    if (!r.url || r.url === url) {
      r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(8000) });
    }
    return r.url && r.url !== url ? r.url : url;
  } catch {
    return url;
  }
}

/* Gêneros disponíveis quando há credenciais (ids de categorias do Spotify) */
const SPOTIFY_GENRES = [
  { id: 'sertanejo', label: '🤠 Sertanejo' },
  { id: 'pagode', label: '🪘 Pagode' },
  { id: 'samba', label: '🥁 Samba' },
  { id: 'funk', label: '🔥 Funk' },
  { id: 'mpb', label: '🎶 MPB' },
  { id: 'forro', label: '🎻 Forró' },
  { id: 'rock', label: '🎸 Rock' },
  { id: 'pop', label: '💃 Pop' },
  { id: 'hiphop', label: '🎤 Hip-Hop' },
  { id: 'eletronica', label: '🎛️ Eletrônica' },
  { id: 'eighties', label: '📼 Anos 80' },
  { id: 'nineties', label: '💿 Anos 90' },
  { id: 'romance', label: '❤️ Românticas' },
  { id: 'party', label: '🎉 Festa' },
  { id: 'classical', label: '🎻 Clássica' },
  { id: 'jazz', label: '🎷 Jazz' },
];

/* baixa metadados + todas as faixas da playlist (paginação de 100 em 100) */
async function getPlaylist(playlistId) {
  const token = await getAccessToken();
  const headers = { Authorization: 'Bearer ' + token };

  const metaRes = await fetch(
    `${API}/playlists/${playlistId}?fields=name,description,images,owner(display_name),tracks(total)`,
    { headers, signal: AbortSignal.timeout(15000) }
  );
  if (metaRes.status === 401) throw new Error('O Spotify rejeitou as credenciais. Verifique o .env.');
  if (metaRes.status === 404) {
    throw new Error('Playlist não encontrada. Confira o link e certifique-se de que a playlist é pública.');
  }
  if (!metaRes.ok) throw new Error('Erro ao buscar a playlist no Spotify (HTTP ' + metaRes.status + ').');
  const meta = await metaRes.json();

  const tracks = [];
  const seen = new Set();
  const fields = encodeURIComponent(
    'items(track(id,name,duration_ms,preview_url,type,is_local,artists(name),album(name,images(url))))'
  );
  let url = `${API}/playlists/${playlistId}/tracks?fields=${fields}&limit=100&market=BR`;

  while (url) {
    const r = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error('Erro ao baixar as faixas da playlist (HTTP ' + r.status + ').');
    const page = await r.json();

    for (const item of page.items || []) {
      const t = item && item.track;
      if (!t || t.type !== 'track' || t.is_local) continue; // sem faixas locais/podcasts
      if (seen.has(t.id)) continue;
      seen.add(t.id);
      const artists = (t.artists || []).map((a) => a.name);
      tracks.push({
        id: t.id,
        name: t.name,
        artists,
        artist: artists.join(', '),
        durationMs: t.duration_ms || null,
        spotifyPreviewUrl: t.preview_url || null,
        cover: (t.album && t.album.images && t.album.images[0] && t.album.images[0].url) || null,
      });
    }
    url = page.next || null;
  }

  if (!tracks.length) throw new Error('Esta playlist não tem faixas jogáveis (vazia ou só com arquivos locais).');

  return {
    id: playlistId,
    name: meta.name || 'Playlist',
    owner: (meta.owner && meta.owner.display_name) || 'Spotify',
    total: tracks.length,
    cover: (meta.images && meta.images[0] && meta.images[0].url) || null,
    demo: false,
    tracks,
  };
}

/* sorteia uma playlist popular do gênero (categoria do Spotify) e devolve
 * as faixas prontas para o jogo — prefere playlists tipo "Top"/"Hits" */
async function getGenrePlaylist(categoryId) {
  const token = await getAccessToken();
  const headers = { Authorization: 'Bearer ' + token };

  const r = await fetch(
    `${API}/browse/categories/${encodeURIComponent(categoryId)}/playlists?country=BR&limit=20`,
    { headers, signal: AbortSignal.timeout(15000) }
  );
  if (r.status === 404) throw new Error('Gênero não encontrado no Spotify.');
  if (!r.ok) throw new Error('Erro ao buscar playlists do gênero (HTTP ' + r.status + ').');
  const data = await r.json();

  const items = (data.playlists && data.playlists.items || [])
    .filter((p) => p && p.id && (p.tracks && p.tracks.total || 0) > 0);
  if (!items.length) throw new Error('Nenhuma playlist encontrada para este gênero.');

  const scored = items
    .map((p) => {
      const n = String(p.name || '').toLowerCase();
      let s = 0;
      if (/(top|hits|melhores|essencial|populares)/.test(n)) s += 2;
      if (/brasil/.test(n)) s += 1;
      return { p, s };
    })
    .sort((a, b) => b.s - a.s)
    .slice(0, 5);

  const pick = scored[Math.floor(Math.random() * scored.length)].p;
  const playlist = await getPlaylist(pick.id);
  playlist.genre = categoryId;
  return playlist;
}

module.exports = { getPlaylist, getGenrePlaylist, parsePlaylistUrl, resolveShortLink, hasCredentials, SPOTIFY_GENRES };
