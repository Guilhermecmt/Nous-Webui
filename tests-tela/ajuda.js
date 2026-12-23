/* O que os testes de tela dividem: entrar no Nous num tema e medir o contraste. */
const { expect } = require('@playwright/test');
const { ligarMonitor } = require('./monitor-falso');

const FUNDOS = require('../branding/fundos.json').fundos;

/* um fundo com o que os testes conferem dele; `janela` e' o vidro das janelas */
function tema(id) {
  const f = FUNDOS.find((x) => x.id === id);
  return { nome: id, paleta: id, modo: f.modo, janela: 'rgba(' + f.vidro.split(',').join(', ') + ', 0.94)' };
}
/* um claro e um escuro, para os testes que so' precisam dos dois modos */
const TEMAS = [tema('serra'), tema('galaxia')];

/* tamanho: tela estreita (o painel comeca fechado); area: so' muda o tamanho da janela */
async function entrar(page, tema, monitor, tamanho, comAssistente, area) {
  const m = await ligarMonitor(page, Object.assign({ paleta: tema.paleta }, monitor));
  if (tamanho || area) await page.setViewportSize(tamanho || area);
  await page.addInitScript(([token, versao, pula]) => {
    localStorage.setItem('token', token);
    localStorage.setItem('version', versao);
    if (pula) sessionStorage.setItem('nous-wizard-skip', '1');
  }, [process.env.NOUS_TELA_TOKEN, process.env.NOUS_TELA_VERSAO, !comAssistente]);
  await page.goto('/');
  /* em tela estreita o painel comeca fechado e so' a coruja aparece */
  await expect(page.locator(tamanho ? '#nous-pn-alca' : '#nous-pn')).toBeVisible({ timeout: 30000 });
  if (!m.atrasoAparencia) await expect(page.locator('html')).toHaveClass(FUNDOS.find((f) => f.id === m.paleta).modo === 'escuro' ? /(^|\s)dark(\s|$)/ : /^(?!.*\bdark\b)/);
  /* o Open WebUI ainda poe o foco na caixa do chat depois de montar a tela: sem esperar,
   * esse foco atrasado cai no meio dos testes de teclado */
  if (!tamanho && !comAssistente) await expect(page.locator('#chat-input')).toBeFocused({ timeout: 15000 });
  return m;
}

module.exports = { FUNDOS, TEMAS, tema, entrar };
