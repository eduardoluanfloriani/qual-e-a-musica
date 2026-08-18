#!/usr/bin/env node
'use strict';
/* ============================================================================
 * Script de matching (Fase 2 do plano): faixa -> iTunes -> preview_url
 *
 * Uso:
 *   node scripts/match.js "Bohemian Rhapsody" "Queen"
 *   node scripts/match.js "Bohemian Rhapsody" "Queen" "https://p.scdn.co/mp3-preview/xxxx"
 *
 * O 3º argumento (opcional) é o preview_url nativo do Spotify, usado como
 * fallback quando o iTunes não tem a faixa.
 * ========================================================================== */

const { matchPreview } = require('../src/itunes');

(async () => {
  const [name, artist, spotifyUrl] = process.argv.slice(2);
  if (!name) {
    console.log('Uso: node scripts/match.js "Nome da faixa" "Artista" [spotifyPreviewUrl]');
    process.exit(1);
  }
  console.log(`Buscando preview: "${name}" — ${artist || '(sem artista)'}\n`);
  const result = await matchPreview(name, artist || '', spotifyUrl || '');
  if (!result) {
    console.log('❌ Nenhum preview encontrado.');
    process.exit(1);
  }
  console.log('✅ Preview encontrado (fonte: ' + result.source + '):');
  console.log(JSON.stringify(result, null, 2));
})();
