# Para o Mestre Modbus, do Grupo LIP

Homenagem interativa em formato Story, feita por todo o Grupo LIP para Alexandre Da Silva Ribeiro (Xandão, Mestre Modbus).

Publicado em `https://mestremodbus.com.br` via GitHub Pages (branch `main`, raiz `/`, com `CNAME` e `.nojekyll`). HTML, CSS e JavaScript puros, sem build.

## As 11 cenas

| # | Cena | Passos |
|---|---|---|
| 1 | O chamado | 1 |
| 2 | Alexandre “Xandão” Ribeiro | 1 |
| 3 | 30 anos de estrada | 1 |
| 4 | Professor de muitos de nós | 1 |
| 5 | Saudade da Orlando Gomes | 1 |
| 6 | Depoimentos do Grupo LIP | 4 |
| 7 | A galera | 2 |
| 8 | Isa, Flávia e Fernanda | 2 |
| 9 | Medalhão 3D | 1 (avanço por botão) |
| 10 | Recado final e cartão | 1 (manual) |
| 11 | Essa é pra você (vídeo) | 1 (manual) |

Toque avança o passo e depois a cena; o lado esquerdo volta; arrastar também navega; segurar pausa. No teclado: setas e Espaço.

A configuração das cenas (ordem, passos, durações, cor, volume da música, ponto de salto da música e tipo de transição) fica em `CHAPTERS`, no início de `js/app.js`. Ao criar ou reordenar cenas, altere essa lista e o `data-chapter` correspondente no `index.html`.

## Áudio

Trilha: **Samba1, de Mecka Vieira (Pixabay)**, em `assets/samba1.mp3`, sob a [Licença de Conteúdo Pixabay](https://pixabay.com/service/license-summary/). O arquivo foi derivado do original: final silencioso removido, ganho de −1,8 dB (pico real de −1,2 dBTP) e MP3 a 96 kbps, sem compressão de dinâmica.

- Começa no toque em “Abrir homenagem” e só é baixada a partir dali.
- O volume muda por cena com `GainNode` (o iOS ignora `audio.volume`).
- Saltos com fusão: na primeira entrada (até “Rever”), o medalhão leva a música a 1:48 e o recado a 1:58, para a frente ou para trás, se ela estiver fora da janela de 3 s antes a 6 s depois do ponto.
- Repetição: em 2:40 há uma fusão de 3 s de volta para 0:29,5.
- Pausa, segurar, botão de som e aba oculta pausam a trilha.

Na última cena, o vídeo “A Amizade” (Fundo de Quintal, canal oficial) é incorporado do YouTube (`youtube-nocookie.com`), só carregado ao entrar na cena, sem autoplay. O YouTube recusa esse vídeo quando a página é aberta por `127.0.0.1` (erro 150); para testar localmente use `http://localhost`.

## Estrutura

- `index.html`: abertura e 11 cenas (com meta tags OpenGraph)
- `css/styles.css`: visual por cena, celular deitado e moldura no desktop
- `js/app.js`: configuração das cenas, navegação, animações, vídeo, cartão PNG
- `js/audio.js`: trilha (fusões, volumes, repetição)
- `js/trophy3d.js`: medalhão 3D, carregado sob demanda
- `assets/`: fotos e trilha
- `vendor/`: cópias fixas das bibliotecas e fontes, com licenças

## Bibliotecas e fontes (em `vendor/`)

| Item | Versão | Licença |
|---|---|---|
| Three.js | 0.169.0 | MIT |
| canvas-confetti | 1.9.3 | ISC |
| html-to-image | 1.11.11 | MIT |
| Ícones Lucide (SVG embutidos no HTML) | 0.468.0 | ISC |
| Fraunces, DM Sans, JetBrains Mono (subconjunto latino) | Google Fonts | OFL 1.1 |

A página não tem backend nem grava dados no navegador do convidado. O único serviço externo é o YouTube, na última cena, que segue as políticas dele.

## Rodar localmente

Use um servidor estático com suporte a `Range` (para a música poder saltar), por exemplo `npx serve`, e abra por `localhost`.
