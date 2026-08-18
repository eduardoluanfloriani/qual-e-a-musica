'use strict';
/* ============================================================
   Qual é a Música? — lógica do jogo (front-end, sem frameworks)
   Fluxo: importa playlist → sorteia faixa → busca preview no
   servidor → toca trecho de 1/5/10s → jogador responde com
   autocomplete → revela capa/nome/artista → pontua.
   ============================================================ */

const $ = (sel) => document.querySelector(sel);

const DIFFS = [
  { id: '10s', label: 'Fácil · 10s', seconds: 10, points: 100 },
  { id: '5s',  label: 'Médio · 5s',  seconds: 5,  points: 150 },
  { id: '1s',  label: 'Difícil · 1s', seconds: 1,  points: 300 },
];
const DIFF_BY_ID = Object.fromEntries(DIFFS.map((d) => [d.id, d]));

const FALLBACK_COVER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#1DB954"/><stop offset="1" stop-color="#0a3d1f"/>' +
      '</linearGradient></defs>' +
      '<rect width="300" height="300" fill="url(#g)"/>' +
      '<text x="150" y="185" font-size="110" text-anchor="middle">🎵</text>' +
      '</svg>'
  );

/* ------------------- estado ------------------- */
const state = {
  demo: false,
  playlist: null,
  genres: [],
  genreId: null,
  difficulty: '5s',
  phase: 'idle', // idle | loading | playing | revealed
  needsGesture: false,
  current: null, // { track, previewUrl, artworkUrl, start }
  queue: [],
  round: 0,
  score: 0,
  streak: 0,
  bestStreak: 0,
  correct: 0,
  wrong: 0,
  selectedId: null,
  suggestIdx: 0,
};

const records = loadRecords();

/* ------------------- util ------------------- */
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

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function loadRecords() {
  try { return JSON.parse(localStorage.getItem('qem_records') || '{"best":0,"streak":0,"games":0}'); }
  catch { return { best: 0, streak: 0, games: 0 }; }
}
function saveRecords() {
  try { localStorage.setItem('qem_records', JSON.stringify(records)); } catch {}
}
function renderRecords() {
  $('#records').textContent = `🏆 Recorde: ${records.best} pts · 🔥 Melhor sequência: ${records.streak} · Partidas: ${records.games}`;
}

/* ------------------- áudio ------------------- */
const audio = new Audio();
audio.preload = 'auto';
let stopTimer = null;

function clearAudio() {
  clearTimeout(stopTimer);
  stopTimer = null;
  audio.onloadedmetadata = audio.oncanplay = audio.onseeked = audio.onplay = audio.onended = audio.onerror = null;
  audio.pause();
  try { audio.removeAttribute('src'); audio.load(); } catch {}
}

function startSnippet(url) {
  clearAudio();
  state.needsGesture = false;
  audio.src = url;
  const diff = DIFF_BY_ID[state.difficulty];

  audio.onerror = () => showToast('Não consegui tocar o trecho. Use ⏭ Pular.');
  audio.onloadedmetadata = () => {
    const dur = audio.duration || 0;
    const maxStart = Math.max(0, dur - diff.seconds - 0.25);
    state.current.start = maxStart > 0 ? 0.5 + Math.random() * maxStart : 0;
    try { audio.currentTime = state.current.start; } catch {}
  };
  audio.onseeked = () => { if (state.phase !== 'revealed') playSnippet(); };
  audio.onplay = () => {
    clearTimeout(stopTimer);
    stopTimer = setTimeout(() => audio.pause(), diff.seconds * 1000);
  };
  audio.load();
}

function playSnippet() {
  if (!state.current || !state.current.previewUrl) return;
  const p = audio.play();
  if (p && p.catch) {
    p.catch(() => {
      if (state.phase === 'revealed') return;
      state.needsGesture = true;
      renderControls();
      showToast('Toque em ▶ para ouvir o trecho');
    });
  }
}

function stopSnippet() {
  clearTimeout(stopTimer);
  stopTimer = null;
  audio.pause();
}

/* ------------------- telas / fases ------------------- */
function showScreen(name) {
  $('#screen-home').hidden = name !== 'home';
  $('#screen-game').hidden = name !== 'game';
}

