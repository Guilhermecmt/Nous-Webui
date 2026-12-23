/* Usabilidade: o que a pessoa sente ao usar. O campo parado enquanto se escreve, claro e
 * escuro e os fundos a vista, Esc e teclado em toda janela, letra e botao de tamanho que
 * se le' e se acerta, e a tela que percebe quando ficou numa versao velha. */
const { test, expect } = require('@playwright/test');
const { FUNDOS, TEMAS, tema, entrar, criarConversa } = require('./ajuda');

const [CLARO, ESCURO] = TEMAS;
const atributo = (page) => page.evaluate(() => document.documentElement.getAttribute('data-nous-paleta') || 'serra');
const topo = async (page, sel) => Math.round((await page.locator(sel).boundingBox()).y);

/* ------------------------------------------------ o campo nao anda */
for (const [w, h] of [[1920, 1080], [1366, 768], [1280, 720], [900, 640]]) {
  test('texto de varias linhas: a saudacao e o campo ficam parados em ' + w + 'x' + h, async ({ page }) => {
    await entrar(page, CLARO, {}, w < 1100 ? { width: w, height: h } : null, false, { width: w, height: h });
    await expect(page.locator('#nous-pp-cartoes')).toHaveCount(0);
    await expect(page.locator('#nous-ini')).toBeVisible({ timeout: 20000 });
    await page.waitForTimeout(800);
    const campo = page.locator('#chat-input');
    await campo.click();
    const antes = [await topo(page, '#nous-ini'), await topo(page, '#message-input-container')];
    for (let i = 0; i < 24; i++) { await page.keyboard.type('linha ' + i); await page.keyboard.press('Shift+Enter'); }
    await page.waitForTimeout(400);
    expect([await topo(page, '#nous-ini'), await topo(page, '#message-input-container')]).toEqual(antes);
    /* o botao de enviar continua na tela: quem rola e' o texto, dentro do campo */
    const c = await page.locator('#message-input-container').boundingBox();
    expect(c.y + c.height).toBeLessThanOrEqual(h);
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Delete');
    await page.waitForTimeout(400);
    expect([await topo(page, '#nous-ini'), await topo(page, '#message-input-container')]).toEqual(antes);
  });
}

/* ------------------------------------------------ claro, escuro e fundos a vista */
for (const [w, h] of [[1366, 768], [1280, 720]]) {
  test('Claro, Escuro e os fundos aparecem no painel sem rolar em ' + w + 'x' + h, async ({ page }) => {
    const m = await entrar(page, CLARO, {}, null, false, { width: w, height: h });
    const sec = page.locator('#nous-pn-aparencia');
    const claro = sec.getByRole('button', { name: 'Claro' }), escuro = sec.getByRole('button', { name: 'Escuro' });
    for (const b of [claro, escuro, sec.locator('.nous-fundo-abre')]) await expect(b).toBeInViewport({ ratio: 1 });
    await expect(claro).toHaveAttribute('aria-pressed', 'true');
    await escuro.click();
    await expect(page.locator('html')).toHaveClass(/(^|\s)dark(\s|$)/);
    await expect(escuro).toHaveAttribute('aria-pressed', 'true');
    await expect(claro).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(() => m.paleta).toBe('galaxia');
    await claro.click();
    await expect.poll(() => m.paleta).toBe('serra');
  });
}

test('a janela Fundos mostra os 11, separados em claros e escuros', async ({ page }) => {
  const m = await entrar(page, CLARO, {}, null, false, { width: 1366, height: 768 });
  await page.locator('#nous-pn-aparencia .nous-fundo-abre').click();
  const jan = page.locator('#nous-fundos');
  await expect(jan).toBeVisible();
  await expect(jan.locator('.nous-cor')).toHaveCount(11);
  for (const modo of ['claro', 'escuro']) {
    const ids = await jan.locator('.nous-cores[data-modo=' + modo + '] .nous-cor').evaluateAll((l) => l.map((b) => b.dataset.id));
    expect(ids).toEqual(FUNDOS.filter((f) => f.modo === modo).map((f) => f.id));
  }
  await jan.locator('.nous-cor[data-id=aurora]').click();
  await expect.poll(() => m.paleta).toBe('aurora');
  await expect(jan).toBeVisible();   /* da' para experimentar varios sem reabrir */
  await page.keyboard.press('Escape');
  await expect(jan).toBeHidden();
  await expect(page.locator('#nous-pn-aparencia .nous-fundo-abre')).toBeFocused();
});

