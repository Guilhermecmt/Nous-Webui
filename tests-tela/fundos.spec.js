/* Fundos: a escolha guardada no Nous vale na tela, sem piscar; o fundo decide claro ou
 * escuro; e a pessoa troca pela janela Fundos (painel "Seu Nous") e pelas licoes. */
const { test, expect } = require('@playwright/test');
const path = require('path');
const { FUNDOS, TEMAS, tema, entrar } = require('./ajuda');

const SAIDA = path.join(__dirname, 'saida', 'fundos');
const [CLARO, ESCURO] = TEMAS;

const variavel = (page, nome) => page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), nome);
const atributo = (page) => page.evaluate(() => document.documentElement.getAttribute('data-nous-paleta'));
const escuro = (page) => page.evaluate(() => document.documentElement.classList.contains('dark') && localStorage.theme === 'dark');
async function abrirFundos(page) {
  await page.locator('#nous-pn-aparencia .nous-fundo-abre').click();
  await expect(page.locator('#nous-fundos')).toBeVisible();
  return page.locator('#nous-fundos');
}
const cor = (id) => { const f = FUNDOS.find((x) => x.id === id); return f[f.modo].acc; };

test('aplica o fundo guardado no Nous: paisagem, cores e modo', async ({ page }) => {
  await entrar(page, tema('mar'), {});
  await expect(page.locator('html')).toHaveAttribute('data-nous-paleta', 'mar');
  expect(await variavel(page, '--nous-acc')).toBe(cor('mar'));
  expect(await escuro(page)).toBe(true);
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundImage)).toContain('/static/nous/mar.webp');
  /* a moldura do Open WebUI nao pode tapar a paisagem */
  const tapa = await page.evaluate(() => [...document.querySelectorAll('.app, .app > div')].map((e) => getComputedStyle(e).backgroundColor));
  expect(tapa.every((c) => c === 'rgba(0, 0, 0, 0)')).toBe(true);
});

test('Serra fica sem atributo', async ({ page }) => {
  await entrar(page, CLARO, {});
  expect(await atributo(page)).toBeNull();
  expect(await variavel(page, '--nous-acc')).toBe(cor('serra'));
  expect(await escuro(page)).toBe(false);
});

test('sem piscar: a ultima escolha vale antes do monitor responder', async ({ page }) => {
  /* o Nous diz mar, mas so' depois de 9 s: ate' la' vale a ultima escolha */
  await page.addInitScript(() => localStorage.setItem('nous-paleta', 'japao'));
  const m = await entrar(page, tema('japao'), { paleta: 'mar', segurarAparencia: true });
  expect(await atributo(page)).toBe('japao');
  m.soltar();
  await expect.poll(() => atributo(page), { timeout: 15000 }).toBe('mar');
});

test('monitor fora do ar: fica a ultima escolha e a tela abre', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('nous-paleta', 'aurora'));
  await entrar(page, tema('aurora'), { aparenciaFora: true });
  expect(await atributo(page)).toBe('aurora');
});

