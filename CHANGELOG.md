# Changelog

Todas as mudanças relevantes do TreeLine. Formato baseado em
[Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e
[Versionamento Semântico](https://semver.org/lang/pt-BR/).

A fonte única da versão é o `version` do `package.json`; o runtime expõe esse
valor via `app.getVersion()`. O workflow `release.yml` recusa tag `vX.Y.Z` que
não case com o `package.json`.

## [Unreleased]

### Added

- **Apagar branch remota**: botão direito na branch remota → "Apagar do
  remoto…", com confirmação e backup `git bundle`. Usa `--force-with-lease`: se
  o remoto tem commits ainda não baixados, nada é apagado e o app pede um
  Fetch. A branch padrão do remoto não oferece a opção; a local é mantida.
- **Editar `.gitignore`**: botão direito em arquivo não rastreado ignora o
  arquivo, a extensão ou a pasta; "Editar .gitignore…" na paleta (`Ctrl+K`)
  abre um editor que não sobrescreve mudanças feitas fora do app.
- **Opções de commit**: botão "Opções" ao lado do Amend com signoff (lembrado
  por repositório), pular hooks (`--no-verify`), commit vazio e autor; as três
  últimas valem só para o próximo commit.
- **Snap (loja do Ubuntu)**: `snapcraft.yaml` atualizado (versão lida do
  `package.json`, grade `stable`, descrição e links) e job `snap` no workflow
  de release, que gera o `.snap` e publica no canal `stable` quando o secret
  `SNAPCRAFT_STORE_CREDENTIALS` existir. Passo a passo da conta, nome,
  pedido de confinamento classic e secret em `docs/snap-store.md`. Instalado
  via snap ou flatpak, o app não mostra o aviso de nova versão (o sistema
  atualiza sozinho).

### Fixed

- **Amend desmarca sozinho** depois do commit e ao trocar de repositório (antes
  o commit seguinte podia reescrever o anterior sem querer).
- **Commit barrado em silêncio**: se um hook recusa o commit sem imprimir nada,
  o app agora avisa e mantém a mensagem (antes parecia ter dado certo).
- **Mensagem de commit preservada ao resolver conflitos**: resolver por lado,
  salvar o resultado, resolver todos ou concluir um stash trocava o rascunho da
  mensagem por um aviso ("Resolvido …"). A orientação do stash agora aparece
  na própria tela de conflitos resolvidos.

## [0.7.1] - 2026-11-30

### Added

- **Aviso de nova versão + botão Atualizar**: ao abrir, o app consulta o
  último release no GitHub (1 GET anônimo; desligável em Settings →
  Sincronização) e mostra "TreeLine X disponível" com **Atualizar**,
  **Novidades** e **Ignorar esta versão**. Instalado pelo `.deb`, o Atualizar
  baixa o `.deb` do release (só do prefixo de downloads do TreeLine), confere o
  sha256 com o `SHA256SUMS`, instala via `pkexec apt-get` (a senha vai na
  janela do polkit, nunca pelo app) e oferece **Reiniciar agora**; fora do
  `.deb` (dev/AppImage) o botão vira **Baixar** e abre a página do release.
  O Sobre ganhou o mesmo botão.

## [0.7.0] - 2026-11-30

### Added

- **Pacote `.rpm`** (Fedora/openSUSE) no release, ao lado de `.deb` e
  AppImage, e receita **AUR** `treeline-git-gui-bin` em `build/aur/PKGBUILD`
  (reempacota o `.deb`; `scripts/aur-bump.mjs` preenche versão e sha256 a
  partir do `SHA256SUMS` da release).
- **Estados vazios com próximo passo**: File Status explica o que fazer
  ("Nada em stage ainda — marque arquivos ou use Stage All", "Tudo em stage —
  escreva a mensagem e faça Commit (Ctrl+Enter)", "Working tree limpa") e o
  histórico vazio com alterações orienta o primeiro commit. Commit, Push, Pull
  e Fetch ficam desabilitados na tela inicial (sem repo aberto).
- **Verificação do ambiente na primeira execução**: a tela inicial lista git
  (>= 2.40), autor dos commits, credential helper e ssh-agent, com ✓/! e botão
  para corrigir; com repo aberto, um banner dispensável avisa só o que importa
  (autor não configurado, senha/token em texto plano). Settings → Credenciais
  mostra o passo a passo para sair do helper `store` (chaveiro, revogar o
  token antigo, salvar o novo via Terminal, apagar `~/.git-credentials`).
  IPC `treeline:setupCheck` só lê o ambiente: de `~/.git-credentials` checa
  apenas se existe, do ssh-agent só o exit code de `ssh-add -l`.
- **Atalhos visíveis**: tela "Atalhos de teclado" (`Ctrl+/`, botão de teclado
  na toolbar e entrada na paleta) com o mapa atual, inclusive remapeamentos;
  a paleta `Ctrl+K` mostra o atalho de cada comando, ganha "Ir para arquivo",
  "Abrir repositório…" e "Atalhos", e busca por palavras em qualquer ordem e
  sem acento (`lib/match.ts`). Tooltip do Terminal mostra o atalho.
- **Toolbar mais clara**: ícones sem rótulo ganharam nome descritivo e
  `aria-label` ("Reflog — desfazer e recuperar commits", "Remotos — adicionar,
  editar URL, clonar"). Itens da paleta passam a ocupar a linha inteira.
- **Erros do git com próximo passo em todas as operações** (branch, merge,
  commit, rebase, cherry-pick, revert, stash, tag…): `src/renderer/git-errors.ts`
  reconhece ~17 mensagens comuns (index.lock, identidade não configurada,
  alterações que seriam sobrescritas, conflito, branch não mergeado, nome já
  usado, worktree ocupada, histórias sem relação, detached HEAD, sem upstream,
  ref inexistente, rede, chave SSH) e mostra a orientação no idioma da UI antes
  do detalhe original. Mensagens já traduzidas pelo main vêm com a tag
  `[tl:handled]`/`[tl:conflict]` e não ganham dica repetida.
- **Menu de botão direito nas abas de repositório**: "Fechar aba" e "Fechar
  todas as abas" (também pela tecla Menu/Shift+F10). Fechar todas volta para a
  tela inicial sem tirar nada dos bookmarks; `closeTab` aceita uma lista e
  carrega o repo seguinte uma vez só.
- **Tela inicial nova** (`Welcome.tsx`): cards Abrir / Clonar (URL inline) /
  Criar e lista de repositórios recentes.
- **Modo do Pull**: `ff-only` (padrão), `rebase --autostash` ou `merge`, em
  Settings → Sincronização.
- **Erros de sync com ação**: o toast oferece o próximo passo (Pull com
  rebase/merge, publicar branch, force-with-lease, configurar credenciais,
  tentar de novo, resolver conflitos), escolhido por um código estável
  `[tl:x]` vindo do main (`src/shared/sync-errors.ts`), sem depender do idioma.

### Changed

- **Dependências**: Electron 44.10.2, React 19.3.1, zustand 5.1, vitest 5.1,
  simple-git 4.1, chokidar 6 (watcher testado sob o Node 24 do Electron),
  eslint-plugin-react-hooks 7 e GitHub Actions checkout 7 / setup-node 7 /
  upload-artifact 7 / action-gh-release 3.
- O `.deb` e o `.rpm` passam a depender de `git >= 2.40` (antes o `.deb` não
  declarava o git, embora o app não funcione sem ele).
- **Store do renderer dividido em slices** (plano 10.6): `store.ts` caiu de
  ~1.7k para 390 linhas; tipos em `store/types.ts`, helpers em
  `store/helpers.ts` e 7 slices em `store/slices/` (working copy, sync, ops e
  conflitos, settings, views, ferramentas, operações de repo). Código movido
  sem mudança de comportamento (typecheck, 187 testes e os harnesses de UI
  37/37 + 20/20). O `check:structure` não tem mais exceções ao teto de 800 linhas.
- **ESLint 10**: `eslint` e `@eslint/js` atualizados juntos para a v10 (o PR
  do dependabot só com `@eslint/js` 10 falhava no `npm ci` por peer
  dependency). As duas regras novas do `recommended` foram atendidas no código
  em vez de desligadas: `preserve-caught-error` (erros traduzidos em
  `branch.ts`, `revert.ts` e `submodule.ts` agora carregam `{ cause }` com o
  erro original do git) e `no-useless-assignment` (inicializações mortas antes
  de `try`/`if`).

### Fixed

- **Toolbar sem barra de rolagem**: em vez de rolar, ela se compacta por
  container query (abaixo de ~1.350 px os botões de operação viram ícone;
  abaixo de ~1.010 px todos), com o nome no tooltip.
- **Aviso de token em texto plano sem falso positivo**: só dispara quando um
  arquivo do helper `store` (inclusive o `--file=`) tem conteúdo; um helper
  configurado com arquivo vazio, ou o GitHub autenticado pelo `gh` no
  chaveiro, não gera aviso.
- Botões "Publicar branch" (es) e "force-with-lease" (pt) não apareciam: a
  detecção era por regex do texto traduzido.
- Mensagem "Pull concluído: {x}" sem os números; prefixo de operação repetido
  no toast; detalhe do erro mostrava `hint:`/`To <url>` em vez da causa.
- **Grafo: branches irmãos não viram mais uma "corrente" falsa**. Vários
  branches saindo do mesmo commit (ex.: os PRs do dependabot) eram desenhados
  na mesma lane ligados um ao outro, com um arco por commit, como se um fosse
  pai do outro. Agora, no estilo SourceTree, cada branch tem coluna (e cor)
  própria que desce reta até o commit pai e entra no dot dele por cima
  (`extraLanes` em `src/renderer/lib/graph.ts`); a coluna é liberada no pai e
  o motor reaproveita sempre a lane livre mais à esquerda. O 2º pai de um
  merge que já tem lane desenha a linha de merge para baixo (`split`).

## [0.6.17] - 2026-10-29

### Added

- **Erros do git traduzidos em orientação acionável**: novo `gitOpError` em
  `src/main/git/helpers.ts` classifica a mensagem do git (credenciais,
  divergência local/remoto, conflito, repo inválido, timeout) e devolve texto
  i18n em vez do stderr cru. `treeline:getStatus` passa a usá-lo. Novas chaves
  `gitConflict` / `gitNotARepo` / `gitTimeout` em `src/main/messages.ts`.
- **Acessibilidade por teclado**: `tabIndex` em toolbar, statusbar e no modal de
  confirmação, com `:focus-visible` no título colapsável da sidebar.
- `scripts/launch.sh` e `scripts/make-dist.sh` (atalhos de execução/build) e
  `SKILL.md` (plano de melhoria).

### Fixed

- **`Ctrl+K` da paleta voltou a alternar (abrir/fechar)**: o handler duplicado
  em `CommandPalette.tsx` abria a paleta de novo depois do toggle central de
  `App.tsx`, então ela nunca fechava. Ficou só o caminho central
  (`matchShortcut('palette')`), que é remapeável.
- **`app.globalShortcut` não existe** (é `globalShortcut` no módulo `electron`):
  o registro no main quebrava o `typecheck` e gerava `UnhandledPromiseRejection`
  no boot. Removido — o atalho é local da janela, não system-wide.
- `release.yml` restaurado: o passo `npx electron-builder --linux deb AppImage`
  tinha sido removido, e sem ele `dist/*.deb`/`*.AppImage` não existem para o
  `SHA256SUMS` nem para o upload do release.

## [0.6.16] - 2026-10-13

### Changed

- **Datas no idioma inglês passam a usar o formato ISO** (`2026-10-13 17:38`):
  `formatDateTime`/`formatDate` deixam de usar o `Intl` `en-US` (mês/dia + 12h,
  ex. `03/04/2026 08:23 AM`) e emitem ano-mês-dia com relógio de 24h. `pt`/`es`
  seguem em `dd/MM/yyyy HH:mm` (`04/03/2026 08:23`). Vale para o grafo, detalhe
  do commit, file-history, tag, reflog, tooltip da sidebar e busca de código.

## [0.6.15] - 2026-10-13

### Fixed

- **Data do blame/busca de código deixou de aparecer em ISO** (`2026-10-13`):
  `CodeSearchDialog` agora usa `formatDate(iso, lang)` (`13/10/2026` em pt/es,
  `10/13/2026` em en). Novo helper `formatDate` em `src/renderer/lib/date.ts`.

## [0.6.14] - 2026-10-13

### Changed

- **Datas de commit seguem o idioma da UI**: `formatDateTime(iso, lang)` usa o
  `Intl` do locale (en → mês/dia + relógio de 12h, ex. `03/04/2026 08:23 AM`;
  pt/es → dia/mês + 24h, ex. `04/03/2026 08:23`). Antes o formato era fixo em
  `dd/MM/yyyy HH:mm` em todas as línguas. Vale para o grafo, detalhe do commit,
  file-history, tag, reflog e tooltip da sidebar.

## [0.6.13] - 2026-10-13

### Changed

- **Datas de commit em `dd/MM/yyyy HH:mm`**: o grafo, o detalhe do commit, o
  histórico de arquivo, o dialog de tag, os backups do reflog e o tooltip da
  sidebar agora exibem a data absoluta no formato `01/01/2026 08:23` (helper
  `src/renderer/lib/date.ts::formatDateTime`), no lugar do formato por extenso.

### Fixed

- **Segurança no motor Git**: `assertSafeRef` em todos os refs/hashes lidos
  (`history.ts`), validação de nomes/refs em `branch.ts`, `stripCredential()` +
  validação de URL/nome e guarda do destino do clone em `remote.ts`, allowlist
  de tipos de flow em `flow.ts` e validação do lado em `conflict.ts`.
- **Push ciente do upstream**: `push`/`--force-with-lease` usam o remoto do
  branch (não `origin` fixo) e `pushPublish`/tags usam `defaultRemote()`;
  cancelar um clone aborta todos os clones em voo.
- **Processos órfãos**: `killTree` (spawn `detached` + `process.kill(-pid)`)
  em `runner.ts`/`search.ts`; `ensureServer` zera o estado e mata o filho se o
  health-check falhar; `will-quit` fecha watchers e PTYs.
- **Renderer**: `advanceAfterResolve` (índice/stages consistentes),
  `selectFile` compara `path` **e** `staged`, cancelamento de busca de código
  invalida o token, `selectSession` com guarda de corrida, guardas `alive`
  nos efeitos de merge/reflog e `busyRef` no `useDialogRunner` (duplo clique);
  `UpstreamDialog` substitui o `window.prompt` (inexistente no Electron).
- **i18n**: rótulos do resolvedor de conflito, `ai.reasoning` e `Base` do
  rebase-interativo traduzidos (en/pt/es).

### Tooling

- `tsconfig.test.json` incluído no `typecheck` (os testes de `tests/` agora
  são verificados; 7 erros de tipo corrigidos), harnesses CDP com exit code
  correto, deps só-de-renderer movidas para `devDependencies` (pacote menor),
  Actions dos workflows pinadas por commit SHA e `tests/e2e-conflict.mjs`
  (órfão) removido.

## [0.6.12] - 2026-10-13

Release de manutenção — sem mudanças de código. Reemissão do pipeline de
release (tag `v0.6.12`) para gerar `.deb`/AppImage e publicar o GitHub Release
com os artefatos e o `SHA256SUMS`. Nenhuma alteração de funcionalidade em
relação à 0.6.11.

## [0.6.11] - 2026-10-13

### Fixed

- **opencode abre na pasta do projeto**: a TUI do `opencode` lançada pelo
  ícone/paleta do TreeLine agora recebe o diretório do repositório como
  argumento posicional (`opencode [project]`), em vez de depender apenas do
  `cwd` do pty. Evita abrir na home/raiz quando o shell altera o diretório
  durante a inicialização.
- **merge com conflito não vira erro fantasma**: `treeline:mergeBranch` só
  relança o erro do `simple-git` quando não há `MERGE_HEAD` (ou seja, não era
  um merge parado em conflito). O resolvedor segue abrindo via `getConflictOp`
  em todas as versões de git (antes, dependendo da versão, o usuário via o
  toast "Merge stopped on conflicts" além do resolvedor).
- **CI no ubuntu-latest**: o teste de LFS passava no CI porque lá o `git-lfs`
  já vem instalado (`expected true to be false`); agora o teste se adapta ao
  ambiente (repository virgem sem tracking em qualquer caso; fluxo "sem
  binário" só quando o binário não existe).

## [0.6.10] - 2026-10-12

Endurecimento de confiabilidade e cadeia de suprimentos (sem mudança de
funcionalidade visível).

### Added

- Gate de **cobertura** no Vitest: piso por métrica sobre `src/main/git/**`
  (`lines/statements/functions` ≥ 70, `branches` ≥ 50). Script `npm run coverage`.
- **ESLint** (flat config, `typescript-eslint` + `react-hooks`) e script
  `npm run lint`, executado no CI.
- **`npm run check:structure`**: `madge --circular` (zero ciclos) + teto de 800
  linhas por arquivo, com os dois monólitos legados congelados em ratchet
  (`renderer/store.ts`, `renderer/i18n.ts`).
- **Dependabot** (npm semanal + GitHub Actions) e auditoria de dependências de
  runtime no CI (`npm audit --omit=dev --audit-level=high`).
- **`CHANGELOG.md`** e checksums de release (`SHA256SUMS`).
- Testes unitários que existiam mas não rodavam (`src/**/*.test.ts`) passaram a
  ser executados: `search.test.ts`, `ansi.test.ts`, `shortcuts.test.ts`.
- Wrapper central `src/main/git/git.ts` para o `simple-git`.

### Changed

- **simple-git v3 → v4** (correção de vulnerabilidade crítica no
  `@simple-git/argv-parser`). Todo o `src/main` importa o wrapper, que reinjeta
  `allowEnvironment` para preservar `GIT_TERMINAL_PROMPT`/`GIT_EDITOR`/
  `GIT_SEQUENCE_EDITOR` nos processos filhos.
- `StatusBar` mostra a versão via `getVersion()` em vez de string hardcoded.

### Fixed

- Suíte de testes de integração do motor: 6 falhas de harness corrigidas
  (`GIT_EDITOR`/`GIT_SEQUENCE_EDITOR` no setup, `protocol.file.allow` via `-c`,
  evento de `cloneRepo`/`initRepo`, alvo de clone isolado, seleção de linha em
  `stageLines`, fixture do `skipRebase`). 140/140 verdes.
- Dependência circular `renderer/store.ts` ↔ `renderer/components/ContextMenu.tsx`
  removida extraindo o tipo `MenuItem` para `renderer/menu-types.ts`.
- Código morto removido (`dirtyCount`, `totalToCommit`, `openDlg`, `useMemo`
  ocioso, imports não usados) e `useSide` renomeado para `applySide` (evitava a
  heurística de hooks).

### Security

- Bump do `simple-git` elimina o aviso **crítico**
  [GHSA-v5rq-49vh-5v5c](https://github.com/advisories/GHSA-v5rq-49vh-5v5c).
  Dependências de runtime sem vulnerabilidades conhecidas no `npm audit`.

[Unreleased]: https://github.com/viniciuswerneck/TreeLine/compare/v0.6.16...HEAD
[0.6.16]: https://github.com/viniciuswerneck/TreeLine/releases/tag/v0.6.16
[0.6.15]: https://github.com/viniciuswerneck/TreeLine/releases/tag/v0.6.15
[0.6.14]: https://github.com/viniciuswerneck/TreeLine/releases/tag/v0.6.14
[0.6.13]: https://github.com/viniciuswerneck/TreeLine/releases/tag/v0.6.13
[0.6.12]: https://github.com/viniciuswerneck/TreeLine/releases/tag/v0.6.12
[0.6.11]: https://github.com/viniciuswerneck/TreeLine/releases/tag/v0.6.11
[0.6.10]: https://github.com/viniciuswerneck/TreeLine/releases/tag/v0.6.10
