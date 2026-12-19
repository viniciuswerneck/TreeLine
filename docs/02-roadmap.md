# TreeLine — Roadmap até paridade SourceTree

Objetivo: paridade de uso diário com SourceTree (Git-only) em 4 fases. Cada fase é instalável como `.deb`.

## Fase 0 — Scaffold (0.1.0) ☑ pronta em 2026-10-03

- [x] Electron + Vite + React + TS rodando no Ubuntu 26.04
- [x] `simple-git` chamando git do sistema
- [x] Abrir repo local, trocar de repo, lista Bookmarks persistida
- [x] Tela nas 4 regiões de `01-visao.md` (toolbar, sidebar, history, details) com dados reais
- [x] `electron-builder`: `.deb` + AppImage

Aceite: `npm run dev` abre repo, `npm run dist` gera `.deb` instalável.

## Fase 1 — MVP uso diário (0.5.0) ☑ pronta em 2026-10-04

Paridade do loop básico do SourceTree.

- [x] History: `log --topo-order` (refs selecionados ou `--all`) com grafo SVG colorido, colunas Message/Date/Author/Hash, **combo de branches** (seleção múltipla com busca incremental + checkbox de remotos, estilo Git Graph), filtro branch atual/all + busca (Ctrl+F) com highlight de seleção, avatares de iniciais
- [x] Working Copy: status, Unstaged/Staged lado a lado, Stage/Unstage por arquivo/hunk/linha + Stage All/Unstage All, Discard por hunk, linha Working Copy no topo do histórico
- [x] Diff unified, Commit (incl. Amend, com guarda anti-commit-vazio e botão desabilitado sem stage, Ctrl+Enter, hint convencional)
- [x] Push/Pull (`--ff-only` padrão; `rebase --autostash`/`merge` por Settings ou pelo botão do toast)/Fetch (`--all --prune`) com toast de progresso/resultado/erro + timeout 120s; Push `--force-with-lease` explícito com confirmação (toolbar botão direito, Remotes)
- [x] Branch: create/checkout/rename/delete a partir de toolbar, sidebar (duplo-clique + menu + ahead/behind/upstream por branch, busca, drop-merge) e dialog próprio (com force-retry se unmerged, preset de ref via menu do grafo)
- [x] Remote manager: add/list/remove/edit-URL, clone por URL, init local, abrir PR no browser (toolbar + sidebar)
- [x] Search local de commits (barra do histórico filtra a lista)
- [x] Extras além do plano: 12 temas (6 light + 6 dark + System, incluindo 2 de alto contraste `hc-light`/`hc-dark`), Settings com identidade do autor (user.name/email), statusbar clicável com staged/unstaged, i18n en/pt/es, menus de botão direito, diff colorido, splash + ícone próprio, paleta `Ctrl+K`, sidebar colapsável (`Ctrl+B`), Blame + File history, Compare entre 2 commits (Ctrl+click)

Aceite: usuário faz clone -> branch -> stage hunk -> commit -> push sem terminal.

Mapeamento Git executado:
`status` (simple-git), `log`, `diff`, `add`, `commit`, `push` (+`--force-with-lease`), `pull --ff-only`, `fetch`, `checkout/switch`, `branch` (+`-vv/-r`), `revert`, `reset`, `blame`, `rebase -i`, `bundle`
Busca de código: `grep --null -n -F/-E` por ref, `for-each-ref`, `branch --show-current`, `log -G` (pickaxe), `name-rev`

## Fase 2 — Operações SourceTree padrão (0.9.0)

- [x] Merge (plain / --no-ff) com preview (commits + arquivos) e abort/continue em conflito
- [x] Resolvedor de conflito básico: lista conflicted no dialog, Continue (commit --no-edit) / Abort
- [x] Stash: create (msg + -u)/apply/pop/drop com confirmação, lista na sidebar + dialog
- [x] Cherry-pick (hash ou commit selecionado), continue/abort; Revert com confirmação (menu do commit)
- [x] Reset via Reflog + Undo (hard-reset com confirmação + backup `git bundle` em `.git/treeline-backups`); Reset direto soft/mixed/hard com confirmação + bundle (ResetDialog, menu do commit)
- [x] Tag create (annotated/lightweight)/push/delete (+ remota opcional), lista na sidebar + dialog (preset de commit via menu do grafo)
- [x] Ahead/behind por branch + upstream (`branch -vv`, set-upstream na sidebar); fetch automático com intervalo por repo + toggle `autoFetchBg` (busca mesmo em segundo plano)
- [x] Stage por linha, Discard por hunk, Blame e History de arquivo (dialogs próprios)
- [x] Submodules: lista recursiva na sidebar + update/init (`submodule update --init --recursive`), validado com sub-submódulo via `git daemon`

