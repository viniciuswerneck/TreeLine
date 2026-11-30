# TreeLine — Git GUI para Linux

[English](README.md) | **Português** | [Español](README.es.md)

**TreeLine é um cliente Git visual (Git GUI) para Linux**: um app para Ubuntu/Debian com o fluxo familiar de quem vem das GUIs Git clássicas de desktop (Windows/Mac). Se você procurava uma *Git GUI para Linux* ou um *Git client para Linux* — é isso aqui.

![Linux](https://img.shields.io/badge/platform-Ubuntu%2FDebian-blue) ![Electron](https://img.shields.io/badge/Electron-44-47848F) ![Status](https://img.shields.io/badge/status-0.6.16-green)

> Implementação 100% original — projeto independente. Segue o fluxo das GUIs Git clássicas de desktop, sem copiar marca, ícones ou textos.

## Uma Git GUI clássica para Linux

As GUIs Git clássicas de desktop não têm versão oficial para Linux. O TreeLine preenche essa lacuna:

| Quem usa GUI Git clássica | No TreeLine |
|---|---|
| Toolbar Commit, Push, Pull, Fetch, Branch, Merge, Stash, Tag | Mesma ordem, mesmos nomes, ícones próprios |
| Sidebar com bookmarks, branches, remotes, stashes | Igual, com badges ahead/behind |
| Grafo de commits + file status + diff | Grafo colorido, stage por arquivo/hunk/linha, diff unified/lado a lado |
| Credenciais e SSH | Reaproveita credential helper e ssh-agent do sistema |

Outras alternativas que as pessoas comparam: GitKraken, GitHub Desktop (sem versão Linux oficial), Sublime Merge, Gitg, Git Cola. O TreeLine foca em **o mesmo fluxo de uso das GUIs Git clássicas** e em ser leve de instalar (`.deb`/AppImage).

## Recursos

- **4 regiões**: toolbar, sidebar (Bookmarks, Workspace, Branches, Remotes, Tags, Stashes), histórico com grafo e painel File Status + diff (Unstaged e Staged maximizam juntos, lado a lado)
- **Grafo de commits colorido**: lanes coloridas, curvas de merge, badges por tipo de ref, datas absolutas, avatares, combo de branches com busca e remotos opcionais, comparar 2 commits (Ctrl+click)
- **Fluxo completo**: Stage/Unstage (por arquivo, hunk e linha + Stage All), diff lado a lado com setas por bloco, Commit com Amend (Ctrl+Enter), **Push (`--force-with-lease` sob demanda) / Pull (`--ff-only`) / Fetch** com toast de progresso
- **Busca de commits**, filtro por branch atual, clique no commit mostra arquivos + diff, Blame e histórico de arquivo
- **Branch/Merge/Stash/Tag/Rebase (simples + interativo)/Cherry-Pick/Revert/Reset/Git-flow/Reflog+Undo** com backup bundle antes de destrutivos
- **Resolvedor de conflito 3 vias**: colunas A | Resultado | B em tela cheia (estilo WinMerge) com editores CodeMirror, escolha da região em 1 clique (A/B/ambos/nenhum), **rerere** opcional e Continue/Abort para merge, rebase, cherry-pick, revert e stash
- **Botão direito** com menus em tudo, paleta de comandos `Ctrl+K`, sidebar colapsável (`Ctrl+B`), terminal integrado, statusbar clicável
- **10 temas** (5 claros + 5 escuros + System) e **Settings** com identidade do autor (nome/email)
- **3 idiomas**: English, Português e Español (detecta o sistema, troca no Settings)
- Sempre via **git do sistema** (hooks, LFS, flow e credential helpers funcionam igual ao terminal)

## Instalar no Ubuntu/Debian

Baixe o `.deb` ou o `.AppImage` na página de **Releases** e instale:

```bash
sudo apt install ./treeline-git-gui_0.7.0_amd64.deb
```

Requisito: `git >= 2.40`. Opcional: `git-lfs`, `git-flow`.

### Fedora / openSUSE (`.rpm`)

```bash
sudo dnf install ./treeline-git-gui-0.7.0.x86_64.rpm
```

### Arch Linux (AUR)

A receita `treeline-git-gui-bin` fica em [`build/aur/PKGBUILD`](build/aur/PKGBUILD) (reempacota o `.deb` oficial):

```bash
cd build/aur && makepkg -si
```

## Desenvolver

```bash
npm install
npm run dev        # Vite + Electron com hot reload
npm run typecheck  # tsc (node + web)
npm run build      # só compila
npm run dist       # .deb + AppImage em dist/
npm test           # Vitest (motor do grafo + parsers)
npm run test:ui    # harness Playwright via CDP (app precisa rodar com --remote-debugging-port=9222)
npm run test:ui:new # harness CDP extra (LFS, abas, atalhos, fluxos E2E)
```

Para rodar o binário local sem instalar:

```bash
./dist/linux-unpacked/treeline-git-gui --no-sandbox
```

## Estrutura

```
src/
  main/       # Electron/Node: git via CLI, IPC, bookmarks, splash
  preload/    # bridge segura (contextIsolation on)
  renderer/   # React + zustand: Toolbar/Sidebar/HistoryGraph/DetailsPanel/StatusBar/SyncToast/SettingsDialog
  shared/     # tipos do IPC
docs/         # visão, roadmap, arquitetura, ADRs, estado, design system
manual/       # manual do usuário em pt-BR, com prints (Git para iniciantes)
```

Documentação de produto e decisões em [`docs/`](docs/).
Manual do usuário (Git explicado do zero, com prints) em [`manual/`](manual/).

## Status / Roadmap (resumo)

- **0.5.0** — stage por hunk/linha, diff split, revert/reset, `--force-with-lease`, blame/compare, paleta de comandos
- **0.6.0 – 0.6.2** — watcher + fetch automático, LFS, submodules recursivos, custom actions, abas com drag, atalhos remapeáveis, Flatpak/CI, virtualização com 10k commits, Settings em 2 colunas
- **0.6.3** — pacote e binário renomeados para `treeline-git-gui` (sem colisão com o pacote `treeline` do Ubuntu)
- **0.6.10** — resolvedor de conflito 3 vias com rerere, Unstaged/Staged maximizando juntos, combo de branches com busca + remotos no history
- **0.6.11** — a TUI do opencode abre na pasta do projeto (repo passado como argumento posicional)
- **Próximo** — submissão no Flathub, `libsecret`/GNOME Keyring, auto-update, `--rpm`/AUR

Detalhe e notas de paridade em [`docs/02-roadmap.md`](docs/02-roadmap.md).

## Perguntas frequentes

**O TreeLine substitui uma GUI Git clássica?**
Sim — é um app independente com fluxo parecido. As GUIs Git clássicas (Windows/Mac) não têm versão oficial para Linux.

**Funciona em qual distro?**
Ubuntu/Debian primeiro (`.deb` + AppImage). Flatpak e outras distros entram no roadmap.

**Meus dados saem da máquina?**
Não. Sem telemetria por padrão; credenciais ficam no credential helper do seu sistema.

## Licença

MIT — ver [`LICENSE`](LICENSE). Open source: pode usar, modificar e distribuir,
desde que mantidos os créditos (aviso de copyright da Werneck Lab).

## Contribuindo

Pull requests são bem-vindos. Ao contribuir, mantenha o aviso de copyright
MIT em `LICENSE` e não inclua assets de terceiros com licença incompatível
(nada copiado de outros produtos de Git GUI: ícones e textos devem ser originais).

---
*Desenvolvido por **Werneck Lab** — TreeLine: onde o labirinto do Git vira um caminho reto.*
