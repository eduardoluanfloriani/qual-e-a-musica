'use strict';
/* ============================================================================
 * Playlists embutidas do MODO DEMO, organizadas por gênero.
 * Os previews de cada faixa são resolvidos pelo iTunes na hora de cada rodada.
 * A lista sertaneja é grande e fica em src/sertanejo-tracks.js (validada).
 * ========================================================================== */

const SERTANEJO_TRACKS = require('./sertanejo-tracks');

const GENRES = [
  {
    id: 'mistura', name: 'Mistura', label: '🎲 Mistura', emoji: '🎧', c1: '#1DB954', c2: '#0a3d1f',
    tracks: [
      ['Bohemian Rhapsody', 'Queen'],
      ['Billie Jean', 'Michael Jackson'],
      ['Smells Like Teen Spirit', 'Nirvana'],
      ['Shape of You', 'Ed Sheeran'],
      ['Rolling in the Deep', 'Adele'],
      ['Viva La Vida', 'Coldplay'],
      ['Uptown Funk', 'Mark Ronson'],
      ['Dancing Queen', 'ABBA'],
      ['Evidências', 'Chitãozinho & Xororó'],
      ['Anna Júlia', 'Los Hermanos'],
      ['Garota de Ipanema', 'Tom Jobim'],
      ['September', 'Earth, Wind & Fire'],
    ],
  },
  {
    id: 'sertanejo', name: 'Sertanejo', label: '🤠 Sertanejo', emoji: '🤠', c1: '#a96b2f', c2: '#3e2a14',
    tracks: SERTANEJO_TRACKS,
  },
  {
    id: 'pop', name: 'Pop', label: '💃 Pop', emoji: '💃', c1: '#ff5fa2', c2: '#5c1533',
    tracks: [
      ['Shape of You', 'Ed Sheeran'],
      ['Uptown Funk', 'Mark Ronson'],
      ['Rolling in the Deep', 'Adele'],
      ['Blinding Lights', 'The Weeknd'],
      ['Levitating', 'Dua Lipa'],
      ["Don't Start Now", 'Dua Lipa'],
      ['Bad Guy', 'Billie Eilish'],
      ['Señorita', 'Shawn Mendes & Camila Cabello'],
      ['Flowers', 'Miley Cyrus'],
      ['As It Was', 'Harry Styles'],
      ['Dance Monkey', 'Tones and I'],
      ['Hips Don’t Lie', 'Shakira'],
    ],
  },
  {
    id: 'rock', name: 'Rock', label: '🎸 Rock', emoji: '🎸', c1: '#ff4d4d', c2: '#4a1010',
    tracks: [
      ['Smells Like Teen Spirit', 'Nirvana'],
      ['Bohemian Rhapsody', 'Queen'],
      ["Sweet Child O' Mine", "Guns N' Roses"],
      ['Back in Black', 'AC/DC'],
      ['Seven Nation Army', 'The White Stripes'],
      ['Wonderwall', 'Oasis'],
      ['Californication', 'Red Hot Chili Peppers'],
      ['Creep', 'Radiohead'],
      ['In the End', 'Linkin Park'],
      ['Tempo Perdido', 'Legião Urbana'],
      ['Pais e Filhos', 'Legião Urbana'],
      ['Anna Júlia', 'Los Hermanos'],
      ['Exagerado', 'Cazuza'],
    ],
  },
  {
    id: 'funk', name: 'Funk', label: '🔥 Funk', emoji: '🔥', c1: '#ff9f1c', c2: '#5c3a00',
    tracks: [
      ['Baile de Favela', 'MC João'],
      ['Bum Bum Tam Tam', 'MC Fioti'],
      ['Deu Onda', 'MC G15'],
      ['Olha a Explosão', 'MC Kevinho'],
      ['Só Quer Vrau', 'MC MM'],
      ['Envolvimento', 'MC Loma e As Gêmeas Lacração'],
      ['Show das Poderosas', 'Anitta'],
      ['Vai Malandra', 'Anitta'],
      ['Passinho do Volante', 'MC Federado e os Leleks'],
    ],
  },
  {
    id: 'pagode', name: 'Pagode', label: '🪘 Pagode', emoji: '🥁', c1: '#f7b32b', c2: '#5c4500',
    tracks: [
      ['Deixa Acontecer', 'Grupo Revelação'],
      ['Tá Vendo Aquela Lua', 'Exaltasamba'],
      ['Gamei', 'Grupo Revelação'],
      ['Coração Radiante', 'Grupo Revelação'],
      ['Cilada', 'Molejo'],
      ['Brincadeira de Criança', 'Molejo'],
      ['Cheia de Manias', 'Raça Negra'],
      ['É Tarde Demais', 'Raça Negra'],
      ['Conselho', 'Almir Guineto'],
      ['Deixa a Vida Me Levar', 'Zeca Pagodinho'],
    ],
  },
  {
    id: 'samba', name: 'Samba', label: '🥁 Samba', emoji: '🥁', c1: '#2ec4b6', c2: '#0c3f3a',
    tracks: [
      ['Mas Que Nada', 'Jorge Ben Jor'],
      ['Taj Mahal', 'Jorge Ben Jor'],
      ['Zumbi', 'Jorge Ben Jor'],
      ['Chega de Saudade', 'João Gilberto'],
      ['Aquarela do Brasil', 'João Gilberto'],
      ['Trem das Onze', 'Adoniran Barbosa'],
      ['Saudosa Maloca', 'Adoniran Barbosa'],
      ['Canta Canta, Minha Gente', 'Martinho da Vila'],
    ],
  },
  {
    id: 'mpb', name: 'MPB', label: '🎶 MPB', emoji: '🎶', c1: '#6a994e', c2: '#22351a',
    tracks: [
      ['Garota de Ipanema', 'Tom Jobim'],
      ['Construção', 'Chico Buarque'],
      ['Apesar de Você', 'Chico Buarque'],
      ['Como Nossos Pais', 'Elis Regina'],
      ['Águas de Março', 'Elis Regina & Tom Jobim'],
      ['Anunciação', 'Alceu Valença'],
      ['La Belle de Jour', 'Alceu Valença'],
      ['Oceano', 'Djavan'],
      ['Você', 'Tim Maia'],
      ['Sozinho', 'Caetano Veloso'],
    ],
  },
  {
    id: 'anos80', name: 'Anos 80', label: '📼 Anos 80', emoji: '📼', c1: '#b5179e', c2: '#3d0a34',
    tracks: [
      ['Billie Jean', 'Michael Jackson'],
      ['Thriller', 'Michael Jackson'],
      ['Like a Prayer', 'Madonna'],
      ['Take On Me', 'a-ha'],
      ['Sweet Dreams (Are Made of This)', 'Eurythmics'],
      ['Girls Just Want to Have Fun', 'Cyndi Lauper'],
      ['I Wanna Dance with Somebody (Who Loves Me)', 'Whitney Houston'],
      ['Everybody Wants to Rule the World', 'Tears for Fears'],
      ['September', 'Earth, Wind & Fire'],
      ['Dancing Queen', 'ABBA'],
    ],
  },
];