Aceite: checklist de 15 ações do SourceTree executadas só na UI sem erro.

## Fase 3 — Avançado (1.0.0 paridade)

O que diferencia o SourceTree para experts.

- [x] Reflog browser + Undo de reset/rebase (via Reflog dialog; backup bundle automático)
- [x] Terminal: abre emulador na pasta do repo (gnome-terminal/kgx/konsole/xfce4/xterm)
- [x] Interactive rebase (base + plano pick/reword/edit/squash/fixup/drop, reorder ↑↓, backup bundle; continue/abort no Rebase dialog)
- [x] Git-flow: Start/Finish Feature, Release, Hotfix (usa `git flow` se instalado, senão convenção `feature/*`)
- [x] LFS: detecta instalado/tracking/padrões, badge e seção na sidebar, dialog com pull/push/track/untrack (operações reais validadas em máquina com `git-lfs`)
- [x] Custom Actions (comandos externos configuráveis, com argumentos, tokens de contexto e saída ANSI colorida, como no SourceTree)
- [x] Terminal integrado abrindo na pasta do repo (drawer xterm + node-pty, expansível, pop-out externo)
- [x] Multi-repo tabs com drag-and-drop e ordem manual persistida

Aceite: teste roteirizado SourceTree -> TreeLine com mesmo repo resulta no mesmo `git log --graph`.

## Fase 4 — Polimento Linux (1.1.0+)

- [~] Flatpak: manifesto + AppStream + screenshots prontos; falta submissão no Flathub (e trocar `--filesystem=host` por FilePortal). `.rpm` no release (electron-builder + `fpm`, sem build-id links) e receita AUR `treeline-git-gui-bin` em `build/aur/PKGBUILD` (+ `scripts/aur-bump.mjs`); publicar no AUR exige conta do mantenedor
- [~] Integração GNOME/KDE: tema claro/escuro e `ssh-agent` existentes; keyring via `libsecret` ainda pendente (hoje herda o `credential.helper` do sistema)
- [~] Auto-update via GitHub Releases (link no About) + crash report opt-in e telemetria off por padrão; instalador de update ainda pendente
- [x] Atalhos (`Ctrl+K` paleta, `Ctrl+B` sidebar, `Ctrl+F` busca de commits, `Ctrl+Shift+F` busca de código, `Ctrl+Enter` commit, `F5` refresh) **remapeáveis** no Settings, com filtro, detecção de conflito e reset por linha
- [x] Integração remota fase 1: abrir PR no browser (GitHub/GitLab/Bitbucket por domínio do remote)

Fora de 1.x: Jira nativo, Hg, AI commit.

## Tabela de paridade (resumo vivo)