function setPhase(p) {
  state.phase = p;
  document.body.dataset.phase = p;
  const playing = p === 'playing';
  const revealed = p === 'revealed';

  $('#answer-input').disabled = !playing;
  $('#btn-answer').disabled = !playing;
  $('#btn-play').disabled = p === 'loading';
  $('#btn-play').classList.toggle('pulse', state.needsGesture && playing);
  $('#btn-skip').hidden = revealed || p === 'idle';
  $('#next-row').hidden = !revealed;
  $('#card-placeholder').hidden = revealed;
  $('#card-reveal').hidden = !revealed;
  $('#eq').classList.toggle('on', playing);

  $('#round-status').textContent =
    p === 'loading' ? '🎲 Sorteando uma música…'
    : p === 'playing' ? `▶ Tocando um trecho de ${DIFF_BY_ID[state.difficulty].seconds}s…`
    : p === 'revealed' ? `Trecho de ${DIFF_BY_ID[state.difficulty].seconds}s`
    : '';

  renderControls();
  if (playing) $('#answer-input').focus();
}

function updateHud() {
  $('#hud-score').textContent = state.score;
  $('#hud-streak').textContent = state.streak > 0 ? `🔥 ${state.streak}` : '—';
  $('#hud-round').textContent = Math.max(1, state.round);
  $('#hud-acc').textContent = `${state.correct}/${state.correct + state.wrong}`;
}

function streakPop() {
  const el = $('#hud-streak');
  el.classList.remove('pop');
  void el.offsetWidth;
  el.classList.add('pop');
}

function floatPts(pts) {
  const el = document.createElement('span');
  el.className = 'float-pts';
  el.textContent = `+${pts}`;
  $('#stage').appendChild(el);
  setTimeout(() => el.remove(), 1000);
}

function flash(kind) {
  const el = $('#flash');
  el.className = kind;
  setTimeout(() => { el.className = ''; }, 750);
}

let toastTimer = null;
function showToast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
}

/* ------------------- carregamento da playlist ------------------- */
async function loadPlaylist(url) {
  const btn = $('#btn-load');
  const st = $('#load-status');
  btn.disabled = true;
  btn.textContent = 'Carregando…';
  st.hidden = true;
  try {
    const r = await fetch('/api/playlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      st.textContent = data.error || 'Erro ao carregar a playlist.';
      st.hidden = false;
      return;
    }
    state.playlist = data;
    state.genreId = null;
    setGenrePillsBusy(null);
    renderPlaylistCard(data);
  } catch {
    st.textContent = 'Erro de conexão com o servidor.';
    st.hidden = false;
  } finally {
    btn.disabled = false;
    btn.textContent = 'Carregar';
  }
}

/* ---------------- gêneros ---------------- */
function renderGenrePills() {
  const box = $('#genre-pills');
  box.innerHTML = '';
  for (const g of state.genres) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'genre-pill' + (state.genreId === g.id ? ' active' : '');
    b.dataset.id = g.id;
    b.textContent = g.label;
    b.addEventListener('click', () => loadGenre(g.id));
    box.appendChild(b);
  }
}

function setGenrePillsBusy(busyId) {
  for (const b of document.querySelectorAll('#genre-pills .genre-pill')) {
    b.disabled = busyId != null;
    b.classList.toggle('active', state.genreId === b.dataset.id);
  }
}

async function loadGenre(id) {
  const status = $('#load-status');
  status.hidden = true;
  setGenrePillsBusy(id);
  try {
    const r = state.demo
      ? await fetch('/api/demo?genre=' + encodeURIComponent(id))
      : await fetch('/api/genre', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ genre: id }),
        });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      status.textContent = data.error || 'Erro ao carregar o gênero.';
      status.hidden = false;
      return;
    }
    state.playlist = data;
    state.genreId = id;
    renderPlaylistCard(data);
  } catch {
    status.textContent = 'Erro de conexão com o servidor.';
    status.hidden = false;
  } finally {
    setGenrePillsBusy(null);
  }
}

function renderPlaylistCard(data) {
  const img = $('#pl-cover');
  img.src = data.cover || FALLBACK_COVER;
  img.onerror = () => { img.src = FALLBACK_COVER; };
  $('#pl-name').textContent = data.name;
  const genre = state.genres.find((g) => g.id === data.genre);
  $('#pl-meta').textContent =
    `${data.total} faixas · ${data.owner || 'Spotify'}` + (genre ? ` · ${genre.label}` : '');
  $('#playlist-card').hidden = false;
}

