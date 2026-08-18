'use strict';
/* ============================================================================
 * Valida candidatas sertanejas contra o iTunes e gera src/sertanejo-tracks.js
 * contendo SOMENTE as faixas com preview disponível.
 * Uso: node scripts/sertanejo-validate.js
 * ========================================================================== */

const CANDIDATES = [
  /* --- já existentes no demo (11) --- */
  ['Evidências', 'Chitãozinho & Xororó'],
  ['Chora, Me Liga', 'João Bosco & Vinícius'],
  ['Borboletas', 'Victor & Leo'],
  ['Fui Fiel', 'Gusttavo Lima'],
  ['Balada', 'Gusttavo Lima'],
  ['Ai Se Eu Te Pego', 'Michel Teló'],
  ['Meteoro', 'Luan Santana'],
  ['Amar Não É Pecado', 'Luan Santana'],
  ['Infiel', 'Marília Mendonça'],
  ['Eu Sei de Cor', 'Marília Mendonça'],
  ['De Quem É a Culpa', 'Marília Mendonça'],

  /* --- clássicos raiz / anos 90 --- */
  ['Fio de Cabelo', 'Chitãozinho & Xororó'],
  ['No Rancho Fundo', 'Chitãozinho & Xororó'],
  ['Página de Amigos', 'Chitãozinho & Xororó'],
  ['Galopeira', 'Chitãozinho & Xororó'],
  ['Saudade de Minha Terra', 'Chitãozinho & Xororó'],
  ['Página Virada', 'Chitãozinho & Xororó'],
  ['Sinônimos', 'Chitãozinho & Xororó'],
  ['Pense em Mim', 'Leandro & Leonardo'],
  ['Não Aprendi Dizer Adeus', 'Leandro & Leonardo'],
  ['Um Sonhador', 'Leandro & Leonardo'],
  ['Entre Tapas e Beijos', 'Leandro & Leonardo'],
  ['É o Amor', 'Zezé Di Camargo & Luciano'],
  ['No Dia em Que Eu Saí de Casa', 'Zezé Di Camargo & Luciano'],
  ['Pão de Mel', 'Zezé Di Camargo & Luciano'],
  ['Dois Corações e Uma História', 'Zezé Di Camargo & Luciano'],
  ['Você Vai Ver', 'Zezé Di Camargo & Luciano'],
  ['Boate Azul', 'Bruno & Marrone'],
  ['Dormi na Praça', 'Bruno & Marrone'],
  ['Choram as Rosas', 'Bruno & Marrone'],
  ['Por Um Minuto', 'Bruno & Marrone'],
  ['Tocando em Frente', 'Almir Sater'],

  /* --- Jorge & Mateus --- */
  ['Pode Chorar', 'Jorge & Mateus'],
  ['Amo Noite e Dia', 'Jorge & Mateus'],
  ['Flor', 'Jorge & Mateus'],
  ['Voa Beija-Flor', 'Jorge & Mateus'],
  ['Duas Metades', 'Jorge & Mateus'],
  ['Os Anjos Cantam', 'Jorge & Mateus'],
  ['Sosseguei', 'Jorge & Mateus'],
  ['Propaganda', 'Jorge & Mateus'],
  ['Terra Sem CEP', 'Jorge & Mateus'],
  ['Contrato', 'Jorge & Mateus'],

  /* --- Victor & Leo --- */
  ['Fada', 'Victor & Leo'],
  ['Vida Boa', 'Victor & Leo'],
  ['Tem Que Ser Você', 'Victor & Leo'],
  ['Nada Normal', 'Victor & Leo'],

  /* --- sertanejo universitário --- */
  ['Fugidinha', 'Michel Teló'],
  ['Apelido Carinhoso', 'Gusttavo Lima'],
  ['Homem de Família', 'Gusttavo Lima'],
  ['Cor de Ouro', 'Gusttavo Lima'],
  ['Escreve Aí', 'Luan Santana'],
  ['Você de Mim Não Sai', 'Luan Santana'],
  ['Te Esperando', 'Luan Santana'],
  ['Chuva de Arroz', 'Luan Santana'],
  ['Acordando o Prédio', 'Luan Santana'],
  ['Cuida Bem Dela', 'Henrique & Juliano'],
  ['Flor e o Beija-Flor', 'Henrique & Juliano'],
  ['Liberdade Provisória', 'Henrique & Juliano'],
  ['Quem Pegou, Pegou', 'Henrique & Juliano'],
  ['Aquela Pessoa', 'Henrique & Juliano'],
  ['Arranhão', 'Henrique & Juliano'],
  ['Supera', 'Marília Mendonça'],
  ['Todo Mundo Vai Sofrer', 'Marília Mendonça'],
  ['Troca de Calçada', 'Marília Mendonça'],
  ['Bebi Liguei', 'Marília Mendonça'],
  ['Amante Não Tem Lar', 'Marília Mendonça'],
  ['Ciumeira', 'Marília Mendonça'],
  ['Apaixonadinha', 'Marília Mendonça'],
  ['A Culpa É Nossa', 'Marília Mendonça'],
  ['Leão', 'Marília Mendonça'],
  ['Largado às Traças', 'Zé Neto & Cristiano'],
  ['Notificação Preferida', 'Zé Neto & Cristiano'],
  ['S de Saudade', 'Zé Neto & Cristiano'],
  ['Você Beberia ou Não Beberia', 'Zé Neto & Cristiano'],
  ['Barulho do Foguete', 'Zé Neto & Cristiano'],
  ['Loka', 'Simone & Simaria'],
  ['Meu Violão e o Nosso Cachorro', 'Simone & Simaria'],
  ['Regime Fechado', 'Simone & Simaria'],
  ['126 Cabides', 'Simone & Simaria'],
  ['Que Sorte a Nossa', 'Matheus & Kauan'],
  ['Ao Vivo e a Cores', 'Matheus & Kauan'],
  ['Te Assumi Pro Brasil', 'Matheus & Kauan'],
  ['Domingo de Manhã', 'Marcos & Belutti'],
  ['Aquele 1%', 'Marcos & Belutti'],
  ['Romântico Anônimo', 'Marcos & Belutti'],
  ['Medo Bobo', 'Maiara & Maraisa'],
  ['10%', 'Maiara & Maraisa'],
  ['Sorte Que Cê Beija Bem', 'Maiara & Maraisa'],
  ['Bengala e Crochê', 'Maiara & Maraisa'],
  ['50 Reais', 'Naiara Azevedo'],
  ['Você Mudou', 'Cristiano Araújo'],
  ['Maus Bocados', 'Cristiano Araújo'],
  ['Cê Que Sabe', 'Cristiano Araújo'],
  ['É com Ela que Eu Estou', 'Cristiano Araújo'],
  ['Farra, Pinga e Foguete', 'Bruno & Barretto'],
  ['Mal Feito', 'Hugo & Guilherme'],
  ['Água nos Zói', 'Clayton & Romário'],
  ['Suíte 14', 'Henrique & Diego'],
  ['Eu Quero Tchu, Eu Quero Tcha', 'João Lucas & Marcelo'],
  ['Nosso Quadro', 'Ana Castela'],
];