test('com o painel fechado ha um botao de fundos na tela', async ({ page }) => {
  await entrar(page, CLARO, {});
  await expect(page.locator('#nous-fundo-alca')).toBeHidden();
  await page.locator('#nous-pn-fechar').click();
  await page.locator('#nous-fundo-alca').click();
  await expect(page.locator('#nous-fundos')).toBeVisible();
  await page.locator('#nous-fundos').getByRole('button', { name: 'Escuro', exact: true }).click();
  expect(await atributo(page)).toBe('galaxia');
});

/* ------------------------------------------------ toda janela obedece ao teclado */
const JANELAS = [
  ['agenda', '#nous-ag', '[data-abre=nous-agenda-open]'], ['modelos', '#nous-store', '[data-abre=nous-store-open]'],
  ['galeria', '#nous-gal-box', '[data-abre=nous-gallery-open]'], ['voz', '#nous-voice-box', '[data-abre=nous-voice-open]'],
  ['documentos', '#nous-dc', '#nous-pn [data-abre=nous-docs-open]'], ['editor de fotos', '#nous-ed-ov', '[data-abre=nous-editor-open]'],
  ['memorias', '#nous-mem-panel', '#nous-pn-mem-ver'],
];
for (const [nome, caixa, botao] of JANELAS) {
  test(nome + ': foco entra, Esc fecha e o foco volta', async ({ page }) => {
    await entrar(page, ESCURO, {}, null, false, { width: 1366, height: 768 });
    const b = page.locator(botao).first();
    await b.focus();
    await page.keyboard.press('Enter');
    const jan = page.locator(caixa);
    await expect(jan).toBeVisible();
    await expect(jan).toHaveAttribute('role', 'dialog');
    expect(await jan.evaluate((e) => !!(e.getAttribute('aria-label') || document.getElementById(e.getAttribute('aria-labelledby'))))).toBe(true);
    const dentro = () => jan.evaluate((e) => e.contains(document.activeElement));
    await expect.poll(dentro).toBe(true);
    if (nome !== 'memorias') for (let i = 0; i < 45; i++) {
      await page.keyboard.press(i % 7 === 6 ? 'Shift+Tab' : 'Tab');
      expect(await dentro(), 'Tab ' + i).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(jan).toBeHidden();
    await expect(b).toBeFocused();
  });
}

/* a dica era marcada 600 ms antes de aparecer: abrindo uma janela nesse meio tempo, ela
 * surgia por cima, apontando para um campo que nao se via, e tomava o Esc para si */
test('a dica de boas-vindas nao aparece por cima de uma janela aberta', async ({ page }) => {
  await entrar(page, CLARO, { dicas: { pular: false } });
  await expect(page.locator('#nous-tour-card')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => window.NousPaleta.abrir());
  await expect(page.locator('#nous-tour-card')).toHaveCount(0, { timeout: 4000 });   /* recua */
  await page.keyboard.press('Escape');
  await expect(page.locator('#nous-fundos')).toBeHidden();
  /* marcada de novo, mas ainda fora da tela: e' agora que a janela abre */
  const porCima = await page.evaluate(() => new Promise((ok) => {
    let abriu = 0, viu = false;
    const v = setInterval(() => {
      const carta = !!document.getElementById('nous-tour-card');
      if (!abriu && window.NousTour.ocupado() && !carta) { abriu = performance.now(); window.NousPaleta.abrir(); return; }
      if (abriu && carta) viu = true;
      if (abriu && performance.now() - abriu > 1400) { clearInterval(v); ok(viu); }
    }, 10);
  }));
  expect(porCima).toBe(false);
  await page.keyboard.press('Escape');
  await expect(page.locator('#nous-fundos')).toBeHidden();
  await expect(page.locator('#nous-tour-card')).toBeVisible({ timeout: 8000 });   /* volta quando a tela fica livre */
});

/* ------------------------------------------------ tamanho de letra e de botao */
const MEDIR = (sel) => {
  const raiz = document.querySelector(sel), ruim = [];
  const nome = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '.' + String(e.className).split(' ')[0]) + ' "' + (e.textContent || e.value || '').trim().slice(0, 24) + '"';
  raiz.querySelectorAll('*').forEach((e) => {
    const r = e.getBoundingClientRect(), c = getComputedStyle(e);
    if (!r.width || !r.height || c.visibility === 'hidden') return;
    if ([...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(c.fontSize) < 12) ruim.push('letra ' + c.fontSize + ' ' + nome(e));
    if (e.matches('button') && (r.width < 24 || r.height < 24)) ruim.push('botao ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' ' + nome(e));
    if (e.matches('button,input:not([type=hidden]),select,textarea') && !e.labels?.length && !e.getAttribute('aria-label') && !e.title && !e.placeholder && !(e.matches('button') && e.textContent.trim())) ruim.push('sem nome ' + nome(e));
  });
  return ruim;
};
const TODAS = JANELAS.concat([
  ['diagnostico', '#nous-dg', '[data-abre=nous-diag-open]'], ['habilidades', '#nous-sk', '[data-abre=nous-skills-open]'],
  ['e-mail', '#nous-em', '[data-abre=nous-email-open]'], ['formularios', '#nous-pdf', '[data-abre=nous-pdf-open]'],
  ['comparar', '#nous-cp', '[data-abre=nous-cmp-open]'], ['pesquisas', '#nous-rp', '[data-abre=nous-reports-open]'],
  ['celular', '#nous-cel', '[data-abre=nous-cel-open]'], ['mensageiros', '#nous-msg', '[data-abre=nous-msg-open]'],
]);
test('letra de 12 px para cima, botao de 24 px para cima e tudo com nome, em todas as janelas', async ({ page }) => {
  test.setTimeout(120000);
  await entrar(page, CLARO, {}, null, false, { width: 1366, height: 768 });
  const ruins = {};
  await page.waitForTimeout(1500);
  const painel = await page.evaluate(MEDIR, '#nous-pn');
  if (painel.length) ruins.painel = painel;
  for (const [nome, caixa, botao] of TODAS) {
    await page.locator(botao).first().click();
    await expect(page.locator(caixa), nome).toBeVisible();
    await page.waitForTimeout(500);
    const r = await page.evaluate(MEDIR, caixa);
    if (r.length) ruins[nome] = r;
    await page.keyboard.press('Escape');
    await expect(page.locator(caixa), nome).toBeHidden();
  }
  expect(ruins).toEqual({});
});

/* ------------------------------------------------ a tela percebe a versao nova */
test('versao nova com a tela inicial parada: recarrega sozinha', async ({ page }) => {
  await entrar(page, CLARO, {});
  await page.evaluate(() => { window.__velha = 1; });
  await page.route('**/static/nous/versao.json*', (r) => r.fulfill({ json: { versao: 'outra' } }), { times: 1 });
  await page.evaluate(() => window.NousVersao.conferir());
  await expect.poll(() => page.evaluate(() => window.__velha).catch(() => 1), { timeout: 15000 }).toBeUndefined();
});

test('versao nova com texto escrito: avisa, nao apaga, e recarrega quando a pessoa manda', async ({ page }) => {
  await entrar(page, CLARO, {});
  await page.locator('#chat-input').fill('uma pergunta pela metade');
  await page.evaluate(() => { window.__velha = 1; });
  await page.route('**/static/nous/versao.json*', (r) => r.fulfill({ json: { versao: 'outra' } }), { times: 1 });
  await page.evaluate(() => window.NousVersao.conferir());
  const aviso = page.locator('.nous-toast', { hasText: 'atualizado' });
  await expect(aviso).toBeVisible();
  await expect(page.locator('#chat-input')).toHaveText('uma pergunta pela metade');
  expect(await page.evaluate(() => window.__velha)).toBe(1);
  await aviso.getByRole('button').click();
  await expect.poll(() => page.evaluate(() => window.__velha).catch(() => 1), { timeout: 15000 }).toBeUndefined();
});

test('mesma versao: nada acontece', async ({ page }) => {
  await entrar(page, CLARO, {});
  await page.evaluate(() => { window.__velha = 1; return window.NousVersao.conferir(); });
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => window.__velha)).toBe(1);
  await expect(page.locator('.nous-toast', { hasText: 'atualizado' })).toHaveCount(0);
});

