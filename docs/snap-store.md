# Publicar o TreeLine na loja do Ubuntu (Snap Store / App Center)

O App Center do Ubuntu mostra os apps da **Snap Store**. O empacotamento já
está pronto no repositório:

- `snapcraft.yaml`: snap `treeline-git-gui`, base `core26`, confinamento
  `classic`, versão lida do `package.json`.
- `.github/workflows/release.yml`, job `snap`: a cada tag `v*` gera o `.snap`
  e, **se** o secret `SNAPCRAFT_STORE_CREDENTIALS` existir, publica no canal
  `stable`. Sem o secret, o `.snap` fica só como artefato do workflow.
- No snap o próprio Ubuntu atualiza o app; o aviso "nova versão" do TreeLine
  não aparece lá.

Falta a parte que depende da **sua conta**. São 5 passos, feitos uma vez só.

---

## 1. Criar a conta (5 min)

1. Abra <https://snapcraft.io/account> e entre com uma conta **Ubuntu One**
   (ou crie uma em "I don't have an Ubuntu One account").
2. Aceite o "Developer Agreement" quando a página pedir.

## 2. Instalar o snapcraft e fazer login (terminal)

```bash
sudo snap install snapcraft --classic
```

```bash
snapcraft login
```

Ele pede o e-mail e a senha da conta Ubuntu One (e o código de 2 fatores, se
tiver). **Digite você mesmo** — ninguém mais precisa ver essa senha.

## 3. Reservar o nome

```bash
snapcraft register treeline-git-gui
```

Responda `y`. Se disser que o nome já é de outra pessoa, me avise: escolhemos
outro (ex.: `treeline-git`) e eu ajusto o `snapcraft.yaml`.

## 4. Pedir aprovação do confinamento "classic"

Um Git GUI precisa de `classic` (usa o `git`, o `ssh` e as credenciais do
sistema e abre repositórios em qualquer pasta). A loja aprova isso
**manualmente**; costuma levar de alguns dias a algumas semanas.

1. Abra <https://forum.snapcraft.io/> e entre com a mesma conta.
2. Clique em **+ New Topic**, categoria **store-requests**.
3. Título: `Classic confinement request for treeline-git-gui`
4. Cole o texto abaixo e publique:

```text
Hi! I'd like to request classic confinement for the snap "treeline-git-gui".

What it is: TreeLine is an open-source (MIT) graphical Git client for Linux
(Electron), source at https://github.com/viniciuswerneck/TreeLine

Why classic is needed — it is a version-control GUI, a category already
accepted for classic confinement ("developer tools / VCS clients"):

1. It runs the user's system `git` binary for every operation (status, log,
   commit, push, rebase...). It must honour the user's real git configuration:
   hooks, LFS, git-flow, `credential.helper` (libsecret, gh, cache) and
   `ssh-agent`/SSH keys. With strict confinement the host git, its helpers
   and the SSH agent are not available, and bundling git would break user
   hooks and credential helpers.
2. Repositories live anywhere on disk (outside $HOME as well, e.g. /srv,
   /opt, mounted volumes); the app opens them directly by path.
3. It has an integrated terminal (node-pty) that spawns the user's shell in
   the repository, and an "Open in Terminal" action that launches the host
   terminal emulator.
4. Optional integrations call other host tools found in PATH (git-lfs,
   git-flow, opencode).

The snap only packages the prebuilt app; it never writes outside the user's
repositories and its own config dir (~/.config/TreeLine).

Thanks!
```

Quando aprovarem, alguém do time responde no tópico.

## 5. Dar ao GitHub a permissão de publicar

Gere uma credencial só para enviar o TreeLine (sem a sua senha):

```bash
snapcraft export-login --snaps=treeline-git-gui --acls=package_access,package_push,package_update,package_release /tmp/snapcraft-cred
```

Salve no GitHub como secret do repositório:

```bash
gh secret set SNAPCRAFT_STORE_CREDENTIALS < /tmp/snapcraft-cred
```

Depois apague o arquivo:

```bash
rm /tmp/snapcraft-cred
```

## Depois disso

A partir da próxima tag `v*`, o job `snap` publica sozinho no canal `stable`.
Se quiser publicar a versão atual sem esperar um release novo, rode o
workflow **Release** manualmente na aba Actions (informe a tag, ex.: `v0.7.1`)
— ou me peça.

Para instalar pela loja: App Center → buscar "TreeLine", ou

```bash
sudo snap install treeline-git-gui --classic
```
