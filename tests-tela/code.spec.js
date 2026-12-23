/* O Nous Code (a IDE) num navegador de verdade: sobe o servidor dele numa porta e numa
 * pasta de dados so' do teste, com um projeto de mentira. */
const { test, expect } = require('@playwright/test');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const CODE = path.join(__dirname, '..', 'code');
const BASE = 'http://127.0.0.1:8123/';
let servidor, casa;

test.skip(!fs.existsSync(path.join(CODE, 'node_modules')), 'as pecas do Nous Code nao foram instaladas (npm ci em code/)');

test.describe.configure({ mode: 'default' });   /* um servidor so', numa porta so' */
test.beforeAll(async () => {
  casa = fs.mkdtempSync(path.join(os.tmpdir(), 'nous-code-tela-'));
  fs.mkdirSync(path.join(casa, 'projeto', 'src'), { recursive: true });
  fs.writeFileSync(path.join(casa, 'projeto', 'LEIA.md'), '# Projeto de teste\n');
  servidor = spawn(process.execPath, ['servidor.ts'], { cwd: CODE, stdio: 'ignore',
    env: { ...process.env, NOUS_CODE_PORT: '8123', DATA_DIR: path.join(casa, 'dados'), NOUS_JANELA: '0' } });
  await expect.poll(() => fetch(BASE).then((r) => r.ok, () => false), { timeout: 20000 }).toBe(true);
});
test.afterAll(async () => {
  if (servidor && servidor.exitCode === null) await new Promise((ok) => { servidor.once('exit', ok); servidor.kill(); });
  if (casa) fs.rmSync(casa, { recursive: true, force: true, maxRetries: 5 });
});

async function abrir(page) {
  await page.goto(BASE + '?pasta=' + encodeURIComponent(path.join(casa, 'projeto')));
  await expect(page.getByText('LEIA.md').first()).toBeVisible({ timeout: 20000 });
}
const caixa = (page, s) => page.locator(s).boundingBox();

for (const semAgente of [false, true]) {
  test('esconder a lateral nao desmonta a tela' + (semAgente ? ', com o agente fechado' : ''), async ({ page }) => {
    await abrir(page);
    if (semAgente) { await page.locator('#nc-topo').getByText('Agente').click(); await expect(page.locator('#nc-agente')).toBeHidden(); }
    const antes = await caixa(page, '#nc-centro');
    const agente = semAgente ? null : await caixa(page, '#nc-agente');
    await page.locator('#nc-ativ button').first().click();   /* ja' esta' nos arquivos: esconde */
    await expect(page.locator('#nc-lado')).toBeHidden();
    const depois = await caixa(page, '#nc-centro');
    expect(depois.x).toBeLessThan(antes.x);
    expect(depois.width).toBeGreaterThan(antes.width);
    if (!semAgente) expect(await caixa(page, '#nc-agente')).toEqual(agente);
    await page.locator('#nc-ativ button').first().click();   /* e volta */
    await expect(page.locator('#nc-lado')).toBeVisible();
    expect(await caixa(page, '#nc-centro')).toEqual(antes);
  });
}

test('nenhum botao do Nous Code menor que 24 px', async ({ page }) => {
  await abrir(page);
  await page.getByText('LEIA.md').first().click();
  await page.waitForTimeout(800);
  for (let i = 0; i < 3; i++) {
    await page.locator('#nc-ativ button').nth(i).click();
    if (!(await page.locator('#nc-lado').isVisible())) await page.locator('#nc-ativ button').nth(i).click();
    expect(await page.evaluate(() => Array.from(document.querySelectorAll('#nc button,#nc select')).filter((b) => {
      const r = b.getBoundingClientRect();
      return r.width && getComputedStyle(b).visibility === 'visible' && (r.width < 24 || r.height < 24);
    }).map((b) => (b.id || b.className) + ' ' + b.textContent.slice(0, 20)))).toEqual([]);
  }
});
