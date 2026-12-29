# Para o Mestre Modbus, do Grupo LIP

Homenagem interativa em formato Story com medalhão 3D girável em Three.js, feita por todo o Grupo LIP para Alexandre Da Silva Ribeiro (Xandão, Mestre Modbus).

Publicado em `https://mestremodbus.com.br` via GitHub Pages (branch `main`, raiz `/`, com `CNAME` e `.nojekyll`).

## Bibliotecas utilizadas

- **GSAP 3.12** — animações por cena e contagem `1996 → 2026`
- **Three.js 0.169 (WebGL)** — medalhão 3D em `js/trophy3d.js`
- **Canvas-Confetti 1.9** — confete no salve final e nos aplausos
- **html-to-image 1.11** — download do cartão em PNG (`homenagem-mestre-modbus.png`)
- **Lucide Icons** — ícones dos controles
- **Web Audio API** — acordes suaves nas transições (com botão de som)

## Estrutura

- `index.html` — abertura e 7 cenas do Story (com meta tags OpenGraph para WhatsApp)
- `css/styles.css` — visual por cena, polaroids e moldura 9:16 no desktop
- `js/trophy3d.js` — medalhão 3D em Three.js
- `js/app.js` — engine do Story, gestos, som, confete e exportação PNG
- `assets/` — fotos usadas na homenagem
- `CNAME` — domínio personalizado (`mestremodbus.com.br`)
- `.nojekyll` — desativa o processamento Jekyll no GitHub Pages