| Recurso SourceTree | TreeLine Fase | Status |
|---|---|---|
| Bookmarks/Open/Clone/Init | 0-1 | ☑ (open/list/clone/init + remote manager; tela inicial com Abrir/Clonar/Criar + recentes) |
| Graph + History + Search | 1 | ☑ (estilo SourceTree: branches irmãos em colunas próprias até o pai; paridade GitGraph: dots cheios, split/join, spine-first + steal, datas absolutas em `dd/MM/yyyy HH:mm`, badges por branch, avatares, compare 2 commits, blame/file-history; combo de branches com busca + remotos; virtualização validada com 10.000 commits a 58fps) |
| Stage arquivo/hunk/linha | 1-2 | ☑ (arquivo + all + hunk + linha via `git apply`, discard por hunk; painéis Unstaged/Staged maximizados em 2 linhas com diff embaixo e auto-seleção; untracked mostra a fonte como diff sintético; **filtro de arquivos + multi-seleção** com lote stage/unstage em **um único** comando git) |
| Commit/Amend/Push/Pull/Fetch | 1 | ☑ (opções de commit: signoff por repo, no-verify, autor, vazio; com toast, timeout, pull com modo ff-only/rebase/merge, `--force-with-lease` explícito com confirmação; erro de sync com botões de próximo passo) |
| Branch/Merge/Tag | 1-2 | ☑ (dialogs + sidebar detalhada; revert e reset direto ok; checkout de branch/remota/tag com HEAD marcado; apagar branch remota com lease + backup) |
| Ignorar arquivos (`.gitignore`) | 8.10 | ☑ (menu do arquivo não rastreado: arquivo/extensão/pasta; editor do `.gitignore` da raiz pela paleta) |
| Stash/Cherry-pick/Revert | 2 | ☑ (stash + cherry-pick + revert com confirmação) |
| Conflito Ours/Theirs | 2 | ☑ (ours/theirs por arquivo na conflict-bar + menu; continue/abort) |
| Resolvedor 3 vias (WinMerge/Merge Editor) | 3 | ☑ (3 colunas A|Result|B de altura cheia, toolbar com ▲▼ + contador + seletor A/B/Ambos/Nenhum, toggle da coluna Result, CodeMirror 6, rerere opt-in no Settings; E2E das 5 operações: merge, rebase, cherry-pick, revert, stash) |
| Rebase interativo + Undo | 3 | ☑ (simples + interativo pick/reword/edit/squash/fixup/drop/reorder + undo via reflog com bundle; History/Reflog em abas Reflog/Backups) |
| Git-flow | 3 | ☑ (start/finish feature/release/hotfix, com e sem `git flow`) |
| LFS/Submodules | 2-3 | ☑ (LFS com dialog pull/push/track/untrack + badge; submodules recursivos com update/init) |
| Remote manager | 1 | ☑ (add/list/remove/edit-URL, clone/init, push lease, abrir PR) |
| Custom Actions/Terminal | 3 | ☑ (terminal integrado com node-pty; custom actions com args, tokens de contexto e saída ANSI) |
| Temas claro/escuro | extra | ☑ (12 temas + System, 2 de alto contraste) |
| Erros guiados + onboarding | 0.7 | ☑ (erros do git com próximo passo em todas as operações; toast de sync com botões; verificação do ambiente na tela inicial + aviso de token em texto plano; estados vazios guiados) |
| Settings identidade autor | extra | ☑ (2 colunas: general, identidade, sync, atalhos e **Credentials** via allowlist `libsecret`/`cache` — nunca `store`; altura limitada e responsiva) |
| Paleta de comandos | extra | ☑ (`Ctrl+K`: sync, dialogs, PR, terminal, sidebar, custom actions, abrir repo, atalhos; mostra o atalho de cada comando; busca por palavras em qualquer ordem e sem acento) |
| Busca de código (texto em arquivos) | 0.7 | ☑ (`Ctrl+Shift+F`: busca texto em **todas as branches** — `git grep` por ref agrupado por branch (atual = working tree + `--untracked`), com último commit que alterou o texto (pickaxe `-G` + `name-rev`, mostrando a branch); toggles case/regex/remotes, resultados incrementais, cancelável, clique abre o blame; caps: 40 branches locais + 20 remotes, 1000 hits, 25 paths de histórico) |
| Atalhos remapeáveis | 4 | ☑ (editor no Settings com filtro, conflito e reset por linha; tela de atalhos `Ctrl+/`) |
| Multi-repo em abas | 3 | ☑ (ordem manual + drag-and-drop persistido; menu de botão direito: fechar aba / fechar todas) |
| Fetch automático | 2 | ☑ (intervalo por repo + toggle de segundo plano) |
| Assistente opencode (opcional) | 5 (novo) | ☑ **Fases 1–5 entregues e validadas ao vivo** (CDP). Detecção no main (`src/main/ai/detect.ts`), opt-in (`src/renderer/ai-store.ts`), seção "Assistente" no Settings, badge no StatusBar e banner dispensável. Servidor embutido `opencode serve` em loopback (`src/main/ai/server.ts` + `client.ts` + SSE `treeline:aiEvent` **escopado por diretório** com `watchDirectory`) e painel de chat (`AssistantPanel.tsx`, drawer ao lado do Terminal, `Ctrl+Shift+A`). Ações git-aware propose-only (mensagem de commit, revisão do staged, explicar conflito) com modal (`AiAssistDialog.tsx`, botões no `DetailsPanel`/`ConflictResolver`); Settings liga/desliga/reinicia o servidor e escolhe agente/modelo/auto-approve, gate de permissões por modal. Propose-only: agente default `plan`, nunca escreve no Git. Botão **opencode** na toolbar (ícone `Bot`) e na paleta (`Ctrl+K`) abre a **TUI real** dentro do Terminal integrado (sinal efêmero no `ai-store`, caminho absoluto detectado + **diretório do repo como argumento posicional** `opencode [project]`, v0.6.11, para abrir sempre na pasta do projeto). Testes puras `prompt.test.ts` + `ai.test.ts`; typecheck/lint/build OK; validação ao vivo 9/9 chat + 4/4 ações + 4/4 modal + TUI do opencode, 0 erros JS. |
| Flatpak/AppStream | 4 | ◑ (manifesto, metainfo e screenshots prontos; submissão no Flathub pendente) |
| Aviso de nova versão / auto-update | 0.7 | ☑ (checagem do GitHub ao abrir, desligável; Atualizar baixa o `.deb`, confere sha256 e instala via `pkexec`; Ignorar esta versão; Reiniciar agora) |
| CI de release | 4 | ☑ (typecheck + Vitest + build + `.deb`/AppImage/`.rpm` + GitHub Release em tag `v*`; receita AUR em `build/aur/`) |
| Pacote/binário sem colisão | 4 | ☑ (`treeline-git-gui` no `.deb`, `/usr/bin` e Flatpak; `TreeLine` segue como nome de exibição) |
| Hardening (segurança/estado/a11y) | 4 | ◐ revisão em `07-plano-de-acao.md` (10 partes); Partes 1–5 concluídas (avisos, segurança interna, estabilidade, feedback e a11y `5a05739`); Parte 6 quase pronta (6.1 paleta i18n; falta 6.7 chaves mortas); Parte 10 parcial — **10.1–10.5 e 10.7 concluídos** (`main/index.ts` = **202 linhas** de bootstrap sobre `src/main/git/*` + `src/main/app/*`; guardrail `check:structure` = `madge --circular` sem ciclos + teto 800 linhas/arquivo com ratchet), **10.6 concluído em 2026-11-30** (`store.ts` = 390 linhas + 7 slices; ratchet sem exceções). Próximo: concluir 6.7 (chaves mortas). Conveniências P1/P2 do plano de uso diário concluídas em 2026-10-09 (lote stage/unstage, refresh leve, splash 900ms, geometria de janela em `window-state.ts`, credencial via allowlist `libsecret`/`cache`, filtro + multi-seleção de arquivos, backup antes de rebase; `treeline:confirm` morto removido) — coluna "Feito" do plano auditada em 2026-10-08 (27 itens `[x]` devolvidos a `[ ]`). **Pente-fino de bugs 2026-10-09** (3 varreduras paralelas + confirmação direta; 16 correções): commit detail com múltiplos arquivos, "Manter" credencial como no-op (era `''` e apagava todos), `refresh` sem `loading` preso, cancelSync marca `cancelled`, unstage com fallback unborn, parser numstat com rename (`parseNumstatZ` em `src/main/git/parsers.ts`), GIT_ASKPASS só no processo do clone, conflito de submódulo no resolvedor (kind `submodule`), guardas de repo em ~12 call sites do store, marcas de batch só do próprio grupo, backup de patch no discard de hunk, watcher com worktree linkada, identidade do terminal no restart, ~12 strings/aria no i18n, timer do splash limpo. Validação: typecheck, Vitest **102/102** (9 arquivos), CDP ao vivo 0 erros + `getCommitDetail` real com 5 arquivos. Seções colapsáveis da sidebar agora persistem abre/fecha em localStorage (`treeline-side-sections`). **Linha de confiabilidade/qualidade 2026-10-12**: suíte Vitest **140/140** (harness consertado; 3 arquivos que nunca rodavam agora executam), cobertura com piso no CI (`70/70/70/50`), ESLint 9 flat config (0 erros), `check:structure` (madge sem ciclos + teto 800 linhas), `simple-git` 3.30→4.0.2 (GHSA-v5rq-49vh-5v5c) via wrapper central `src/main/git/git.ts`, CI/release com `npm audit --omit=dev --audit-level=high`+lint+structure+coverage+`SHA256SUMS`, dependabot (npm+actions), `CHANGELOG.md`, versão com fonte única (`getVersion`) e governança (`CONTRIBUTING.md`, `SECURITY.md`, issue/PR templates, CODEOWNERS) |

Legenda: ☐TODO / ◐parcial / ☑pronto / ◑em andamento. Atualizar por release.
