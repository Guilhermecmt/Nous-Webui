/* Os 11 fundos legiveis nas telas principais (abertura, conversa, menu aberto), em tres
 * tamanhos, medidos nos pixels (leitura.js). Cada tela deixa uma foto em saida/leitura. */
const { test, expect } = require('@playwright/test');
const path = require('path');
const { FUNDOS, tema, entrar } = require('./ajuda');
const { medirLeitura, reprovados } = require('./leitura');

const SAIDA = path.join(__dirname, 'saida', 'leitura');
const RESPOSTA = '## Proporção áurea\n\nÉ um número perto de **1,618**.\n\n1. A maior parte está para a menor;\n2. assim como o todo está para a maior.\n\n' +
  '| Termo | Valor |\n|---|---|\n| Razão | 1,618 |\n\n```python\ndef fib(n):\n    # devolve o termo n\n    return n if n < 2 else fib(n - 1) + fib(n - 2)\n```\n\n> Uma citação curta.\n\n' +
  'Veja `fib(10)` e o [link](http://127.0.0.1/). ' + 'Um parágrafo a mais, para a conversa passar por cima da paisagem inteira. '.repeat(9);

async function conversa() {
  const base = 'http://127.0.0.1:8082';
  const msgs = [['m1', 'user', 'Me explica a proporção áurea?'], ['m2', 'assistant', RESPOSTA], ['m3', 'user', 'E onde ela aparece?'], ['m4', 'assistant', RESPOSTA]]
    .map(([id, role, content], i, t) => ({ id, role, content, parentId: i ? t[i - 1][0] : null, childrenIds: t[i + 1] ? [t[i + 1][0]] : [],
      timestamp: 1766000000 + i, ...(role === 'user' ? { models: ['modelo-a'] } : { model: 'modelo-a', modelName: 'Modelo A', done: true }) }));
  const r = await fetch(base + '/api/v1/chats/new', { method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.NOUS_TELA_TOKEN },
    body: JSON.stringify({ chat: { title: 'Proporção áurea', models: ['modelo-a'], messages: msgs,
      history: { currentId: 'm4', messages: Object.fromEntries(msgs.map((m) => [m.id, m])) } } }) });
  return (await r.json()).id;
}

let id;
test.beforeAll(async () => { id = await conversa(); });

for (const f of FUNDOS) {
  for (const [w, h] of [[1920, 1080], [1280, 800], [390, 844]]) {
    test('leitura em ' + f.id + ' ' + w, async ({ page }) => {
      const area = { width: w, height: h };
      await page.addInitScript(() => { for (const k of ['nous-fundos-visto']) localStorage.setItem(k, '1'); });
      await entrar(page, tema(f.id), {}, w < 1280 ? area : undefined, false, area);
      for (const tela of w < 768 ? ['inicio', 'conversa'] : ['inicio', 'conversa', 'menu']) {
        if (tela === 'conversa') await page.goto('/c/' + id);
        if (tela === 'menu') { await page.evaluate(() => { localStorage.sidebar = 'true'; }); await page.goto('/'); }
        if (tela === 'conversa') await expect(page.locator('#message-m4 .cm-content')).toBeVisible({ timeout: 20000 });
        else await expect(page.locator('#nous-ini')).toBeVisible({ timeout: 20000 });
        if (tela === 'menu') await expect(page.locator('a#sidebar-new-chat-button')).toBeVisible();
        await page.waitForTimeout(700);
        const lista = await medirLeitura(page);
        await page.screenshot({ path: path.join(SAIDA, f.id + '-' + tela + '-' + w + '.png') });
        expect(lista.length, tela).toBeGreaterThan(8);
        expect(reprovados(lista), tela).toEqual([]);
      }
    });
  }
}
