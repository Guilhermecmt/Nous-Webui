// O que muda de um sistema para o outro: o shell dos comandos, matar a arvore de
// processos, a Lixeira, abrir arquivo e janela, escolher pasta, vigiar o disco e
// as pastas do sistema. O Windows fica como sempre foi; o resto e' tratado como Linux.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync, type ChildProcess, type SpawnOptions } from 'node:child_process';

export const WIN = process.platform === 'win32';

/* Para comparar caminhos: so' o Windows ignora maiusculas. */
export const chave = (p: string) => (WIN ? p.toLowerCase() : p);

/* O executavel no PATH, ou null. So' usado fora do Windows. */
export function noPath(nome: string): string | null {
  for (const d of (process.env.PATH || '').split(path.delimiter)) {
    if (!d) continue;
    const p = path.join(d, nome);
    try { fs.accessSync(p, fs.constants.X_OK); if (fs.statSync(p).isFile()) return p; } catch { /* nao esta aqui */ }
  }
  return null;
}

/* Programa solto (janela, arquivo aberto): nao pode derrubar o servico se falhar. */
function soltar(cmd: string, args: string[]) {
  const p = spawn(cmd, args, { detached: true, stdio: 'ignore' });
  p.on('error', (e) => console.error('nao consegui abrir ' + cmd + ': ' + e.message));
  p.unref();
}

/* ------------------------------------------------------------ processos */
/* No Linux cada comando ganha um grupo proprio, para matar filhos e netos juntos.
 * Como o grupo nao morre com o servico, a saida do servico mata o que sobrou. */
const grupos = new Set<number>();
function sinalGrupo(pid: number, sinal: NodeJS.Signals | 0): boolean {
  try { process.kill(-pid, sinal); return true; } catch { return false; }
}
if (!WIN) process.on('exit', () => { for (const pid of grupos) sinalGrupo(pid, 'SIGKILL'); });

export function iniciarGrupo(cmd: string, args: string[], opcoes: SpawnOptions): ChildProcess {
  if (WIN) return spawn(cmd, args, opcoes);
  for (const pid of grupos) if (!sinalGrupo(pid, 0)) grupos.delete(pid);
  const p = spawn(cmd, args, { ...opcoes, detached: true });
  if (p.pid) grupos.add(p.pid);
  return p;
}

export function matarArvore(p: ChildProcess) {
  const pid = p.pid;
  if (!pid) return;
  if (WIN) {
    try { spawn('taskkill', ['/T', '/F', '/PID', String(pid)], { windowsHide: true }); } catch { /* ja saiu */ }
    return;
  }
  if (!sinalGrupo(pid, 'SIGTERM')) return;
  setTimeout(() => sinalGrupo(pid, 'SIGKILL'), 2000).unref();
}

/* Codigo de saida como o shell conta: morto por sinal vira 128+N (no Linux o Node da' null). */
export const codigoSaida = (codigo: number | null, sinal: NodeJS.Signals | null) =>
  codigo === null && sinal && !WIN ? 128 + (os.constants.signals[sinal] || 0) : codigo;

/* O comando do agente, no shell do sistema. */
export function comando(cmd: string, pasta: string): ChildProcess {
  const env = { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' };
  if (WIN) {
    return spawn('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command',
      '[Console]::OutputEncoding=[Text.Encoding]::UTF8; $ProgressPreference="SilentlyContinue"; ' + cmd],
    { cwd: pasta, windowsHide: true, env });
  }
  // sem entrada: um comando que pergunta algo falha em vez de ficar esperando
  return iniciarGrupo(noPath('bash') || '/bin/sh', ['-c', cmd], { cwd: pasta, env, stdio: ['ignore', 'pipe', 'pipe'] });
}