/* ------------------------------------------------ outros acertos */
test('o aviso rapido nao cobre o campo de mensagem nem a janela de memorias', async ({ page }) => {
  await entrar(page, CLARO, {}, null, false, { width: 1366, height: 768 });
  await page.locator('#nous-pn-mem-ver').click();
  await page.evaluate(() => { NousUI.toast('Aviso de teste, com um texto de tamanho comum', { ms: 9000 }); });
  await page.waitForTimeout(400);
  const a = await page.locator('.nous-toast').boundingBox();
  for (const s of ['#message-input-container', '#nous-mem-panel', '#nous-pn']) {
    const b = await page.locator(s).boundingBox();
    expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y, s).toBe(true);
  }
});

test('celular: a coruja e a ajuda nao ficam em cima da conversa', async ({ page }) => {
  const id = await criarConversa('Uma conversa com um titulo bem comprido para o topo do celular', [['user', 'Oi'], ['assistant', 'Um parágrafo de resposta. '.repeat(120)]]);
  await entrar(page, CLARO, {}, { width: 390, height: 844 });
  await page.goto('/c/' + id);
  await expect(page.locator('#message-m2')).toBeVisible({ timeout: 20000 });
  const coruja = page.locator('#nous-pn-alca');
  await expect(coruja).toBeVisible();
  await expect(page.locator('#nous-pp-aj')).toBeHidden();
  const c = await coruja.boundingBox();
  expect(c.y + c.height).toBeLessThanOrEqual(56);
  /* na barra do topo ela tambem nao cobre nenhum botao */
  const cobertos = await page.evaluate((c) => Array.from(document.querySelectorAll('nav button')).filter((b) => {
    const r = b.getBoundingClientRect();
    return r.width && r.left < c.x + c.width && c.x < r.right && r.top < c.y + c.height && c.y < r.bottom;
  }).map((b) => b.id || b.getAttribute('aria-label') || b.className), c);
  expect(cobertos).toEqual([]);
  await coruja.click();
  await expect(page.locator('#nous-pn-titulo')).toBeVisible();
});

