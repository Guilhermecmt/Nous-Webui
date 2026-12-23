/* As outras paginas do Open WebUI (Espaco de Trabalho, Notas, Administracao, Calendario):
 * o texto fica no vidro, legivel, e nada passa por baixo do painel "Seu Nous". */
const { test, expect } = require('@playwright/test');
const path = require('path');
const { tema, entrar } = require('./ajuda');
const { medirLeitura, reprovados } = require('./leitura');

/* cada pagina e um pedaco do conteudo dela: sem esperar por ele, a medida pegaria a tela ainda carregando */
const PAGINAS = {
  '/workspace/models': 'text=Nenhum modelo encontrado',
  '/workspace/prompts': 'text=Nenhum prompt encontrado',
  '/admin/users/overview': 'text=teste@exemplo.com',
  '/admin/settings/general': 'text=Compartilhamento com a comunidade',
  '/notes': 'text=Sem Notas',
  '/calendar': '#main-content .auto-rows-fr button span',
  '/playground': '#main-content textarea',
};

/* Os dias de fora do mes sao apagados de proposito pelo Open WebUI. */
async function semDiasDeFora(page) {
  await page.addStyleTag({ content: '#main-content button.opacity-40 span, #main-content .grid-cols-7 .text-gray-300 { visibility: hidden; }' });
}

for (const f of ['serra', 'galaxia', 'mar', 'praia', 'cyberpunk', 'vulcao']) {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    test('paginas em ' + f + ' ' + w, async ({ page }) => {
      test.setTimeout(240000);
      const area = { width: w, height: h };
      await page.addInitScript(() => { localStorage.setItem('nous-fundos-visto', '1'); });
      await entrar(page, tema(f), {}, w < 1280 ? area : undefined, false, area);
      for (const [p, conteudo] of Object.entries(PAGINAS)) {
        await page.goto(p);
        await expect(page.locator(conteudo).first(), p).toBeVisible({ timeout: 25000 });
        await semDiasDeFora(page);
        /* a pagina abre aos poucos (janela de Ajustes com animacao): vale o estado final */
        await expect(async () => {
          const lista = await medirLeitura(page);
          expect(lista.length, p).toBeGreaterThan(5);
          expect(reprovados(lista), p).toEqual([]);
        }).toPass({ timeout: 25000, intervals: [700] });
        const folha = page.locator('#main-content > div:not(#chat-container)').first();
        /* os Ajustes sao uma janela por cima da conversa: nao tem folha propria */
        if (p !== '/admin/settings/general') {
          expect(await folha.evaluate((e) => getComputedStyle(e).backgroundImage), p).toContain('vidro-' + f);
          const painel = page.locator('#nous-pn:not(.nous-pn-off)');
          if (w > 1280 && await painel.count()) {
            const [a, b] = [await folha.boundingBox(), await painel.boundingBox()];
            expect(a.x + a.width, p).toBeLessThanOrEqual(b.x);
          }
        }
        await page.screenshot({ path: path.join(__dirname, 'saida', 'leitura', 'pagina-' + f + p.replace(/\//g, '-') + '-' + w + '.png') });
      }
    });
  }
}

/* O "X" que tira um anexo e' branco com letra preta em qualquer fundo; e quem tem cor
 * propria de passar o mouse continua com ela. */
for (const f of ['serra', 'galaxia', 'vulcao']) {
  test('botao de tirar anexo aparece em ' + f, async ({ page }) => {
    await entrar(page, tema(f), {});
    const cores = await page.evaluate(() => {
      const b = document.createElement('button');
      b.className = 'bg-white text-black border border-white rounded-full';
      document.querySelector('#message-input-container').append(b);
      const c = getComputedStyle(b);
      return [c.backgroundColor, c.color];
    });
    expect(cores).toEqual(['rgb(255, 255, 255)', 'rgb(0, 0, 0)']);
  });
}