/* O shell do terminal da tela. */
export function terminal(): { cmd: string; args: string[] } {
  if (WIN) {
    // UTF-8 dos dois lados: sem isto a saida do Node/npm (✔, ℹ, acentos) chega embaralhada
    return { cmd: 'powershell.exe', args: ['-NoLogo', '-NoExit', '-Command',
      '[Console]::InputEncoding = [Console]::OutputEncoding = $OutputEncoding = New-Object System.Text.UTF8Encoding $false; Clear-Host'] };
  }
  const meu = process.env.SHELL;
  return { cmd: meu && fs.existsSync(meu) ? meu : noPath('bash') || '/bin/sh', args: [] };
}

/* ------------------------------------------------------------ Lixeira (Linux) */
/* Formato do freedesktop.org: <Trash>/files/<nome> e <Trash>/info/<nome>.trashinfo. */
export function pastaLixeira(): string {
  const x = process.env.XDG_DATA_HOME;
  return path.join(x && path.isAbsolute(x) ? x : path.join(os.homedir(), '.local', 'share'), 'Trash');
}

export async function lixeiraFreedesktop(abs: string): Promise<void> {
  const lixo = pastaLixeira();
  const rel = path.relative(abs, lixo);
  if (!rel.startsWith('..')) throw new Error('não dá para mandar para a Lixeira a pasta que contém a própria Lixeira');
  const arquivos = path.join(lixo, 'files'), infos = path.join(lixo, 'info');
  fs.mkdirSync(arquivos, { recursive: true, mode: 0o700 });
  fs.mkdirSync(infos, { recursive: true, mode: 0o700 });
  fs.lstatSync(abs);
  const d = new Date();
  const data = new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 19);
  const texto = `[Trash Info]\nPath=${abs.split('/').map(encodeURIComponent).join('/')}\nDeletionDate=${data}\n`;
  // o .trashinfo criado com "wx" reserva o nome
  let nome = path.basename(abs), info = '';
  for (let i = 2; ; i++) {
    info = path.join(infos, nome + '.trashinfo');
    if (!fs.existsSync(path.join(arquivos, nome))) {
      try { fs.writeFileSync(info, texto, { flag: 'wx', mode: 0o600 }); break; }
      catch (e) { if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e; }
    }
    nome = path.basename(abs) + '.' + i;
  }
  const destino = path.join(arquivos, nome);
  try {
    await fs.promises.rename(abs, destino);
    return;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'EXDEV') { fs.rmSync(info, { force: true }); throw e; }
  }
  // outro disco: copia tudo e so' entao apaga o original
  try {
    await fs.promises.cp(abs, destino, { recursive: true, preserveTimestamps: true, verbatimSymlinks: true, errorOnExist: true, force: false });
  } catch (e) {
    fs.rmSync(destino, { recursive: true, force: true });
    fs.rmSync(info, { force: true });
    throw e;
  }
  // a copia esta completa; se apagar o original falhar, ela fica e o erro aparece
  await fs.promises.rm(abs, { recursive: true });
}

export async function lixeira(abs: string): Promise<void> {
  const gio = noPath('gio');
  if (gio) {
    const feito = await new Promise<boolean>((ok) => {
      const p = spawn(gio, ['trash', '--', abs], { stdio: 'ignore' });
      p.on('close', (c) => ok(c === 0));
      p.on('error', () => ok(false));
    });
    if (feito) return;
  }
  await lixeiraFreedesktop(abs);
}

/* ------------------------------------------------------------ abrir */
/* Um arquivo no programa padrao. */
export function abrirArquivo(abs: string) {
  if (WIN) { spawn('explorer.exe', [abs], { detached: true, stdio: 'ignore', windowsHide: true }).unref(); return; }
  const xdg = noPath('xdg-open');
  if (!xdg) throw new Error('não achei o xdg-open (instale o pacote xdg-utils) para abrir o arquivo');
  soltar(xdg, [abs]);
}

const NAVEGADORES = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge',
  'microsoft-edge-stable', 'brave-browser', 'vivaldi', 'vivaldi-stable'];
