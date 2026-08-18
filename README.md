# 🎵 Qual é a Música?

Jogo de adivinhar músicas ouvindo **trechinhos de 1, 5 ou 10 segundos**, sorteado de uma
playlist do Spotify. Você escolhe **a playlist ou o gênero**, o jogo toca um pedaço
aleatório da música e você precisa acertar o nome — com autocomplete, pontuação,
sequências (streaks) e a capa do álbum revelada no final de cada rodada.

## Como funciona

```
[link da playlist ou gênero] → Backend → API do Spotify (dados da playlist)
                                       → API do iTunes (preview de 30s + capa) ← na hora de cada rodada
[front] → <audio> HTML5: currentTime pula para um ponto aleatório do preview
                      e um setTimeout pausa depois de 1/5/10s
```

O backend existe só para **esconder as credenciais** do Spotify (o client secret nunca
vai para o navegador) e fazer o matching faixa → preview.

## Como jogar só com as músicas que você quer

1. No Spotify, **crie uma playlist** e adicione só as músicas que você quiser.
2. Abra a playlist, clique em **⋯ → Compartilhar → Copiar link da playlist**.
3. Cole o link na tela inicial do jogo e clique em **Carregar**. Pronto!

Ou use o **seletor de gênero** (Sertanejo, Funk, Pagode, Rock, Pop, MPB, Samba,
Anos 80…): no modo demo os gêneros usam playlists embutidas; com credenciais, o jogo
sorteia playlists populares do próprio Spotify para o gênero escolhido.

## Requisitos

- **Node.js 18+** (usa `fetch` nativo, sem outras dependências além do Express)

## Rodando

```bash
npm install
cp .env.example .env   # preencha SPOTIFY_CLIENT_ID e SPOTIFY_CLIENT_SECRET (passo a passo abaixo)
npm start              # abre http://localhost:3000
```

**Sem credenciais?** O servidor entra em **modo demo**, com uma playlist embutida de
clássicos (internacionais + brasileiros) — dá para jogar e testar tudo na hora.

## Passo a passo: credenciais do Spotify (Fase 1 do plano)

1. Acesse <https://developer.spotify.com/dashboard> e faça login.
2. Clique em **Create app**.
   - **App name**: qualquer um (ex.: `qual-e-a-musica`)
   - **Redirect URI**: pode deixar vazio (o jogo usa *client credentials*, sem login do usuário)
   - Marque a caixa de termos e crie.
3. Na página do app, clique em **Settings** e copie o **Client ID** e o **Client Secret**.
4. Cole no `.env`:

   ```
   SPOTIFY_CLIENT_ID=seu_client_id_aqui
   SPOTIFY_CLIENT_SECRET=seu_client_secret_aqui
   ```

5. Reinicie o servidor. Pronto — cole o link de qualquer playlist **pública**
   (`⋯ → Compartilhar → Copiar link da playlist`) e jogue.

> ⚠️ O fluxo atual cobre playlists **públicas**. Para importar as **suas** playlists
> (incluindo privadas), o próximo passo é o OAuth com *Authorization Code + PKCE* —
> veja o roadmap abaixo.

