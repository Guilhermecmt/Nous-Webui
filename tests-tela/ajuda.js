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

/* As dicas ja' vistas ficam na conta, no servidor, e todos os testes entram com a mesma
 * conta: um teste mudava as dicas do outro, conforme a ordem. Aqui cada pagina tem o seu
 * progresso: sem dicas, ou o que o teste pedir em `dicas`. */
async function progressoProprio(page, dicas) {
  let nousTour = Object.assign({ v: 1, t: 1, pular: true, vistos: {}, licao: 0, veterano: true }, dicas);
  await page.route(/\/api\/v1\/users\/user\/settings(\/update)?$/, async (r) => {
    if (r.request().method() === 'GET') {
      try {
        const resp = await r.fetch();
        return await r.fulfill({ response: resp, json: Object.assign({}, await resp.json(), { nousTour }) });
      } catch (e) {
        if (page.isClosed() || /closed|disposed|Target/.test(String(e))) return undefined;   /* o teste acabou no meio do pedido */
        throw e;
      }
    }
    const corpo = r.request().postDataJSON() || {};
    if (!corpo.nousTour) return r.continue();
    nousTour = corpo.nousTour;
    return r.fulfill({ json: { nousTour } });
  });
}

/* uma conversa pronta na conta de teste; pares = [quem, texto] na ordem. Devolve o id */
async function criarConversa(titulo, pares) {
  const msgs = pares.map(([role, content], i) => ({ id: 'm' + (i + 1), role, content, parentId: i ? 'm' + i : null, childrenIds: pares[i + 1] ? ['m' + (i + 2)] : [],
    timestamp: 1766000000 + i, ...(role === 'user' ? { models: ['modelo-a'] } : { model: 'modelo-a', modelName: 'Modelo A', done: true }) }));
  const r = await fetch('http://127.0.0.1:8082/api/v1/chats/new', { method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.NOUS_TELA_TOKEN },
    body: JSON.stringify({ chat: { title: titulo, models: ['modelo-a'], messages: msgs,
      history: { currentId: 'm' + msgs.length, messages: Object.fromEntries(msgs.map((m) => [m.id, m])) } } }) });
  return (await r.json()).id;
}

/* tamanho: tela estreita (o painel comeca fechado); area: so' muda o tamanho da janela */
async function entrar(page, tema, monitor, tamanho, comAssistente, area) {
  const m = await ligarMonitor(page, Object.assign({ paleta: tema.paleta }, monitor));
  await progressoProprio(page, monitor && monitor.dicas);
  if (tamanho || area) await page.setViewportSize(tamanho || area);
  await page.addInitScript(([token, versao, pula]) => {
    localStorage.setItem('token', token);
    localStorage.setItem('version', versao);
    if (pula) sessionStorage.setItem('nous-wizard-skip', '1');
  }, [process.env.NOUS_TELA_TOKEN, process.env.NOUS_TELA_VERSAO, !comAssistente]);
  await page.goto('/');
  /* em tela estreita o painel comeca fechado e so' a coruja aparece */
  await expect(page.locator(tamanho ? '#nous-pn-alca' : '#nous-pn')).toBeVisible({ timeout: 30000 });
  if (!m.segurarAparencia) await expect(page.locator('html')).toHaveClass(FUNDOS.find((f) => f.id === m.paleta).modo === 'escuro' ? /(^|\s)dark(\s|$)/ : /^(?!.*\bdark\b)/);
  /* o Open WebUI ainda poe o foco na caixa do chat depois de montar a tela: sem esperar,
   * esse foco atrasado cai no meio dos testes de teclado */
  if (!tamanho && !comAssistente) await expect(page.locator('#chat-input')).toBeFocused({ timeout: 15000 });
  return m;
}

module.exports = { criarConversa, FUNDOS, TEMAS, tema, entrar };
