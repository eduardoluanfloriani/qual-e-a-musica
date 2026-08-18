'use strict';
/* ============================================================================
 * Qual é a Música? — servidor leve (Express)
 * Responsabilidades:
 *   - Servir o front-end estático (public/)
 *   - POST /api/playlist : busca dados de uma playlist pública do Spotify
 *   - GET  /api/preview  : faz o matching faixa -> iTunes e retorna preview_url
 *   - Esconder as credenciais do Spotify (nunca vão para o navegador)
 * Sem credenciais no .env, o servidor entra em "modo demo" com playlist própria.
 * ========================================================================== */

const path = require('path');
const fs = require('fs');
const express = require('express');

const { getPlaylist, getGenrePlaylist, parsePlaylistUrl, resolveShortLink, hasCredentials, SPOTIFY_GENRES } = require('./src/spotify');
const { matchPreview } = require('./src/itunes');
const { DEMO_PLAYLISTS, DEMO_GENRES } = require('./src/demo');

/* ---------- carrega .env simples (sem dependência extra) ---------- */
function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let v = m[2];
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (!(m[1] in process.env)) process.env[m[1]] = v;
  }
}
loadEnv(path.join(__dirname, '.env'));

const app = express();
app.use(express.json());

/* log simples de requisições */
app.use((req, res, next) => {
  if (!req.path.startsWith('/api')) return next();
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

/* ---------- rotas ---------- */

app.get('/api/config', (req, res) => {
  res.json({
    demoMode: !hasCredentials(),
    genres: hasCredentials() ? SPOTIFY_GENRES : DEMO_GENRES,
  });
});

/* playlist de demonstração por gênero (funciona mesmo sem credenciais) */
app.get('/api/demo', (req, res) => {
  const genre = String(req.query.genre || 'mistura').toLowerCase();
  const playlist = DEMO_PLAYLISTS[genre];
  if (!playlist) {
    return res.status(404).json({ error: 'Gênero não disponível no modo demo.' });
  }
  res.json(playlist);
});

/* sorteia uma playlist do gênero no Spotify (requer credenciais) */
app.post('/api/genre', async (req, res) => {
  if (!hasCredentials()) {
    return res.status(503).json({
      error: 'Gêneros do Spotify precisam de credenciais (modo demo usa os gêneros embutidos). Configure o .env — veja o README.',
    });
  }
  const genre = String((req.body && req.body.genre) || '').trim();
  if (!genre) return res.status(400).json({ error: 'Informe o gênero.' });
  try {
    const playlist = await getGenrePlaylist(genre);
    console.log(`Gênero "${genre}" → playlist "${playlist.name}" — ${playlist.tracks.length} faixas`);
    res.json(playlist);
  } catch (e) {
    res.status(502).json({ error: e.message || 'Erro ao buscar playlists do gênero.' });
  }
});

/* importa uma playlist pública do Spotify a partir do link */
app.post('/api/playlist', async (req, res) => {
  if (!hasCredentials()) {
    return res.status(503).json({
      error: 'O servidor está sem credenciais do Spotify (modo demo). Configure SPOTIFY_CLIENT_ID e SPOTIFY_CLIENT_SECRET no arquivo .env — veja o README.',
    });
  }

  const url = String((req.body && req.body.url) || '').trim();
  if (!url) return res.status(400).json({ error: 'Informe o link da playlist.' });

  let id = parsePlaylistUrl(url);
  if (!id && /spotify\.link/i.test(url)) id = parsePlaylistUrl(await resolveShortLink(url));
  if (!id) {
    return res.status(400).json({
      error: 'Link inválido. Use o formato https://open.spotify.com/playlist/{id} (playlist pública).',
    });
  }

  try {
    const playlist = await getPlaylist(id);
    console.log(`Playlist "${playlist.name}" — ${playlist.tracks.length} faixas`);
    res.json(playlist);
  } catch (e) {
    res.status(502).json({ error: e.message || 'Erro ao buscar a playlist no Spotify.' });
  }
});

/* matching faixa -> iTunes (com fallback para o preview do próprio Spotify) */
app.get('/api/preview', async (req, res) => {
  const track = String(req.query.track || '').trim();
  const artist = String(req.query.artist || '').trim();
  const spotifyUrl = String(req.query.spotifyUrl || '').trim();

  if (!track) return res.status(400).json({ error: 'Falta o nome da faixa.' });

  try {
    const result = await matchPreview(track, artist, spotifyUrl);
    if (!result) return res.status(404).json({ error: 'Preview não encontrado.' });
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: 'Erro ao buscar o preview no iTunes.' });
  }
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

/* ---------- estático + boot ---------- */
app.use(express.static(path.join(__dirname, 'public')));

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

/* tenta a porta configurada; se estiver ocupada ou bloqueada (EACCES/EADDRINUSE),
 * tenta automaticamente as próximas portas (3001, 3002...) até achar uma livre */
function startServer(port, attemptsLeft) {
  const server = app.listen(port, HOST);

  server.once('error', (err) => {
    if ((err.code === 'EACCES' || err.code === 'EADDRINUSE') && attemptsLeft > 0) {
      console.warn(`⚠️  Porta ${port} ocupada ou bloqueada — tentando a porta ${port + 1}…`);
      startServer(port + 1, attemptsLeft - 1);
      return;
    }
    console.error('');
    console.error(`❌ Não foi possível iniciar o servidor na porta ${port}.`);
    console.error(`   Motivo: ${err.message}`);
    if (err.code === 'EACCES' || err.code === 'EADDRINUSE') {
      console.error('   A porta está em uso por outro programa ou bloqueada pelo sistema.');
      console.error('   Escolha outra porta e tente de novo, por exemplo:');
      console.error('     Mac/Linux:  PORT=3010 npm start');
      console.error('     Windows:    set PORT=3010 && npm start   (cmd)');
      console.error('                 $env:PORT=3010; npm start    (PowerShell)');
    }
    console.error('');
    process.exit(1);
  });

  server.once('listening', () => {
    const actualPort = server.address().port;
    console.log('');
    console.log('  🎵 Qual é a Música? rodando em http://localhost:' + actualPort);
    if (hasCredentials()) {
      console.log('  ✅ Credenciais do Spotify encontradas — playlists reais habilitadas.');
    } else {
      console.log('  ⚠️  Sem credenciais do Spotify — rodando em MODO DEMO.');
      console.log('     Crie um app em developer.spotify.com e preencha o .env (veja o README).');
    }
    console.log('');
  });
}

startServer(PORT, 10);
