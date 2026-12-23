// A janela do Nous Code segue o fundo escolhido no Nous (NousData/aparencia.json).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import { spawn, type ChildProcess } from 'node:child_process';
import { paletaEscolhida } from '../aparencia.ts';

const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'nc-aparencia-'));

test('sem arquivo = serra', () => {
  assert.equal(paletaEscolhida(dir()), 'serra');
});

test('le a escolha do arquivo', () => {
  const d = dir();
  fs.writeFileSync(path.join(d, 'aparencia.json'), JSON.stringify({ paleta: 'vulcao' }));
  assert.equal(paletaEscolhida(d), 'vulcao');
});

test('id desconhecido ou arquivo estragado = serra', () => {
  const d = dir();
  fs.writeFileSync(path.join(d, 'aparencia.json'), JSON.stringify({ paleta: 'melancia' }));
  assert.equal(paletaEscolhida(d), 'serra');
  fs.writeFileSync(path.join(d, 'aparencia.json'), '{nao e json');
  assert.equal(paletaEscolhida(d), 'serra');
  fs.writeFileSync(path.join(d, 'aparencia.json'), '["galaxia"]');
  assert.equal(paletaEscolhida(d), 'serra');
});

/* ---- o servico de verdade ---- */
let proc: ChildProcess;
let base = '';
const dados = dir();

function portaLivre(): Promise<number> {
  const tenta = (p: number): Promise<number> => new Promise((ok, erro) => {
    const s = net.createServer();
    s.once('error', () => (p < 9599 ? ok(tenta(p + 1) as unknown as number) : erro(new Error('sem porta livre'))));
    s.listen(p, '127.0.0.1', () => s.close(() => ok(p)));
  });
  return tenta(9500 + Math.floor(Math.random() * 60));
}

before(async () => {
  const porta = await portaLivre();
  base = 'http://127.0.0.1:' + porta;
  proc = spawn(process.execPath, ['servidor.ts'], { cwd: path.resolve(import.meta.dirname, '..'), windowsHide: true, stdio: 'ignore',
    env: { ...process.env, NOUS_CODE_PORT: String(porta), DATA_DIR: dados, NOUS_CODE_DIAGNOSTICOS: '0' } });
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(base + '/health')).ok) return; } catch { /* ainda subindo */ }
    await new Promise((ok) => setTimeout(ok, 250));
  }
  throw new Error('o servico nao subiu');
});
after(() => { proc?.kill(); });

test('GET /aparencia segue o arquivo do Nous', async () => {
  let r = await fetch(base + '/aparencia');
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { paleta: 'serra' });
  fs.writeFileSync(path.join(dados, 'aparencia.json'), JSON.stringify({ paleta: 'galaxia' }));
  r = await fetch(base + '/aparencia');
  assert.deepEqual(await r.json(), { paleta: 'galaxia' });
  assert.equal(r.headers.get('cache-control'), 'no-store');
});

test('/tema/instrument.woff2 responde a letra do Nous', async () => {
  const r = await fetch(base + '/tema/instrument.woff2');
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'font/woff2');
  assert.equal(Buffer.from(await r.arrayBuffer()).subarray(0, 4).toString(), 'wOF2');
});

test('/tema/nous-paletas.css responde text/css com os fundos', async () => {
  const r = await fetch(base + '/tema/nous-paletas.css');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type') || '', /text\/css/);
  assert.match(await r.text(), /\[data-nous-paleta="vulcao"\]/);
  assert.equal((await fetch(base + '/tema/fundos.json')).status, 404);   // so' a folha, nada mais da pasta
});
