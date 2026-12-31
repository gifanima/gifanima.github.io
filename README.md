# gifanima — Site oficial

Site de distribuição do **gifanima v2.10.0** (GIFs animados transparentes na tela) para **Windows** e **Linux**.

## Estrutura

- `index.html`, `styles.css`, `app.js` — página estática (HTML/CSS/JS puro, sem build)
- `assets/` — mascote transparente, favicon, sprites da prévia interativa e capturas reais do app
- `downloads/` — binários locais (`gifanima.exe` e `gifanima-x86_64.AppImage`)

## Publicar no GitHub Pages

1. Crie um repositório público no GitHub (ex.: `gifanima-site`).
2. Envie todo o conteúdo desta pasta para a branch `main`.
3. No repositório, acesse **Settings → Pages → Source: Deploy from a branch → `main` / `(root)`** e salve.
4. O arquivo `.nojekyll` garante que os arquivos estáticos e downloads sejam servidos diretamente.
