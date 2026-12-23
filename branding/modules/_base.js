/* =====================================================================
   Nous - pecas comuns dos paineis (v2.9). Carrega antes dos outros modulos
   (o "_" ordena primeiro) e acrescenta ao window.NousUI:
     toast(texto, {acao, rotulo, tipo: 'ok'|'erro'|'info', ms})
         aviso no canto, com botao opcional ("Desfazer"); some sozinho
     confirmar(texto, {ok, cancelar, perigo, titulo}) -> Promise<boolean>
         caixa no visual do Nous (no lugar do confirm() cinza do navegador);
         o botao repete o verbo ("Apagar", nao "OK")
     dialogo({id, titulo, largura, cabeca, antesDoCorpo, aoMontar, aoFechar})
         -> {montar, abrir, fechar, aberto, repintar}
         janela do Nous que acompanha o tema: Esc e clique fora fecham, o foco
         fica preso dentro e volta ao botao que abriu
     janela(caixa, {titulo, esc, foco}) -> {abriu, fechou}
         o mesmo Esc e o mesmo foco para as janelas que montam o proprio HTML
     qtd(n, 'pagina', 'paginas') -> "1 pagina", "3 paginas"
   Tema: --nd-* no :root e no .dark da' as cores dos dois temas, a partir dos
   tokens --pn-* do painel. --nd-tom e' o "branco" dos tons translucidos:
   rgba(var(--nd-tom),.07) e' claro sobre o escuro e escuro sobre o claro.
   ===================================================================== */