/* ------------------- dificuldade ------------------- */
function renderPills() {
  for (const containerId of ['#diff-home', '#diff-game']) {
    const box = $(containerId);
    box.innerHTML = '';
    for (const d of DIFFS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill' + (state.difficulty === d.id ? ' active' : '');
      b.textContent = d.label;
      b.addEventListener('click', () => {
        state.difficulty = d.id;
        renderPills();
      });
      box.appendChild(b);
    }
  }
}

function renderControls() {
  $('#btn-play').textContent = '▶';
  $('#btn-play').title = 'Tocar o trecho de novo';
}

/* ------------------- fluxo do jogo ------------------- */
function startGame() {
  state.queue = [];
  state.score = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.round = 0;
  state.correct = 0;
  state.wrong = 0;
  state.selectedId = null;
  for (const t of state.playlist.tracks) t.missingPreview = false;

  showScreen('game');
  $('#btn-exit').hidden = false;
  updateHud();
  startRound();
}

function pickNext() {
  const pool = state.playlist.tracks.filter((t) => !t.missingPreview);
  if (!pool.length) return null;
  if (!state.queue.length) {
    state.queue = shuffle(pool);
    /* evita repetir a mesma música logo em seguida */
    if (state.queue.length > 1 && state.current && state.queue[0].id === state.current.track.id) {
      state.queue.push(state.queue.shift());
    }
  }
  return state.queue.shift();
}

async function startRound() {
  if (!state.playlist) return;

  const track = pickNext();
  if (!track) {
    showFatal('Nenhuma faixa desta playlist tem preview disponível. Tente outra playlist.');
    return;
  }

    state.current = { track, previewUrl: null, artworkUrl: null, appleUrl: null, start: 0 };
  state.selectedId = null;
  $('#answer-input').value = '';
  $('#suggestions').hidden = true;
  setPhase('loading');

  const q = new URLSearchParams({ track: track.name, artist: track.artist });
  if (track.spotifyPreviewUrl) q.set('spotifyUrl', track.spotifyPreviewUrl);

  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 12000);
  try {
    const r = await fetch('/api/preview?' + q.toString(), { signal: ctrl.signal });
    clearTimeout(t);
    if (!r.ok) { await noPreview(track); return; }
    const data = await r.json();
    if (!data.previewUrl) { await noPreview(track); return; }

    state.current.previewUrl = data.previewUrl;
    state.current.artworkUrl = data.artworkUrl || null;
    state.current.appleUrl = data.trackViewUrl || null;
    state.round++;
    updateHud();
    setPhase('playing');
    startSnippet(data.previewUrl);
  } catch (e) {
    clearTimeout(t);
    showToast(e && e.name === 'AbortError' ? 'Demorou demais para carregar o trecho.' : 'Erro ao buscar o preview.');
    await noPreview(track);
  }
}

async function noPreview(track) {
  track.missingPreview = true;
  showToast(`“${track.name}” não tem preview — pulando…`);
  await new Promise((res) => setTimeout(res, 350));
  startRound();
}

function submitAnswer() {
  if (state.phase === 'revealed') { nextRound(); return; }
  if (state.phase !== 'playing') return;

  const input = $('#answer-input');
  const raw = input.value.trim();
  if (!raw) {
    input.classList.add('shake');
    setTimeout(() => input.classList.remove('shake'), 400);
    return;
  }

  const cur = state.current;
  let correct = false;

  if (state.selectedId != null && state.selectedId === cur.track.id) {
    correct = true; // escolheu pela sugestão: certeza absoluta
  } else {
    correct =
      norm(raw) === norm(cur.track.name) ||
      norm(raw) === norm(cur.track.name + ' - ' + cur.track.artist);
    if (!correct) {
      const parts = raw.split(/\s*[—–-]\s*/, 2);
      if (parts.length > 1 && parts[1]) {
        correct =
          norm(parts[0]) === norm(cur.track.name) &&
          (norm(parts[1]) === norm(cur.track.artist) ||
            cur.track.artists.some((a) => norm(a) === norm(parts[1])));
      }
    }
  }

  if (correct) {
    const mult = 1 + Math.min(state.streak, 10) * 0.1;
    const pts = Math.round(DIFF_BY_ID[state.difficulty].points * mult);
    state.score += pts;
    state.streak++;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.correct++;
    reveal(true, pts, false);
  } else {
    state.streak = 0;
    state.wrong++;
    reveal(false, 0, false);
  }
}

function skipRound() {
  if (state.phase === 'revealed' || state.phase === 'idle') return;
  state.streak = 0;
  reveal(false, 0, true);
}