const fs = require('fs');
const path = require('path');
const { matchPreview } = require('../src/itunes');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  console.log(`Validando ${CANDIDATES.length} faixas sertanejas no iTunes (ritmo ~18 req/min)...`);
  const status = new Map();

  /* passada principal: lotes de 3 em paralelo + pausa para respeitar o limite */
  for (let i = 0; i < CANDIDATES.length; i += 3) {
    const chunk = CANDIDATES.slice(i, i + 3);
    await Promise.all(
      chunk.map(async ([n, a]) => {
        const k = `${n}||${a}`;
        try {
          const r = await matchPreview(n, a, null);
          status.set(k, !!(r && r.previewUrl));
        } catch {
          status.set(k, false);
        }
      })
    );
    if (i + 3 < CANDIDATES.length) {
      await sleep(10000);
      process.stdout.write(`  ${Math.min(i + 3, CANDIDATES.length)}/${CANDIDATES.length}\n`);
    }
  }

  /* retenta falhas com mais calma */
  const fails = CANDIDATES.filter(([n, a]) => !status.get(`${n}||${a}`));
  if (fails.length) {
    console.log(`  Retentando ${fails.length} falhas…`);
    for (const [n, a] of fails) {
      try {
        const r = await matchPreview(n, a, null);
        status.set(`${n}||${a}`, !!(r && r.previewUrl));
      } catch { /* mantém false */ }
      await sleep(4000);
    }
  }

  const pass = CANDIDATES.filter(([n, a]) => status.get(`${n}||${a}`));
  const fail = CANDIDATES.filter(([n, a]) => !status.get(`${n}||${a}`));

  console.log(`\n=== RESULTADO ===`);
  console.log(`✅ ${pass.length}/${CANDIDATES.length} com preview`);
  if (fail.length) {
    console.log('❌ Sem preview (ficaram de fora):');
    for (const [n, a] of fail) console.log(`   - ${n} — ${a}`);
  }

  const content =
    "'use strict';\n" +
    '/* Faixas sertanejas do modo demo — validadas contra o iTunes.\n' +
    ` * Gerado por scripts/sertanejo-validate.js em ${new Date().toISOString()}.\n` +
    ' * Contém somente faixas com preview disponível no iTunes. */\n' +
    'module.exports = [\n' +
    pass.map(([n, a]) => `  [${JSON.stringify(n)}, ${JSON.stringify(a)}],`).join('\n') +
    '\n];\n';

  const out = path.join(__dirname, '..', 'src', 'sertanejo-tracks.js');
  fs.writeFileSync(out, content);
  console.log(`📄 src/sertanejo-tracks.js gerado com ${pass.length} faixas.`);
})().catch((e) => {
  console.error('Erro:', e);
  process.exit(1);
});