(function () {
	'use strict';

	var g = 'rgba(var(--nous-acc-rgb),';
	/* as janelas que montam o proprio HTML (as outras usam dialogo()) */
	var JANELAS = ['#nous-ag', '#nous-store', '#nous-gal-box', '#nous-voice-box', '#nous-dc', '#nous-mem-panel', '#nous-ed-ov'];
	var FECHAR = ['.nous-dlg-x', '#nous-ag-close', '#nous-ag-gear', '#nous-store-close', '#nous-gal-close', '#nous-voice-close', '#nous-dc-close', '#nous-mem-close'];

	function injectStyle() {
		if (document.getElementById('nous-base-style')) return;
		var st = document.createElement('style');
		st.id = 'nous-base-style';
		st.textContent =
			/* cores: as da paleta escolhida (--nous-*, nous-paletas.css; ver NousPaleta no
			 * nous-loader.js). --nd-texto-ouro e' a cor da paleta que se le' em cima do
			 * fundo. --nd-tom e' a cor do texto, para os tons translucidos.
			 * No claro, o texto miudo (apagado, ouro, perigo, ok) e' um tom mais forte que o
			 * da paleta: aqui ele fica em cima de fundo tingido (etiquetas, botoes). */
			':root{--nd-bg:var(--nous-bg);--nd-alto:var(--nous-alto);--nd-linha:var(--nous-linha);' +
			'--nd-ouro:var(--nous-acc);--nd-texto-ouro:color-mix(in srgb,var(--nous-acc-txt) 80%,var(--nous-txt));--nd-txt:var(--nous-txt);' +
			'--nd-mut:color-mix(in srgb,var(--nous-mut) 78%,var(--nous-txt));--nd-perigo:color-mix(in srgb,var(--nous-perigo) 82%,#000);' +
			'--nd-ok:color-mix(in srgb,var(--nous-ok) 85%,#000);--nd-azul:#35589c;--nd-campo:#fff;' +
			'--nd-tom:var(--nous-txt-rgb);--nd-esquema:light;--nd-veu:rgba(40,30,10,.38);--nd-sombra:rgba(60,45,15,.28)}' +
			'.dark{--nd-texto-ouro:var(--nous-acc-txt);--nd-mut:var(--nous-mut);--nd-perigo:var(--nous-perigo);--nd-ok:var(--nous-ok);' +
			'--nd-azul:#9db8ee;--nd-campo:rgba(0,0,0,.3);--nd-esquema:dark;--nd-veu:rgba(0,0,0,.55);--nd-sombra:rgba(0,0,0,.55)}' +

			/* no alto e no meio da area do chat: embaixo ele tapava o campo de mensagem */
			'#nous-toasts{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:10050;display:flex;' +
			'flex-direction:column;gap:8px;align-items:center;pointer-events:none;width:max-content;max-width:min(92vw,560px)}' +
			'body.nous-pn-fixo #nous-toasts{left:calc((100% - var(--pn-w))/2);max-width:min(560px,calc(100vw - var(--pn-w) - 32px))}' +
			'.nous-toast{pointer-events:auto;display:flex;align-items:center;gap:10px;padding:9px 12px 9px 14px;border-radius:12px;' +
			'font:500 13px var(--nous-letra);color:var(--nd-txt);background:var(--nous-vidro-janela);-webkit-backdrop-filter:var(--nous-desfoque);backdrop-filter:var(--nous-desfoque);border:1px solid ' + g + '.45);' +
			'box-shadow:0 10px 30px var(--nd-sombra);animation:nous-toast-in .18s ease-out}' +
			'.nous-toast.erro{border-color:rgba(220,80,80,.6)}.nous-toast.erro .nous-toast-i{color:var(--nd-perigo)}' +
			'.nous-toast-i{color:var(--nd-texto-ouro);font-weight:700}' +
			'.nous-toast button{border:1px solid ' + g + '.5);background:' + g + '.18);color:var(--nd-texto-ouro);border-radius:8px;' +
			'padding:4px 10px;font:600 12px var(--nous-letra);cursor:pointer}.nous-toast button:hover{background:' + g + '.32)}' +
			'.nous-toast.sai{opacity:0;transform:translateY(-6px);transition:all .2s}' +
			'@keyframes nous-toast-in{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}' +
			'#nous-cf-ov{position:fixed;inset:0;z-index:10040;background:var(--nd-veu);display:flex;align-items:center;justify-content:center;' +
			'}' +
			'#nous-cf{width:380px;max-width:90vw;padding:18px 18px 14px;border-radius:16px;background:var(--nous-vidro-janela);-webkit-backdrop-filter:var(--nous-desfoque);backdrop-filter:var(--nous-desfoque);' +
			'border:1px solid ' + g + '.45);box-shadow:0 16px 48px var(--nd-sombra);font:13px/1.55 var(--nous-letra);color:var(--nd-txt)}' +
			'#nous-cf h3{margin:0 0 6px;font:600 16px var(--nous-letra);letter-spacing:-.01em;color:var(--nd-txt)}' +
			'#nous-cf p{margin:0 0 14px;opacity:.85}#nous-cf .nous-cf-row{display:flex;gap:8px;justify-content:flex-end}' +
			'#nous-cf button{padding:7px 14px;border-radius:9px;cursor:pointer;font:600 13px var(--nous-letra);' +
			'border:1px solid ' + g + '.45);background:transparent;color:var(--nd-texto-ouro)}' +
			'#nous-cf button.ok{background:' + g + '.25)}#nous-cf button.ok:hover{background:' + g + '.4)}' +
			'#nous-cf button.ok.perigo{background:rgba(200,60,60,.14);border-color:rgba(220,80,80,.6);color:var(--nd-perigo)}' +
			'#nous-cf button.ok.perigo:hover{background:rgba(200,60,60,.28)}' +
			'#nous-cf button:focus-visible{outline:2px solid var(--nd-ouro);outline-offset:2px}' +

			/* dialogo: a moldura e as pecas que as janelas repetiam */
			'.nous-dlg-ov{position:fixed;inset:0;z-index:10001;background:var(--nd-veu);display:flex;align-items:center;' +
			'justify-content:center;}.nous-dlg-ov.nous-hidden{display:none}' +
			'.nous-dlg{width:500px;max-width:95vw;max-height:88vh;overflow-y:auto;font:13px/1.55 var(--nous-letra);color:var(--nd-txt);' +
			'background:var(--nous-vidro-janela);-webkit-backdrop-filter:var(--nous-desfoque);backdrop-filter:var(--nous-desfoque);border:1px solid ' + g + '.4);border-radius:16px;box-shadow:0 16px 48px var(--nd-sombra);outline:none}' +
			'.nous-dlg-head{display:flex;align-items:center;padding:14px 16px 10px;border-bottom:1px solid var(--nd-linha)}' +
			'.nous-dlg-tit{flex:1;font:600 16px var(--nous-letra);letter-spacing:-.01em;color:var(--nd-txt)}' +
			/* o "fechar" de toda janela: do tamanho de um dedo, sempre igual */
			FECHAR.join(',') + '{display:inline-grid;place-items:center;flex:none;width:34px;height:34px;margin:-6px -6px -6px 0;padding:0;' +
			'border:0;border-radius:9px;background:none;color:var(--nd-mut);font-size:17px;line-height:1;cursor:pointer}' +
			FECHAR.join(':hover,') + ':hover{background:rgba(var(--nd-tom),.09);color:var(--nd-txt)}' +
			JANELAS.map(function (j) { return j + ' :is(button,a,select,summary,input[type=checkbox],input[type=range]):focus-visible'; }).join(',') +
			'{outline:2px solid var(--nd-ouro);outline-offset:2px}' +
			JANELAS.join(',') + '{outline:none}' +
			/* marcar e escolher na cor do fundo, sem o azul de fabrica do Open WebUI */
			'[id^="nous-"] input:is([type=checkbox],[type=radio]){-webkit-appearance:auto;appearance:auto;accent-color:var(--nous-acc);width:15px;height:15px}' +
			'.nous-dlg button:focus-visible,.nous-dlg a:focus-visible{outline:2px solid var(--nd-ouro);outline-offset:2px}' +
			'.nous-dlg-corpo{padding:14px 16px 18px}.nous-dlg-corpo p{margin:0 0 10px}' +
			'.nous-dlg-corpo a:not(.no-gold){color:var(--nd-texto-ouro);overflow-wrap:anywhere}' +
			'.nous-dlg-aviso{padding:10px 12px;border-radius:10px;margin:0 0 12px;border:1px solid ' + g + '.35);background:' + g + '.1)}' +
			'.nous-dlg-aviso.erro{border-color:rgba(220,80,80,.55);background:rgba(200,60,60,.12)}' +
			'.nous-dlg-aviso b{color:var(--nd-texto-ouro)}.nous-dlg-mut{font-size:12px;color:var(--nd-mut)}' +
			'.nous-dlg-btn{padding:8px 14px;border:1px solid ' + g + '.5);border-radius:9px;cursor:pointer;background:' + g + '.16);' +
			'color:var(--nd-texto-ouro);font:600 13px var(--nous-letra);margin:2px 8px 2px 0}.nous-dlg-btn:hover{background:' + g + '.3)}' +
			'.nous-dlg-inp{width:100%;box-sizing:border-box;padding:9px 11px;border-radius:9px;border:1px solid ' + g + '.45);' +
			'background:rgba(var(--nd-tom),.06);color:var(--nd-txt);font:400 14px var(--nous-letra)}' +
			'.nous-dlg-dica{margin:7px 0 12px;font-size:12.5px;line-height:1.45;color:var(--nd-mut)}' +
			'.nous-dlg-btn:disabled{opacity:.5;cursor:default}.nous-dlg-btn.sec{background:transparent}' +
			'.nous-dlg-btn.perigo{border-color:rgba(220,80,80,.6);color:var(--nd-perigo);background:transparent}' +
			'.nous-dlg-h{font-size:13px;font-weight:600;color:var(--nd-texto-ouro);margin:16px 0 6px}' +
			'.nous-dlg-in{width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid ' + g + '.35);border-radius:9px;background:var(--nd-campo);' +
			'color:var(--nd-txt);font:13px ui-monospace,Consolas,monospace;margin:4px 0 8px}' +
			'.nous-dlg-qr{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin:6px 0 10px}' +
			'.nous-dlg-qr img{width:176px;height:176px;background:#fff;padding:8px;border-radius:10px;image-rendering:pixelated}' +
			'.nous-dlg-ap{display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--nd-linha)}' +
			'.nous-dlg-ap div:first-child{flex:1;min-width:0}.nous-dlg-ap b{display:block}' +
			'.nous-dlg-ap button{padding:4px 10px;border:1px solid rgba(220,80,80,.5);border-radius:8px;background:transparent;' +
			'color:var(--nd-perigo);cursor:pointer;font:600 12px var(--nous-letra)}' +
			'.nous-dlg-pt{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:7px;background:#3fbf78}' +
			'.nous-dlg-pt.off{background:#888}.nous-dlg-pt.erro{background:#e06060}';
		document.head.appendChild(st);
	}

	function box() {
		var b = document.getElementById('nous-toasts');
		if (!b) {
			b = document.createElement('div');
			b.id = 'nous-toasts';
			b.setAttribute('role', 'status');
			b.setAttribute('aria-live', 'polite');
			document.body.appendChild(b);
		}
		return b;
	}

	function toast(texto, op) {
		op = op || {};
		injectStyle();
		var t = document.createElement('div');
		t.className = 'nous-toast' + (op.tipo === 'erro' ? ' erro' : '');
		var icone = op.tipo === 'erro' ? '!' : op.tipo === 'info' ? 'i' : '✓';
		t.innerHTML = '<span class="nous-toast-i">' + icone + '</span><span></span>';
		t.children[1].textContent = texto;
		var timer;
		function fecha() {
			clearTimeout(timer);
			t.classList.add('sai');
			setTimeout(function () { t.remove(); }, 220);
		}
		if (op.acao) {
			var b = document.createElement('button');
			b.type = 'button';
			b.textContent = op.rotulo || 'Desfazer';
			b.addEventListener('click', function () { fecha(); op.acao(); });
			t.appendChild(b);
		}
		box().appendChild(t);
		timer = setTimeout(fecha, op.ms || (op.acao ? 7000 : 3500));
		return fecha;
	}

	/* ------------------------------------------------------------ teclado
	 * Uma pilha so' para dialogo e confirmar: Esc e Tab valem para o que esta' por
	 * cima (a caixa de confirmacao abre em cima de um dialogo). Fica na window e
	 * nao no dialogo porque a janela e' repintada: se o elemento com foco some, o
	 * foco cai no body e a tecla nem passaria pelo dialogo. */
	var pilha = [];

	function focaveis(caixa) {
		return Array.prototype.filter.call(caixa.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),' +
			'select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'), function (x) {
			return x.getClientRects().length > 0;
		});
	}

	/* outra peca do Nous por cima (dica do passeio, aviso, painel aberto de dentro
	 * desta janela): ela cuida do proprio teclado e do proprio foco */
	function outraPeca(topo, x) {
		return !!x && !!x.closest && !topo.caixa.contains(x) && !!x.closest('[id^="nous-"]');
	}

	function tecla(e) {
		var topo = pilha[pilha.length - 1];
		if (!topo || e.isComposing || outraPeca(topo, document.activeElement)) return;
		if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); topo.esc(); return; }
		if (e.key !== 'Tab') return;
		var f = focaveis(topo.caixa), a = document.activeElement, i = f.indexOf(a);
		e.preventDefault();
		if (!f.length) { topo.caixa.focus(); return; }
		/* o proximo da lista, dando a volta; foco fora dos focaveis comeca pela ponta */
		f[i < 0 ? (e.shiftKey ? f.length - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
	}

	/* O Open WebUI chama focus() na caixa do chat sozinho (ao montar a tela, ao trocar
	 * de modelo): sem isto o que a pessoa digita aqui vai parar la'. O foco volta para
	 * onde estava. Se quem puxa de volta e' outra armadilha de foco (modal do Open
	 * WebUI), para depois de 20 tentativas por segundo em vez de travar a pagina numa
	 * briga (o Open WebUI sozinho chama focus() 5 vezes em seguida). */
	var puxadas = 0, desde = 0;
	function foco(e) {
		var topo = pilha[pilha.length - 1], t = e.target;
		if (!topo) return;
		if (topo.caixa.contains(t)) { topo.ultimo = t; return; }
		if (outraPeca(topo, t)) return;
		var agora = Date.now();
		if (agora - desde > 1000) { desde = agora; puxadas = 0; }
		if (++puxadas > 20) return;
		(topo.ultimo && topo.ultimo.isConnected ? topo.ultimo : topo.caixa).focus();
	}

	function cercar(caixa, esc) {
		var item = { caixa: caixa, esc: esc, ultimo: null };
		if (!pilha.length) {
			window.addEventListener('keydown', tecla, true);
			document.addEventListener('focusin', foco, true);
		}
		pilha.push(item);
		return function () {
			pilha.splice(pilha.indexOf(item), 1);
			if (pilha.length) return;
			window.removeEventListener('keydown', tecla, true);
			document.removeEventListener('focusin', foco, true);
		};
	}

	/* Devolve o foco a quem abriu. O botao do painel pode ter sido refeito (a grade
	 * repinta) ou ter sumido (a gaveta fecha em tela estreita): procura o novo pelo
	 * data-abre, depois a janela de baixo, depois a coruja que reabre o painel. */
	function devolver(origem) {
		var abre = origem && origem.getAttribute && origem.getAttribute('data-abre');
		var topo = pilha[pilha.length - 1];
		var lista = [origem, abre && document.querySelector('[data-abre="' + abre + '"]'), topo && topo.caixa, document.getElementById('nous-pn-alca')];
		for (var i = 0; i < lista.length; i++) {
			var x = lista[i];
			if (!x || !x.isConnected || !x.focus) continue;
			x.focus();
			if (document.activeElement === x) return;
		}
	}

	/* ------------------------------------------------------------ janela
	 * Para as janelas que montam o proprio HTML: quem abre chama abriu(), quem fecha chama
	 * fechou(). op.esc e' o que o Esc faz (fechar, ou um passo antes: sair do corte, fechar
	 * um menu); op.foco e' onde o foco comeca (sem ele, na propria janela). */
	function janela(caixa, op) {
		var origem = null, soltar = null;
		caixa.setAttribute('role', 'dialog');
		caixa.setAttribute('aria-modal', 'true');
		caixa.setAttribute('aria-label', op.titulo);
		caixa.tabIndex = -1;
		return {
			abriu: function () {
				if (soltar) return;
				origem = document.activeElement;
				soltar = cercar(caixa, op.esc);
				(op.foco && caixa.querySelector(op.foco) || caixa).focus();
			},
			fechou: function () {
				if (!soltar) return;
				soltar();
				soltar = null;
				var o = origem;
				origem = null;
				devolver(o);
			}
		};
	}

	function qtd(n, um, varios) { return n + ' ' + (Number(n) === 1 ? um : varios); }

	/* ------------------------------------------------------------ dialogo
	 * Ids a partir de op.id, para os modulos acharem as pecas: <id>-ov (fundo),
	 * <id> (caixa), <id>-head, <id>-tit, <id>-close, <id>-body. */
	function dialogo(op) {
		var ov = null, caixa = null, corpo = null, origem = null, soltar = null;

		function montar() {
			injectStyle();
			if (ov && document.body.contains(ov)) return ov;
			ov = document.createElement('div');
			ov.id = op.id + '-ov';
			ov.className = 'nous-dlg-ov nous-hidden';
			ov.innerHTML = '<div class="nous-dlg" id="' + op.id + '" role="dialog" aria-modal="true" aria-labelledby="' + op.id + '-tit" tabindex="-1">' +
				'<div class="nous-dlg-head" id="' + op.id + '-head"><span class="nous-dlg-tit" id="' + op.id + '-tit"></span>' +
				(op.cabeca || '') + '<button class="nous-dlg-x" id="' + op.id + '-close" type="button" aria-label="Fechar">&#x2715;</button></div>' +
				(op.antesDoCorpo || '') + '<div class="nous-dlg-corpo" id="' + op.id + '-body"></div></div>';
			caixa = ov.firstChild;
			corpo = caixa.lastChild;
			if (op.largura) caixa.style.width = op.largura + 'px';
			ov.querySelector('.nous-dlg-tit').textContent = op.titulo;
			ov.querySelector('.nous-dlg-x').addEventListener('click', fechar);
			/* so' o clique que comecou no fundo: arrastar para selecionar um texto
			 * e soltar fora da caixa nao fecha */
			var noFundo = false;
			ov.addEventListener('mousedown', function (e) { noFundo = e.target === ov; });
			ov.addEventListener('click', function (e) { if (e.target === ov && noFundo) fechar(); });
			document.body.appendChild(ov);
			if (op.aoMontar) op.aoMontar(ov);
			return ov;
		}

		function aberto() { return !!soltar; }

		function abrir() {
			if (aberto()) return ov;
			montar();
			origem = document.activeElement;
			ov.classList.remove('nous-hidden');
			soltar = cercar(caixa, fechar);
			ov.querySelector('.nous-dlg-x').focus();
			return ov;
		}

		function fechar() {
			if (!aberto()) return;
			ov.classList.add('nous-hidden');
			soltar();
			soltar = null;
			if (op.aoFechar) op.aoFechar();
			devolver(origem);
			origem = null;
		}

		/* A janela refaz o corpo quando o estado muda. Sem isto, o foco cairia no
		 * body e o que a pessoa ja' digitou ou marcou sumiria. Campos sao achados
		 * pelo id; botoes, pelo texto. */
		function repintar(fn) {
			if (!aberto()) return;
			var a = document.activeElement, dentro = corpo.contains(a), campos = {};
			var idFoco = dentro ? a.id : '', texto = dentro && a.tagName === 'BUTTON' ? a.textContent : null;
			var cursor = dentro && a.tagName === 'INPUT' ? a.selectionStart : null;
			corpo.querySelectorAll('input[id],textarea[id]').forEach(function (x) { campos[x.id] = x.type === 'checkbox' ? x.checked : x.value; });
			fn(corpo);
			corpo.querySelectorAll('input[id],textarea[id]').forEach(function (x) {
				if (!(x.id in campos)) return;
				if (x.type === 'checkbox') x.checked = campos[x.id]; else x.value = campos[x.id];
			});
			if (!dentro || corpo.contains(document.activeElement)) return;
			var novo = idFoco ? document.getElementById(idFoco) : null;
			if (!novo && texto !== null) {
				novo = Array.prototype.filter.call(corpo.querySelectorAll('button:not([disabled])'), function (b) { return b.textContent === texto; })[0];
			}
			(novo || caixa).focus();
			if (novo && cursor !== null) { try { novo.setSelectionRange(cursor, cursor); } catch (e) {} }
		}

		return { montar: montar, abrir: abrir, fechar: fechar, aberto: aberto, repintar: repintar };
	}

	function confirmar(texto, op) {
		op = op || {};
		injectStyle();
		return new Promise(function (resolve) {
			var ov = document.createElement('div');
			var origem = document.activeElement, soltar = null;
			ov.id = 'nous-cf-ov';
			ov.innerHTML = '<div id="nous-cf" role="alertdialog" aria-modal="true"><h3></h3><p></p><div class="nous-cf-row">' +
				'<button type="button" class="nao"></button><button type="button" class="ok"></button></div></div>';
			ov.querySelector('h3').textContent = op.titulo || 'Tem certeza?';
			ov.querySelector('p').textContent = texto;
			ov.querySelector('.nao').textContent = op.cancelar || 'Cancelar';
			var ok = ov.querySelector('.ok');
			ok.textContent = op.ok || 'Continuar';
			if (op.perigo) ok.classList.add('perigo');
			function fim(v) {
				soltar();
				ov.remove();
				devolver(origem);
				resolve(v);
			}
			ov.addEventListener('click', function (e) { if (e.target === ov) fim(false); });
			ov.querySelector('.nao').addEventListener('click', function () { fim(false); });
			ok.addEventListener('click', function () { fim(true); });
			document.body.appendChild(ov);
			soltar = cercar(ov.firstChild, function () { fim(false); });
			(op.perigo ? ov.querySelector('.nao') : ok).focus();
		});
	}

	/* pergunta(titulo, {valor, dica, sugestoes, ok}): um texto curto, no lugar do
	 * prompt() cinza do navegador. Devolve o texto, ou null se a pessoa desistiu. */
	function pergunta(titulo, op) {
		op = op || {};
		return new Promise(function (resolve) {
			var resposta = null;
			var d = dialogo({ id: 'nous-pg', titulo: titulo, largura: 380, aoFechar: function () {
				var ov = document.getElementById('nous-pg-ov');
				if (ov) ov.remove();
				resolve(resposta);
			} });
			var ov = d.abrir(), corpo = ov.querySelector('#nous-pg-body');
			corpo.innerHTML = '<form><input id="nous-pg-txt" class="nous-dlg-inp" type="text" autocomplete="off" list="nous-pg-lista" maxlength="80">' +
				'<datalist id="nous-pg-lista"></datalist><p class="nous-dlg-dica" id="nous-pg-dica"></p>' +
				'<button class="nous-dlg-btn" type="submit"></button></form>';
			var campo = corpo.querySelector('input');
			campo.value = op.valor || '';
			campo.setAttribute('aria-label', titulo);
			campo.setAttribute('aria-describedby', 'nous-pg-dica');
			corpo.querySelector('p').textContent = op.dica || '';
			corpo.querySelector('button').textContent = op.ok || 'Salvar';
			(op.sugestoes || []).forEach(function (s) { corpo.querySelector('datalist').appendChild(new Option(s, s)); });
			corpo.querySelector('form').addEventListener('submit', function (e) {
				e.preventDefault();
				resposta = campo.value.trim();
				d.fechar();
			});
			campo.focus();
			campo.select();
		});
	}

	/* pede(texto): o confirmar() pronto para os paineis antigos. A 1a frase
	 * (ate' o "?") vira o titulo, o resto o texto; o botao repete o verbo e
	 * apagar/remover/descadastrar ficam vermelhos. */
	function pede(texto, op) {
		texto = String(texto || '');
		var i = texto.indexOf('?'), titulo = i > 0 ? texto.slice(0, i + 1) : texto, resto = i > 0 ? texto.slice(i + 1).trim() : '';
		var verbo = (titulo.match(/^(Apagar|Remover|Enviar|Descadastrar|Zerar|Excluir)/i) || [])[1];
		var perigo = /^(Apagar|Remover|Descadastrar|Zerar|Excluir)/i.test(titulo);
		if (/nao pode ser desfeit|não pode ser desfeit/i.test(texto)) perigo = true;
		return confirmar(resto || (perigo ? 'Não dá para desfazer.' : ''), Object.assign({
			titulo: titulo, ok: verbo ? verbo.charAt(0).toUpperCase() + verbo.slice(1).toLowerCase() : 'Continuar', perigo: perigo
		}, op || {}));
	}

	/* aviso(texto, tipo): o alert() dos paineis antigos virou toast */
	function aviso(texto, tipo) {
		texto = String(texto || '');
		if (!tipo) tipo = /\b(nao|não|erro|falhou|primeiro|indisponivel)\b/i.test(texto) ? 'erro' : 'ok';
		return toast(texto, { tipo: tipo, ms: tipo === 'erro' ? 6000 : 3500 });
	}

	/* titulos de todos os paineis na letra do Nous */
	function injectTitulos() {
		if (document.getElementById('nous-titulos-style')) return;
		var st = document.createElement('style');
		st.id = 'nous-titulos-style';
		st.textContent = ['voice', 'email', 'gal', 'mem', 'store', 'ag', 'cp', 'dg', 'pdf', 'em', 'sk', 'rp', 'ed'].map(function (k) {
			return '#nous-' + k + '-head span:first-of-type';
		}).join(',') + '{font-family:var(--nous-letra)!important;font-weight:600!important;letter-spacing:-.01em;color:var(--nd-txt)!important}';
		document.head.appendChild(st);
	}

	/* ja' na carga: os outros modulos guardam a referencia do NousUI */
	var ui = window.NousUI = window.NousUI || {};
	ui.toast = toast;
	ui.confirmar = confirmar;
	ui.pergunta = pergunta;
	ui.dialogo = dialogo;
	ui.janela = janela;
	ui.devolver = devolver;
	ui.qtd = qtd;
	ui.janelaAberta = function () { return pilha.length > 0; };
	ui.pede = pede;
	ui.aviso = aviso;
	/* ja' na carga tambem: as cores --nd-* valem para todos os paineis */
	function injetar() { injectStyle(); injectTitulos(); }
	if (document.head) injetar();
	else document.addEventListener('DOMContentLoaded', injetar);
})();