test('escolher na janela Fundos troca na hora e guarda no Nous', async ({ page }) => {
  const m = await entrar(page, CLARO, {});
  const sec = await abrirFundos(page);
  await expect(sec.locator('.nous-cor')).toHaveCount(11);
  await expect(sec.locator('.nous-cor[data-id="serra"]')).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => { window.__semRecarregar = 1; });
  await sec.locator('.nous-cor[data-id="cyberpunk"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-nous-paleta', 'cyberpunk');
  await expect(sec.locator('.nous-cor[data-id="cyberpunk"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await escuro(page)).toBe(true);
  await expect.poll(() => m.paleta).toBe('cyberpunk');
  expect(await page.evaluate(() => window.__semRecarregar)).toBe(1);
  await sec.screenshot({ path: path.join(SAIDA, 'seletor.png') });
});

test('teclado: Enter escolhe o fundo', async ({ page }) => {
  const m = await entrar(page, ESCURO, {});
  await (await abrirFundos(page)).locator('.nous-cor[data-id="praia"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-nous-paleta', 'praia');
  await expect.poll(() => m.paleta).toBe('praia');
});

test('"tema escuro" leva ao ultimo fundo escuro usado, e o claro volta', async ({ page }) => {
  const m = await entrar(page, tema('faroeste'), {});
  await page.evaluate(() => window.NousUI.setTheme('dark'));      /* nunca usou um escuro: Galaxia */
  await expect.poll(() => atributo(page)).toBe('galaxia');
  await page.evaluate(() => window.NousPaleta.escolher('vulcao'));
  await page.evaluate(() => window.NousUI.setTheme('light'));
  await expect.poll(() => atributo(page)).toBe('faroeste');
  await page.evaluate(() => window.NousUI.setTheme('dark'));
  await expect.poll(() => atributo(page)).toBe('vulcao');
  await expect.poll(() => m.paleta).toBe('vulcao');
});

test('tema trocado nos Ajustes do Open WebUI: o fundo acompanha e nao fica em laco', async ({ page }) => {
  const m = await entrar(page, CLARO, {});
  const antes = m.recebidos.length;
  await page.evaluate(() => { localStorage.theme = 'dark'; document.documentElement.classList.remove('light'); document.documentElement.classList.add('dark'); });
  await expect.poll(() => atributo(page)).toBe('galaxia');
  await page.waitForTimeout(800);
  expect(m.recebidos.slice(antes).filter((c) => c === '/aparencia').length).toBe(1);
  expect(await escuro(page)).toBe(true);
});

test('paleta antiga guardada abre a Serra e avisa uma vez dos fundos', async ({ page }) => {
  await page.addInitScript(() => { if (!localStorage.getItem('nous-paleta')) localStorage.setItem('nous-paleta', 'pitaya'); });
  await entrar(page, CLARO, {});
  expect(await atributo(page)).toBeNull();
  const aviso = page.locator('.nous-toast', { hasText: '11 fundos' });
  /* a dica de primeiro uso vem antes */
  await page.waitForTimeout(3000);
  await page.keyboard.press('Escape');
  await expect(aviso).toBeVisible({ timeout: 20000 });
  await aviso.getByRole('button', { name: 'Escolher o meu' }).click();
  await expect(page.locator('#nous-fundos')).toBeVisible();
  await page.reload();
  await expect(page.locator('#nous-pn')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(4000);
  await expect(aviso).toHaveCount(0);
});

test('paineis sem transparencia: liga, fica guardado e tira a paisagem de tras', async ({ page }) => {
  await entrar(page, tema('mar'), {});
  const vidro = () => page.locator('#nous-pn').evaluate((e) => { const c = getComputedStyle(e); return [c.backgroundColor, c.backgroundImage]; });
  expect((await vidro())[1]).toContain('vidro-mar.webp');
  await (await abrirFundos(page)).locator('.nous-cores-sol input').check();
  expect(await vidro()).toEqual(['rgb(3, 43, 51)', 'none']);
  await page.reload();
  await expect(page.locator('#nous-pn')).toBeVisible({ timeout: 30000 });
  expect((await vidro())[1]).toBe('none');
});

test('licao dos fundos nos Primeiros passos', async ({ page }) => {
  await entrar(page, CLARO, {});
  await page.evaluate(() => window.NousPrimeiros.abrirLicoes({ sempre: true }));
  const jan = page.locator('#nous-pp-jan');
  await expect(jan).toBeVisible();
  for (let i = 0; i < 10; i++) {
    if (await jan.locator('h3', { hasText: 'Escolha o fundo' }).count()) break;
    await jan.locator('[data-x=prox]').click();
  }
  await expect(jan.locator('.nous-cor')).toHaveCount(11);
  await jan.locator('.nous-cor[data-id="floresta"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-nous-paleta', 'floresta');
});

test('nada sai para a internet ao abrir', async ({ page }) => {
  const fora = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (/^http/.test(u.protocol) && !/^(127\.0\.0\.1|localhost)$/.test(u.hostname)) fora.push(r.url()); });
  await entrar(page, CLARO, {});
  await page.waitForTimeout(3000);
  expect(fora).toEqual([]);
  expect(await page.evaluate(() => document.fonts.check('16px "Instrument Sans"'))).toBe(true);
});

/* O Open WebUI filtrava sugestoes prontas a cada letra, e o campo pulava de lugar. */
test('escrever na tela inicial nao move o campo nem mostra sugestoes', async ({ page }) => {
  await entrar(page, CLARO, {});
  await page.evaluate(() => window.NousProgresso.setVeterano(true));
  await expect(page.locator('#nous-pp-cartoes')).toHaveCount(0);
  const campo = page.locator('#message-input-container');
  const topo = async () => Math.round((await campo.boundingBox()).y);
  await expect(page.locator('#nous-ini')).toBeVisible();
  await page.waitForTimeout(800);
  const antes = await topo();
  for (const t of ['P', 'Pode c', 'Explicar', 'xqzw']) {
    await page.locator('#chat-input').fill(t);
    await page.waitForTimeout(500);
    expect(await topo(), t).toBe(antes);
    expect(await page.locator('.waterfall:visible').count(), t).toBe(0);
  }
});