test('galeria: album pedido numa caixa do Nous, e filtro vazio diz que e\' o filtro', async ({ page }) => {
  await entrar(page, CLARO, { });
  const pedidos = [];
  await page.route(/:899\d\/gallery(\?.*)?$/, (r) => r.fulfill({ headers: { 'Access-Control-Allow-Origin': '*' },
    json: { images: [{ id: 'a1', created_at: 1766000000, size: 1000, exists: true, fav: false, album: 'Viagem' }], albums: ['Viagem'] } }));
  await page.route(/:899\d\/gallery\/meta$/, (r) => {
    if (r.request().method() === 'POST') pedidos.push(r.request().postDataJSON());
    return r.fulfill({ headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }, json: { ok: true } });
  });
  let caixaDoNavegador = 0;
  page.on('dialog', (d) => { caixaDoNavegador++; d.dismiss(); });
  await page.locator('#nous-pn [data-abre="nous-gallery-open"]').last().click();
  const card = page.locator('.nous-gal-card');
  await expect(card).toBeVisible();
  await card.hover();
  await card.locator('.nous-gal-btn-alb').click();
  const campo = page.getByRole('dialog', { name: 'Pôr num álbum' }).getByRole('combobox');
  await expect(campo).toBeFocused();
  await expect(campo).toHaveValue('Viagem');
  await campo.fill('Família');
  await campo.press('Enter');
  await expect.poll(() => pedidos).toEqual([{ id: 'a1', album: 'Família' }]);
  expect(caixaDoNavegador).toBe(0);
  await expect(page.locator('#nous-gal-box')).toBeVisible();
  await page.locator('.nous-gal-chip', { hasText: 'Favoritas' }).click();
  await expect(page.locator('.nous-gal-empty')).toContainText('Nenhuma favorita');
});