## Endpoints da API

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/config` | Informa se o servidor está em modo demo + lista de gêneros disponíveis |
| `GET` | `/api/demo?genre={g}` | Playlist embutida do modo demo (por gênero: `mistura`, `sertanejo`, `pop`, `rock`, `funk`, `pagode`, `samba`, `mpb`, `anos80`) |
| `POST` | `/api/playlist` | `{ "url": "..." }` → metadados + faixas da playlist |
| `POST` | `/api/genre` | `{ "genre": "funk" }` → sorteia uma playlist popular do gênero no Spotify (requer credenciais) |
| `GET` | `/api/preview?track=...&artist=...&spotifyUrl=...` | Matching iTunes → `{ previewUrl, artworkUrl, source }` |
| `GET` | `/api/health` | Health check |

## Script de matching (Fase 2)

Testar o matching faixa → iTunes por linha de comando:

```bash
node scripts/match.js "Bohemian Rhapsody" "Queen"
node scripts/match.js "Bohemian Rhapsody" "Queen" "https://p.scdn.co/mp3-preview/xxxx"
```

O terceiro argumento (opcional) é o `preview_url` nativo do Spotify, usado como fallback
quando o iTunes não tem a faixa (o jogo faz isso automaticamente via `/api/preview`).

## Estrutura do projeto

```
qual-e-a-musica/
├── server.js          # Express: rotas da API + arquivos estáticos
├── src/
│   ├── spotify.js     # token (client credentials) + busca da playlist
│   ├── itunes.js      # matching faixa → preview do iTunes (com cache)
│   └── demo.js        # playlists embutidas por gênero (modo demo)
├── public/
│   ├── index.html     # telas do jogo
│   ├── style.css      # tema escuro + animações
│   └── app.js         # lógica do jogo (HTML/JS puro, sem build)
├── scripts/match.js   # CLI de matching faixa → iTunes
└── .env.example
```

## Regras de pontuação

| Dificuldade | Trecho | Pontos base |
|---|---|---|
| Fácil | 10s | 100 |
| Médio | 5s | 150 |
| Difícil | 1s | 300 |

Bônus de sequência: **+10% por acerto consecutivo** (máximo 2×). Pular ou errar zera a
sequência. Recordes ficam salvos no navegador (localStorage).

## Subindo o projeto para o GitHub

### Pré-requisitos

1. Uma conta em <https://github.com> (é grátis).
2. **Git** instalado no PC — baixe em <https://git-scm.com>. No Windows, aceite as
   opções padrão (inclui o Git Bash e o Git Credential Manager, que cuida do login).
   Teste com `git --version`.

### 1. Criar o repositório (vazio) no GitHub

1. Acesse <https://github.com/new>.
2. **Repository name**: `qual-e-a-musica` (ou outro nome).
3. Escolha **Public** ou **Private** — tanto faz; o `.env` com suas credenciais
   **nunca** vai para o repositório (está no `.gitignore`).
4. **Não** marque "Add a README file" (o projeto já tem o seu).
5. Clique em **Create repository**.

### 2. Enviar o projeto

Abra o terminal (Windows: Git Bash ou PowerShell) **dentro da pasta do projeto** e rode:

```bash
git init
git add .
git commit -m "Primeira versão: Qual é a Música?"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/qual-e-a-musica.git
git push -u origin main
```

> Troque `SEU_USUARIO` pelo seu nome de usuário do GitHub (o comando `git remote add`
> aparece pronto na página do repositório, no bloco "…or push an existing repository
> from the command line").

Na primeira vez, o Git abre o navegador para você fazer login no GitHub (feito pelo
Git Credential Manager). Se pedir senha e der erro, o GitHub exige um **token**:
*Settings → Developer settings → Personal access tokens → Tokens (classic)* → gere um
com escopo `repo` e use-o no lugar da senha.

### Alternativa sem terminal: GitHub Desktop

1. Instale o <https://desktop.github.com> e faça login com sua conta.
2. **File → Add local repository** → escolha a pasta do projeto.
3. Escreva a mensagem do commit ("Primeira versão") e clique em **Commit to main**.
4. Clique em **Publish repository** — ele cria o repositório no GitHub para você.

### Atualizando depois de mudanças

```bash
git add .
git commit -m "descreva o que mudou"
git push
```

(No GitHub Desktop: commit + botão "Push origin".)

## Conformidade & atribuições

- **Áudio**: os trechos de 30s vêm do CDN do iTunes/Apple Music via streaming — o jogo
  **não baixa, guarda nem redistribui** nenhum arquivo de áudio.
- **Atribuição**: o rodapé credita os previews ("fornecidos por cortesia do iTunes /
  Apple Music") e os metadados (Spotify), como pedem os termos das duas APIs.
- **Promoção da faixa**: ao revelar cada música, o jogo mostra botões **Ouvir no Spotify**
  e **Ouvir no Apple Music** com o link direto da faixa (requisito dos termos de uso de
  ambos os serviços).
- **Uso não comercial**: projeto pessoal. Para monetizar (anúncios, assinatura, venda),
  seria necessário licenciamento próprio e aprovação dos serviços — consulte um advogado.

## Deploy gratuito (Render)

O jeito mais fácil de deixar o jogo online, com link público pra jogar de qualquer
lugar e mandar pros amigos. **Não precisa cartão de crédito.**

O repositório já inclui um `render.yaml` (blueprint): o Render lê esse arquivo e
configura o serviço sozinho — você só confirma.

### Passo a passo

1. **Suba o projeto pro GitHub** (seção anterior).
2. Crie uma conta grátis em <https://render.com> (dá pra entrar com a conta do GitHub).
3. No painel: **New → Blueprint** → conecte seu GitHub → escolha o repositório
   `qual-e-a-musica` → **Apply**.
4. O Render detecta o `render.yaml` e cria o serviço. As duas variáveis
   (`SPOTIFY_CLIENT_ID` / `SPOTIFY_CLIENT_SECRET`) podem ficar **em branco** — o jogo
   sobe em modo demo.
5. Aguarde ~2–3 minutos o primeiro deploy. Quando aparecer "Live", abra a URL
   (`https://qual-e-a-musica.onrender.com` ou similar) e jogue! 🎉

### (Opcional) Habilitar playlists do Spotify no site

Dashboard do Render → seu serviço → **Environment** → preencha
`SPOTIFY_CLIENT_ID` e `SPOTIFY_CLIENT_SECRET` → **Save Changes** (o Render refaz o
deploy sozinho). Pronto: o site passa a aceitar links de playlists.

### Alternativa sem blueprint

New → **Web Service** → escolha o repositório → nome `qual-e-a-musica` →
**Build command**: `npm install` → **Start command**: `npm start` → plano **Free** →
**Deploy Web Service**. Mesmo resultado, só que manual.

### Avisos do plano grátis

- O Render **suspende** o serviço depois de ~15 minutos sem visitas; a primeira visita
  depois disso demora 30–60s para "acordar". É normal.
- Sem credenciais, o site roda em modo demo (gêneros embutidos). Para playlists reais,
  preencha as env vars (passo acima).
- Outras opções: **Railway** (hoje exige cartão mesmo no trial), **Fly.io** (mais
  técnico), **Vercel/Netlify** (não funcionam: são só para front-end estático, e este
  jogo precisa do servidor Node).

## Roadmap / próximos passos

- [ ] **OAuth (Authorization Code + PKCE)** para importar as playlists do usuário, inclusive privadas
- [ ] Ranking global (ex.: Supabase/Firebase) — hoje os recordes são locais
- [ ] Modo "artista" e modo "capa do álbum" como pistas
- [ ] Migrar o front para React, se o jogo crescer
- [ ] Deploy (Render/Railway/Fly) — só subir o servidor com as env vars configuradas