function reveal(good, pts, skipped) {
  stopSnippet();
  setPhase('revealed');
  const cur = state.current;

  const img = $('#reveal-cover');
  const cover = cur.artworkUrl || cur.track.cover || FALLBACK_COVER;
  img.src = cover;
  img.onerror = () => { img.src = FALLBACK_COVER; };

  $('#reveal-label').textContent = skipped
    ? 'Você pulou — a música era:'
    : good ? '🎉 Você acertou!' : '❌ Não foi dessa vez…';
  $('#reveal-name').textContent = cur.track.name;
  $('#reveal-artist').textContent = cur.track.artist;
  $('#reveal-points').textContent = good ? `+${pts} pts` : '';
  $('#reveal-points').hidden = !good;

  /* links de volta para os serviços (atribuição/promoção da faixa) */
  const isDemoTrack = String(cur.track.id).startsWith('demo-');
  $('#link-spotify').href = isDemoTrack
    ? 'https://open.spotify.com/search/' + encodeURIComponent(cur.track.name + ' ' + cur.track.artist)
    : 'https://open.spotify.com/track/' + encodeURIComponent(cur.track.id);
  $('#link-apple').href = (cur.appleUrl
    ? cur.appleUrl.replace(/https:\/\/music\.apple\.com\/[a-z]{2}\//, 'https://music.apple.com/br/')
    : 'https://music.apple.com/br/search?term=' + encodeURIComponent(cur.track.name + ' ' + cur.track.artist));

  flash(good ? 'good' : 'bad');
  if (good) {
    floatPts(pts);
    streakPop();
  }
  updateHud();
}

function nextRound() {
  if (state.phase !== 'revealed') return;
  startRound();
}

/* ------------------- autocomplete ------------------- */
function updateSuggestions() {
  const input = $('#answer-input');
  const box = $('#suggestions');
  const q = norm(input.value.trim());
  if (!q || state.phase !== 'playing') { box.hidden = true; return; }

  const scored = [];
  for (const t of state.playlist.tracks) {
    const n = norm(t.name);
    const a = norm(t.artist);
    let s = 0;
    if (n === q) s = 4;
    else if (n.startsWith(q)) s = 3;
    else if (n.includes(q)) s = 2;
    else if (a.includes(q)) s = 1;
    if (s > 0) scored.push({ t, s });
  }
  scored.sort((x, y) => y.s - x.s);
  const list = scored.slice(0, 8);
  if (!list.length) { box.hidden = true; return; }

  box.innerHTML = list
    .map(
      ({ t }, i) =>
        `<button type="button" class="sug${i === state.suggestIdx ? ' active' : ''}" data-id="${esc(t.id)}" data-name="${esc(t.name)}">
           <span class="sug-name">${esc(t.name)}</span>
           <span class="sug-art">${esc(t.artist)}</span>
         </button>`
    )
    .join('');
  box.hidden = false;
}

function selectSuggestion(id, name) {
  const input = $('#answer-input');
  input.value = name;
  state.selectedId = id;
  $('#suggestions').hidden = true;
  input.focus();
}

/* ------------------- fim de jogo ------------------- */
function goHome() {
  stopSnippet();
  clearAudio();
  state.phase = 'idle';
  showScreen('home');
  $('#btn-exit').hidden = true;
}

function endGame() {
  stopSnippet();
  clearAudio();

  const total = state.correct + state.wrong;
  const acc = total ? Math.round((100 * state.correct) / total) : 0;
  const newBest = state.score > records.best;
  if (newBest) records.best = state.score;
  if (state.bestStreak > records.streak) records.streak = state.bestStreak;
  if (state.round > 0) records.games++;
  saveRecords();
  renderRecords();

  showScreen('home');
  $('#btn-exit').hidden = true;
  state.phase = 'idle';

  $('#modal-box').innerHTML =
    `<h2>🏁 Fim de jogo</h2>` +
    `<p class="modal-big">${state.score}</p>` +
    `<p class="muted">pontos</p>` +
    `<div class="modal-stats">` +
    `<div><span>Rodadas</span><b>${state.round}</b></div>` +
    `<div><span>Acertos</span><b>${state.correct}</b></div>` +
    `<div><span>Precisão</span><b>${acc}%</b></div>` +
    `<div><span>Melhor sequência</span><b>${state.bestStreak}</b></div>` +
    `</div>` +
    (newBest ? `<p class="modal-record">🏆 Novo recorde pessoal!</p>` : '') +
    `<div class="modal-btns">` +
    `<button class="btn ghost" id="btn-modal-menu">Trocar playlist</button>` +
    `<button class="btn primary" id="btn-modal-again">Jogar de novo</button>` +
    `</div>`;

  $('#btn-modal-menu').addEventListener('click', () => { $('#modal').hidden = true; });
  $('#btn-modal-again').addEventListener('click', () => {
    $('#modal').hidden = true;
    startGame();
  });
  $('#modal').hidden = false;
}

function showFatal(msg) {
  stopSnippet();
  clearAudio();
  $('#modal-box').innerHTML =
    `<h2>😕 Ops</h2><p class="muted">${esc(msg)}</p>` +
    `<div class="modal-btns"><button class="btn primary" id="btn-modal-menu">Voltar ao início</button></div>`;
  $('#btn-modal-menu').addEventListener('click', () => {
    $('#modal').hidden = true;
    goHome();
  });
  $('#modal').hidden = false;
}

/* ------------------- eventos ------------------- */
function bindEvents() {
  $('#playlist-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const url = $('#playlist-url').value.trim();
    if (url) loadPlaylist(url);
  });

  $('#btn-start').addEventListener('click', startGame);
  $('#btn-exit').addEventListener('click', endGame);
  $('#btn-next').addEventListener('click', nextRound);
  $('#btn-answer').addEventListener('click', submitAnswer);
  $('#btn-skip').addEventListener('click', skipRound);
  $('#btn-play').addEventListener('click', () => {
    if (!state.current || !state.current.previewUrl || state.phase === 'loading') return;
    state.needsGesture = false;
    renderControls();
    playSnippet();
  });

  $('#answer-form').addEventListener('submit', (e) => {
    e.preventDefault();
    submitAnswer();
  });

  const input = $('#answer-input');
  input.addEventListener('input', () => {
    state.selectedId = null;
    state.suggestIdx = 0;
    updateSuggestions();
  });
  input.addEventListener('keydown', (e) => {
    const box = $('#suggestions');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!box.hidden) {
        e.preventDefault();
        const items = [...box.querySelectorAll('.sug')];
        if (items.length) {
          state.suggestIdx = (state.suggestIdx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
          items.forEach((el, i) => el.classList.toggle('active', i === state.suggestIdx));
          items[state.suggestIdx].scrollIntoView({ block: 'nearest' });
        }
      }
    } else if (e.key === 'Enter') {
      if (!box.hidden) {
        const active = box.querySelector('.sug.active');
        if (active) {
          e.preventDefault();
          selectSuggestion(active.dataset.id, active.dataset.name);
        }
      }
    } else if (e.key === 'Escape') {
      box.hidden = true;
    }
  });
  input.addEventListener('blur', () => {
    setTimeout(() => { $('#suggestions').hidden = true; }, 120);
  });

  $('#suggestions').addEventListener('mousedown', (e) => {
    e.preventDefault(); // mantém o foco no input
    const b = e.target.closest('.sug');
    if (b) selectSuggestion(b.dataset.id, b.dataset.name);
  });
  /* suporte a teclado/a11y: Enter ou Espaço numa sugestão focada */
  $('#suggestions').addEventListener('click', (e) => {
    const b = e.target.closest('.sug');
    if (b) selectSuggestion(b.dataset.id, b.dataset.name);
  });

  document.addEventListener('keydown', (e) => {
    if (!$('#modal').hidden) return;
    if (e.key === 'Enter' && state.phase === 'revealed') {
      e.preventDefault();
      nextRound();
      return;
    }
    if (e.key.toLowerCase() === 'r' && state.current && state.current.previewUrl &&
        state.phase !== 'loading' && e.target.tagName !== 'INPUT') {
      e.preventDefault();
      playSnippet();
    }
  });
}

/* ------------------- init ------------------- */
async function init() {
  renderPills();
  renderRecords();
  bindEvents();

  try {
    const r = await fetch('/api/config');
    const cfg = await r.json();
    state.demo = Boolean(cfg.demoMode);
    state.genres = cfg.genres || [];
    if (state.demo) {
      $('#demo-banner').hidden = false;
      $('#playlist-form').hidden = true;
      $('#genre-label').textContent = '🎧 Escolha um gênero para começar:';
      renderGenrePills();
      loadGenre('mistura');
    } else {
      renderGenrePills();
    }
  } catch {
    /* segue sem config */
  }
}

init();