/* ---------- helpers ---------- */

function makeCover(emoji, name, c1, c2) {
  return (
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300">' +
        '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
        `<stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>` +
        '</linearGradient></defs>' +
        '<rect width="300" height="300" fill="url(#g)"/>' +
        `<text x="150" y="160" font-size="100" text-anchor="middle">${emoji}</text>` +
        `<text x="150" y="235" font-size="26" font-family="Arial" font-weight="bold" fill="#ffffff" text-anchor="middle">${name.toUpperCase()}</text>` +
        '</svg>'
    )
  );
}

const DEMO_PLAYLISTS = {};
for (const g of GENRES) {
  DEMO_PLAYLISTS[g.id] = {
    id: 'demo-' + g.id,
    genre: g.id,
    name: g.name,
    label: g.label,
    owner: 'Modo Demo',
    total: g.tracks.length,
    cover: makeCover(g.emoji, g.name, g.c1, g.c2),
    demo: true,
    tracks: g.tracks.map(([name, artist], i) => ({
      id: `demo-${g.id}-${i}`,
      name,
      artists: [artist],
      artist,
      durationMs: 30000,
      spotifyPreviewUrl: null,
      cover: null,
    })),
  };
}

const DEMO_GENRES = GENRES.map((g) => ({ id: g.id, label: g.label }));

module.exports = { DEMO_PLAYLISTS, DEMO_PLAYLIST: DEMO_PLAYLISTS.mistura, DEMO_GENRES };