const FLATPAKS = ['com.google.Chrome', 'org.chromium.Chromium', 'com.microsoft.Edge', 'com.brave.Browser'];

/* Com que comando abrir a janela do IDE no Linux: navegador em modo app, senao o padrao. */
export function navegador(url: string): { cmd: string; args: string[] } | null {
  const app = ['--app=' + url, '--window-size=1600,1000'];
  for (const n of NAVEGADORES) { const p = noPath(n); if (p) return { cmd: p, args: app }; }
  const flatpak = noPath('flatpak');
  if (flatpak) {
    const id = FLATPAKS.find((f) => spawnSync(flatpak, ['info', f], { stdio: 'ignore', timeout: 5000 }).status === 0);
    if (id) return { cmd: flatpak, args: ['run', id, ...app] };
  }
  const xdg = noPath('xdg-open');
  return xdg ? { cmd: xdg, args: [url] } : null;
}

export function abrirEndereco(url: string) {
  if (WIN) {
    const cands = [
      path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    ];
    const exe = cands.find((c) => fs.existsSync(c));
    if (exe) spawn(exe, ['--app=' + url, '--window-size=1600,1000'], { detached: true, stdio: 'ignore' }).unref();
    else spawn('cmd.exe', ['/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
    return;
  }
  const n = navegador(url);
  if (n) soltar(n.cmd, n.args);
  else console.error('nao achei navegador nem xdg-open; abra ' + url);
}

/* ------------------------------------------------------------ escolher pasta */
const SEM_JANELA = 'Não consegui abrir a janela de pastas (precisa do zenity ou do kdialog). Digite o caminho da pasta no campo abaixo e aperte Abrir.';

export function escolherPasta(casa: string): Promise<string | null> {
  if (WIN) {
    const ps = `Add-Type -AssemblyName System.Windows.Forms
$f = New-Object System.Windows.Forms.Form -Property @{TopMost=$true; ShowInTaskbar=$false; WindowState='Minimized'}
$d = New-Object System.Windows.Forms.FolderBrowserDialog
$d.Description = 'Escolha a pasta do projeto para o Nous Code'
$d.ShowNewFolderButton = $false
if ($d.ShowDialog($f) -eq 'OK') { [Console]::OutputEncoding=[Text.Encoding]::UTF8; Write-Output $d.SelectedPath }`;
    return new Promise((ok) => {
      const p = spawn('powershell.exe', ['-NoProfile', '-STA', '-Command', ps], { windowsHide: false });
      let saida = '';
      p.stdout.on('data', (d) => { saida += d.toString('utf8'); });
      p.on('close', () => ok(saida.trim() || null));
      p.on('error', () => ok(null));
    });
  }
  const titulo = 'Escolha a pasta do projeto para o Nous Code';
  const zenity = noPath('zenity'), kdialog = noPath('kdialog');
  const j = zenity ? { cmd: zenity, args: ['--file-selection', '--directory', '--title=' + titulo] }
    : kdialog ? { cmd: kdialog, args: ['--title', titulo, '--getexistingdirectory', casa] } : null;
  if (!j || !(process.env.DISPLAY || process.env.WAYLAND_DISPLAY)) return Promise.reject(new Error(SEM_JANELA));
  return new Promise((ok, erro) => {
    const p = spawn(j.cmd, j.args, { stdio: ['ignore', 'pipe', 'ignore'] });
    let saida = '';
    p.stdout!.on('data', (d) => { saida += d.toString('utf8'); });
    // 0 = escolheu; 1 = cancelou
    p.on('close', (c) => (c === 0 ? ok(saida.replace(/\n$/, '') || null) : c === 1 ? ok(null) : erro(new Error(SEM_JANELA))));
    p.on('error', () => erro(new Error(SEM_JANELA)));
  });
}

/* ------------------------------------------------------------ pastas do sistema (Linux) */
const DO_SISTEMA = ['/etc', '/usr', '/bin', '/sbin', '/lib', '/lib32', '/lib64', '/libx32', '/boot', '/proc', '/sys',
  '/dev', '/var', '/root', '/run', '/snap'];
const sob = (base: string, p: string) => p === base || p.startsWith(base + '/');

/* A pasta da pessoa vale mesmo dentro de uma delas (/root, /var/home), e os
 * discos removiveis ficam em /run/media. Link simbolico conta pelo destino. */
export function pastaDoSistema(abs: string, casa: string): boolean {
  const real = (p: string) => { try { return fs.realpathSync(p); } catch { return p; } };
  const casas = [casa, real(casa)].filter((c) => c !== '/');
  return [abs, real(abs)].some((p) => !casas.some((c) => sob(c, p)) && !sob('/run/media', p) && DO_SISTEMA.some((s) => sob(s, p)));
}

/* ------------------------------------------------------------ vigiar o disco */
const MAX_PASTAS_VIGIADAS = 8000;

/* Avisa o que mudou na pasta (caminhos com "/"). No Linux, uma vigia por pasta,
 * pulando as ignoradas: o recursivo do Node poe vigia ate' em node_modules e um
 * limite do inotify estourado la' dentro nao tem como ser tratado. */
export function vigiar(raiz: string, ignorada: (nome: string) => boolean, mudou: (rel: string) => void,
  aviso: (texto: string) => void, maximo = MAX_PASTAS_VIGIADAS): { close(): void } {
  if (WIN) {
    return fs.watch(raiz, { recursive: true }, (_ev, nome) => {
      if (!nome) return;
      const rel = String(nome).split(path.sep).join('/');
      if (rel.split('/').some((p) => p === '.git' || ignorada(p))) return;
      mudou(rel);
    });
  }
  const vigias = new Map<string, fs.FSWatcher>();
  let avisou = false, fechado = false;
  const avisar = () => {
    if (avisou) return;
    avisou = true;
    aviso('A pasta é grande demais para acompanhar inteira: algumas mudanças no disco não vão aparecer sozinhas (no Linux, aumente fs.inotify.max_user_watches).');
  };
  const rel = (abs: string) => path.relative(raiz, abs).split(path.sep).join('/');
  const soltarDe = (abs: string) => {
    for (const [d, w] of vigias) if (sob(abs, d)) { w.close(); vigias.delete(d); }
  };
  const entrar = (dir: string, novo: boolean) => {
    if (fechado || vigias.has(dir)) return;
    if (vigias.size >= maximo) { avisar(); return; }
    let itens: fs.Dirent[];
    try {
      const w = fs.watch(dir, (ev, nome) => {
        if (fechado || !nome) return;
        const n = String(nome);
        if (n === '.git' || ignorada(n)) return;
        const abs = path.join(dir, n);
        mudou(rel(abs));
        if (ev !== 'rename') return;
        let st: fs.Stats | null = null;
        try { st = fs.lstatSync(abs); } catch { /* saiu */ }
        if (vigias.has(abs)) soltarDe(abs);
        if (st?.isDirectory()) entrar(abs, true);
      });
      w.on('error', () => soltarDe(dir));
      vigias.set(dir, w);
      itens = fs.readdirSync(dir, { withFileTypes: true });
    } catch (e) {
      const c = (e as NodeJS.ErrnoException).code;
      if (c === 'ENOSPC' || c === 'EMFILE') avisar();
      return;
    }
    for (const it of itens) {
      if (it.name === '.git' || ignorada(it.name)) continue;
      if (it.isDirectory()) entrar(path.join(dir, it.name), novo);
      if (novo) mudou(rel(path.join(dir, it.name)));   // chegou antes de a pasta nova ter vigia
    }
  };
  entrar(path.resolve(raiz), false);
  return { close() { fechado = true; for (const w of vigias.values()) w.close(); vigias.clear(); } };
}
