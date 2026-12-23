/* =====================================================================
   Nous - Customizacoes de comportamento (gancho oficial de JS)
   O Open WebUI carrega este arquivo no index.html:
       <script src="/static/loader.js" defer crossorigin="use-credentials"></script>
   Ele vem vazio de fabrica, justamente para customizacoes.
   Reaplicado em qualquer maquina por branding/apply_branding.py.
   ===================================================================== */
/* Endereco dos servicos do Nous (monitor 8990, memoria 8993, e-mail 8995, agenda
 * 8996, habilidades 8997, Nous Code 8998). No computador e' o de sempre
 * (http://127.0.0.1:PORTA). Pelo celular ("Usar no celular", branding/modules/celular.js
 * e celular/nous_celular.py) a pagina vem do portao e os servicos ficam na MESMA
 * origem, em /_nous/PORTA: o celular nao enxerga o 127.0.0.1 do computador.
 * NousUrl.noCelular e' true la': o que so' faz sentido no computador (Nous Code,
 * controle do celular) se esconde. */
(function () {
	'use strict';
	var h = location.hostname;
	var direto = h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h === '::1';
	window.NousUrl = function (porta) {
		return direto ? 'http://127.0.0.1:' + porta : location.origin + '/_nous/' + porta;
	};
	window.NousUrl.noCelular = !direto;
})();

/* Icones de traco da interface, na cor e no tamanho da letra em volta (.nous-ic, em
 * nous-gold.css). NousIcone('lixo') devolve o <svg> em texto, para por no innerHTML. */
(function () {
	'use strict';
	var DESENHOS = {
		doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
		cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
		mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
		globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
		img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
		crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
		form: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="m9 15 2 2 4-4"/>',
		spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
		scale: '<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7a4 4 0 0 0 6 0zM19 7l-3 7a4 4 0 0 0 6 0z"/>',
		store: '<path d="M3 9 5 4h14l2 5M4 9v11h16V9M3 9h18M9 20v-6h6v6"/>',
		mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
		pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
		phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
		balao: '<path d="M21 12a8 8 0 0 1-8 8H8l-5 3 1.5-4.5A8 8 0 1 1 21 12z"/>',
		code: '<path d="m8 8-5 4 5 4M16 8l5 4-5 4M14 5l-4 14"/>',
		fechar: '<path d="m13 6 6 6-6 6M5 6l6 6-6 6"/>',
		olho: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
		estrela: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
		lupa: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
		varinha: '<path d="M5 19 15 9M14 4v3M12.5 5.5h3M19 9v3M17.5 10.5h3M19 3v2M18 4h2"/>',
		subir: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
		baixar: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
		pasta: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
		pino: '<path d="M9 3h6l-1 6 3 3v2H7v-2l3-3zM12 14v7"/>',
		ajuste: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
		lixo: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
		lapis: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
		lista: '<path d="m4 6 1.5 1.5L8 5M4 13l1.5 1.5L8 12M12 7h8M12 14h8M12 19h8M5 19h1"/>',
		raio: '<path d="M13 3 5 13h6l-1 8 8-10h-6z"/>',
		sol: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
		lua: '<path d="M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10z"/>',
		relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
		girar: '<path d="M20 11a8 8 0 0 0-14-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4l2-2M20 20v-5h-5"/>',
		trofeu: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 20h8"/>',
		alerta: '<path d="M12 4 2.5 20h19zM12 10v4M12 17v.5"/>',
		tesoura: '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8 7.5 20 17M8 16.5 20 7"/>',
		rosto: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14a4 4 0 0 0 7 0M9 9.5v.5M15 9.5v.5"/>',
		clipe: '<path d="m20 11-8 8a5 5 0 0 1-7-7l8-8a3.3 3.3 0 0 1 5 5l-8 8a1.7 1.7 0 0 1-2.5-2.5l7-7"/>',
		cartao: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
		mala: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V5h6v3M3 13h18"/>',
		conta: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
		lampada: '<path d="M9 18h6M10 21h4M8.5 15a6 6 0 1 1 7 0c-.6.6-.5 1.5-.5 3h-6c0-1.5.1-2.4-.5-3z"/>',
		copiar: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3"/>',
		tocar: '<path d="M8 5v14l11-7z"/>',
		pausar: '<path d="M9 5v14M15 5v14"/>',
		engrenagem: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>'
	};
	window.NousIcone = function (nome, cls) {
		return '<svg class="' + (cls || 'nous-ic') + '" viewBox="0 0 24 24" aria-hidden="true">' + DESENHOS[nome] + '</svg>';
	};
	window.NousIcone.desenhos = DESENHOS;
})();

/* Fundo (Aparencia). As cores de todas as telas sao variaveis --nous-*
 * (branding/nous-paletas.css, gerado de fundos.json); o fundo escolhido e' o atributo
 * data-nous-paleta do <html> (sem atributo = Serra). O nome "paleta" ficou de antes, porque
 * mais de 30 arquivos leem esse atributo. A escolha e' da instalacao: fica em
 * NousData/aparencia.json, pelo monitor (GET/POST /aparencia). Para a tela nao piscar, a
 * ultima escolha fica tambem no localStorage e e' aplicada ja' aqui; depois confere com o
 * monitor (e de novo quando a aba volta).
 * Quem decide claro ou escuro e' o fundo: aplicar() poe a classe .dark e a chave "theme"
 * do Open WebUI de acordo. Se alguem trocar o tema por fora (Ajustes do Open WebUI, "tema
 * escuro" no chat), vai para o ultimo fundo claro ou escuro usado.
 *   NousPaleta.atual() / aplicar(id) / escolher(id) -> Promise / lista() -> Promise
 *   NousPaleta.modo(id) -> 'claro'|'escuro' / porModo('claro'|'escuro') -> Promise
 *   NousPaleta.solido(sim?) -> liga, desliga ou le' "sem transparencia"
 *   NousPaleta.aoMudar(fn) / seletor(host) -> {destruir}   (evento 'nous-paleta')
 *   NousPaleta.abrir() -> janela Fundos / interruptor(host) -> os botoes Claro e Escuro
 *   NousPaleta.nome(id) */
(function () {
	'use strict';
	var CHAVE = 'nous-paleta', PADRAO = 'serra', RAIZ = document.documentElement;
	var MON = window.NousUrl(8990);
	var ouvintes = [];
	/* os mesmos de branding/fundos.json, na mesma ordem (um teste confere) */
	var FUNDOS = [['serra', 'Serra', 'claro'], ['galaxia', 'Galáxia', 'escuro'], ['floresta', 'Floresta', 'claro'],
		['cidade', 'Cidade', 'claro'], ['cyberpunk', 'Cyberpunk', 'escuro'], ['faroeste', 'Faroeste', 'claro'],
		['mar', 'Fundo do mar', 'escuro'], ['aurora', 'Aurora boreal', 'escuro'], ['japao', 'Japão', 'claro'],
		['praia', 'Praia', 'claro'], ['vulcao', 'Vulcão', 'escuro']]
		.map(function (f) { return { id: f[0], nome: f[1], modo: f[2] }; });

	function ler(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
	function gravar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
	function fundo(id) { return FUNDOS.filter(function (f) { return f.id === id; })[0]; }
	function valido(id) { return fundo(id) ? id : PADRAO; }   /* id de paleta antiga = Serra */
	function modo(id) { return fundo(valido(id)).modo; }
	function atual() { return RAIZ.getAttribute('data-nous-paleta') || PADRAO; }

	function pintarModo(escuro) {
		/* o Open WebUI so' conhece estas classes e a chave "theme" */
		RAIZ.classList.remove('dark', 'light', 'oled-dark', 'her');
		RAIZ.classList.add(escuro ? 'dark' : 'light');
		gravar('theme', escuro ? 'dark' : 'light');
	}

	function aplicar(id) {
		id = valido(id);
		var antes = atual(), m = modo(id);
		if (id === PADRAO) RAIZ.removeAttribute('data-nous-paleta');
		else RAIZ.setAttribute('data-nous-paleta', id);
		pintarModo(m === 'escuro');
		gravar(CHAVE, id);
		gravar('nous-fundo-' + m, id);
		if (antes === id) return;
		ouvintes.forEach(function (fn) { try { fn(id); } catch (e) {} });
		try { window.dispatchEvent(new CustomEvent('nous-paleta', { detail: { paleta: id } })); } catch (e) {}
	}

	function resposta(r) {
		if (!r.ok) throw new Error('monitor respondeu ' + r.status);
		return r.json();
	}

	/* cada escolha conta uma vez: resposta de conferencia que saiu antes do clique
	 * chega atrasada e nao pode desfazer a escolha nova */
	var escolhas = 0;

	function conferir() {
		var vez = escolhas;
		return fetch(MON + '/aparencia', { cache: 'no-store' }).then(resposta)
			.then(function (j) { if (j && j.paleta && vez === escolhas) aplicar(j.paleta); })
			.catch(function () { /* monitor fora do ar: fica a ultima escolha */ });
	}

	function escolher(id) {
		escolhas++;
		aplicar(id);
		return fetch(MON + '/aparencia', { method: 'POST', headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ paleta: id }) }).then(resposta);
	}

	function escolherAvisando(id) {
		return escolher(id).catch(function () {
			if (window.NousUI && NousUI.toast) NousUI.toast('Não consegui guardar a escolha: o Nous está ligado? Por enquanto ela vale só nesta janela.', { tipo: 'erro' });
		});
	}

	function porModo(m) {
		if (modo(atual()) === m) return Promise.resolve();
		var id = ler('nous-fundo-' + m);
		if (!fundo(id) || modo(id) !== m) id = m === 'escuro' ? 'galaxia' : 'serra';
		return escolherAvisando(id);
	}

	/* ---- paineis sem transparencia: escolha da pessoa ou, sem ela, a do Windows ---- */
	var poucaTransparencia = window.matchMedia('(prefers-reduced-transparency: reduce)');
	function solido(sim) {
		if (sim !== undefined) gravar('nous-solido', sim ? '1' : '0');
		var v = ler('nous-solido');
		var liga = v === null ? poucaTransparencia.matches : v === '1';
		RAIZ.toggleAttribute('data-nous-solido', liga);
		return liga;
	}
	poucaTransparencia.addEventListener('change', function () { solido(); });

	function estiloSeletor() {
		if (document.getElementById('nous-cores-style')) return;
		var st = document.createElement('style');
		st.id = 'nous-cores-style';
		/* cada cartao tem o proprio data-nous-paleta: a miniatura e o astro dentro dele
		 * sao os daquele fundo; a letra e' a da tela, porque o nome fica fora da miniatura */
		st.textContent =
			'.nous-cores-t{margin:18px 0 10px;font:600 13.5px var(--nous-letra)}.nous-cores-g>.nous-cores-t:first-child{margin-top:0}' +
			'.nous-modo{display:grid;grid-template-columns:1fr 1fr;gap:3px;padding:3px;border-radius:12px;background:rgba(var(--nous-txt-rgb),.09)}' +
			'.nous-modo button{display:flex;align-items:center;justify-content:center;gap:7px;min-height:34px;padding:0 12px!important;border:0!important;' +
			'border-radius:9px!important;background:none;color:inherit!important;font:500 13px var(--nous-letra)!important;cursor:pointer}' +
			'.nous-modo button:hover{background:rgba(var(--nous-txt-rgb),.07)}' +
			'.nous-modo button[aria-pressed="true"]{background:var(--nous-acc)!important;color:var(--nous-on-acc)!important;font-weight:600!important}' +
			'.nous-modo button:focus-visible{outline:2px solid var(--nous-acc-txt)!important;outline-offset:2px!important}' +
			'.nous-modo .nous-ic{width:16px;height:16px;margin:0}' +
			/* na janela cabem os 6 claros numa linha so' */
			'#nous-fundos .nous-cores{grid-template-columns:repeat(auto-fill,minmax(100px,1fr))}#nous-fundos-head{gap:14px}#nous-fundos-head .nous-modo{width:206px;flex:none}' +
			'@media (max-width:520px){#nous-fundos-head{flex-wrap:wrap}#nous-fundos-head .nous-modo{order:3;width:100%}}' +
			'.nous-cores{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:13px 10px}' +
			'.nous-cor{display:block;padding:0!important;cursor:pointer;text-align:left;background:none!important;border:0!important;' +
			'border-radius:12px;color:inherit!important;font:500 13px/1.35 var(--nous-letra)}' +
			'.nous-cor-tela{display:block;position:relative;aspect-ratio:16/10;border-radius:12px;background:var(--nous-ceu) var(--nous-mini) center/cover;' +
			'box-shadow:inset 0 0 0 1px rgba(255,255,255,.22);outline:2px solid transparent;outline-offset:2px;transition:outline-color .15s}' +
			'.nous-cor-tela::after{content:"";position:absolute;left:79%;top:41%;width:21%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:var(--nous-astro)}' +
			'.nous-cor[data-id=cyberpunk] .nous-cor-tela::after{box-sizing:border-box;border:2px solid #ff4fae}' +
			'.nous-cor-nome{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:6px 2px 0}' +
			'.nous-cor-ok{width:15px;height:15px;flex:none;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;visibility:hidden}' +
			'.nous-cor[aria-pressed="true"]{font-weight:600}.nous-cor[aria-pressed="true"] .nous-cor-ok{visibility:visible}' +
			'.nous-cores-g .nous-cor:hover .nous-cor-tela{outline-color:rgba(var(--nous-casa-rgb),.4)}' +
			'.nous-cores-g .nous-cor[aria-pressed="true"] .nous-cor-tela{outline-color:rgb(var(--nous-casa-rgb))}' +
			'.nous-cores-g .nous-cor:focus-visible{outline:2px solid rgb(var(--nous-casa-rgb));outline-offset:5px}' +
			'.nous-cores-sol{display:flex;align-items:flex-start;gap:9px;margin-top:16px;cursor:pointer;font:500 13px/1.4 var(--nous-letra)}' +
			'.nous-cores-sol input{margin:2px 0 0;width:15px;height:15px;flex:none}' +
			'@media (prefers-reduced-motion:reduce){.nous-cor-tela{transition:none}}';
		document.head.appendChild(st);
	}

	/* Escolha do fundo, dentro de `host`. Usado no painel "Seu Nous" e na licao
	 * "Escolha o fundo" dos Primeiros passos. */
	function seletor(host) {
		estiloSeletor();
		/* --nous-casa-rgb: a cor da letra da tela, guardada fora dos cartoes (dentro de cada
		 * um, --nous-txt-rgb ja' e' a do fundo que ele mostra) */
		function grupo(m, titulo) {
			return '<div class="nous-cores-t">' + titulo + '</div><div class="nous-cores" data-modo="' + m + '" role="group" aria-label="' + titulo + '">' +
				FUNDOS.filter(function (f) { return f.modo === m; }).map(function (f) {
				return '<button type="button" class="nous-cor" data-id="' + f.id + '" data-nous-paleta="' + f.id + '">' +
					'<span class="nous-cor-tela" aria-hidden="true"></span><span class="nous-cor-nome">' + f.nome +
					'<svg class="nous-cor-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg></span></button>';
				}).join('') + '</div>';
		}
		host.innerHTML = '<div class="nous-cores-g" style="--nous-casa-rgb:var(--nous-txt-rgb)">' +
			grupo('claro', 'Fundos claros') + grupo('escuro', 'Fundos escuros') +
			'<label class="nous-cores-sol"><input type="checkbox"> Painéis sem transparência</label></div>';
		var grade = host.firstChild, sol = host.querySelector('.nous-cores-sol input');
		function marcar() {
			var a = atual();
			[].forEach.call(grade.querySelectorAll('.nous-cor'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-id') === a ? 'true' : 'false'); });
			sol.checked = RAIZ.hasAttribute('data-nous-solido');
		}
		grade.addEventListener('click', function (e) {
			var b = e.target.closest('.nous-cor');
			if (b) escolherAvisando(b.getAttribute('data-id'));
		});
		sol.addEventListener('change', function () { solido(sol.checked); });
		window.addEventListener('nous-paleta', marcar);
		marcar();
		return { destruir: function () { window.removeEventListener('nous-paleta', marcar); host.innerHTML = ''; } };
	}

	/* Os botoes Claro e Escuro. Cada um leva ao ultimo fundo daquele lado que a pessoa usou. */
	function interruptor(host) {
		estiloSeletor();
		var d = document.createElement('div');
		d.className = 'nous-modo';
		d.setAttribute('role', 'group');
		d.setAttribute('aria-label', 'Claro ou escuro');
		d.innerHTML = '<button type="button" data-m="claro">' + window.NousIcone('sol') + 'Claro</button>' +
			'<button type="button" data-m="escuro">' + window.NousIcone('lua') + 'Escuro</button>';
		function marcar() {
			var m = modo(atual());
			[].forEach.call(d.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-m') === m ? 'true' : 'false'); });
		}
		d.addEventListener('click', function (e) { var b = e.target.closest('[data-m]'); if (b) porModo(b.getAttribute('data-m')); });
		window.addEventListener('nous-paleta', marcar);
		marcar();
		host.appendChild(d);
		return d;
	}

	/* A janela Fundos: abre do painel "Seu Nous", do botao na tela com o painel fechado, do
	 * menu "?" e do chat. Escolher nao fecha: da' para experimentar varios. */
	var jan = null;
	function abrir() {
		if (!jan) jan = window.NousUI.dialogo({ id: 'nous-fundos', titulo: 'Fundos', largura: 720, aoMontar: function (ov) {
			interruptor(ov.querySelector('.nous-dlg-head'));
			ov.querySelector('.nous-dlg-head').appendChild(ov.querySelector('.nous-dlg-x'));   /* o "fechar" segue por ultimo */
			seletor(ov.querySelector('.nous-dlg-corpo'));
		} });
		jan.abrir();
		var b = document.querySelector('#nous-fundos .nous-cor[aria-pressed="true"]');
		if (b) b.focus();
	}

	/* Quem ja' usava o Nous com as paletas: um aviso, uma vez, de que agora sao fundos. */
	function estreia() {
		if (ler('nous-fundos-visto')) return;
		var jaUsava = ler(CHAVE) !== null;
		if (!jaUsava) { gravar('nous-fundos-visto', '1'); return; }
		var n = 0;
		(function espera() {
			if (++n > 60) return;
			var ocupado = !document.getElementById('chat-input') || document.getElementById('nous-wiz-box') ||
				document.getElementById('nous-tour-card') || document.querySelector('.nous-dlg-ov:not(.nous-hidden)');
			if (ocupado || !window.NousUI || !NousUI.toast) { setTimeout(espera, 1000); return; }
			gravar('nous-fundos-visto', '1');
			NousUI.toast('O Nous agora tem 11 fundos no lugar das paletas.', { tipo: 'info', ms: 15000, rotulo: 'Escolher o meu',
				acao: abrir });
		})();
	}

	estreia();   /* antes do aplicar(), que grava a chave */
	aplicar(ler(CHAVE));
	solido();
	conferir();
	/* tema trocado por fora: o fundo acompanha */
	new MutationObserver(function () {
		var m = RAIZ.classList.contains('dark') ? 'escuro' : 'claro';
		if (m !== modo(atual())) porModo(m);
	}).observe(RAIZ, { attributes: true, attributeFilter: ['class'] });
	/* outra aba trocou o fundo; ou o Nous Code / outra janela mudou o arquivo */
	window.addEventListener('storage', function (e) {
		if (e.key === CHAVE && e.newValue) aplicar(e.newValue);
		if (e.key === 'nous-solido') solido();
	});
	document.addEventListener('visibilitychange', function () { if (!document.hidden) conferir(); });

	window.NousPaleta = { atual: atual, aplicar: aplicar, escolher: escolher, modo: modo, porModo: porModo, solido: solido,
		lista: function () { return Promise.resolve(FUNDOS.slice()); },
		aoMudar: function (fn) { ouvintes.push(fn); }, seletor: seletor, interruptor: interruptor, abrir: abrir,
		nome: function (id) { return fundo(valido(id)).nome; } };
})();

(function () {
	'use strict';

	/* "tema claro" / "tema escuro" no chat (modules/acoes.js) */
	function setTheme(tema) { return window.NousPaleta.porModo(tema === 'dark' ? 'escuro' : 'claro'); }

	/* ===================== Painel de recursos (Nous Monitor) ===================== */
	var MON_URL = window.NousUrl(8990);
	var monEl = null, monModels = null, monBtn = null, monBars = {};
	var monCollapsed = false;
	try { monCollapsed = localStorage.getItem('nous-monitor-collapsed') === '1'; } catch (e) {}

	function fmtGB(n) { return (Number(n || 0) / 1073741824).toFixed(1); }

	function injectMonitorStyle() {
		if (document.getElementById('nous-monitor-style')) return;
		var css =
			'#nous-monitor{position:fixed;left:14px;bottom:90px;z-index:9998;width:212px;' +
			'font-family:var(--nous-letra);font-size:12px;color:var(--nd-txt);' +
			'background:var(--nous-vidro-janela);-webkit-backdrop-filter:var(--nous-desfoque);backdrop-filter:var(--nous-desfoque);' +
			'border:1px solid rgba(var(--nous-acc-rgb),.35);border-radius:12px;' +
			'box-shadow:0 8px 24px var(--nd-sombra);overflow:hidden;user-select:none}' +
			'#nous-mon-head{display:flex;align-items:center;gap:7px;padding:8px 10px;cursor:pointer}' +
			'#nous-mon-title{font-weight:600;letter-spacing:-.01em;flex:1}' +
			'.nous-mon-dot{width:7px;height:7px;border-radius:50%;background:var(--nd-ok);box-shadow:0 0 6px var(--nd-ok)}' +
			'#nous-monitor.nous-mon-off .nous-mon-dot{background:var(--nd-mut);box-shadow:none}' +
			'#nous-mon-caret{width:0;height:0;border-left:4px solid transparent;border-right:4px solid transparent;' +
			'border-top:5px solid var(--nous-acc);transition:transform .2s}' +
			'#nous-monitor.nous-collapsed #nous-mon-caret{transform:rotate(180deg)}' +
			'#nous-monitor.nous-collapsed #nous-mon-body{display:none}' +
			'#nous-mon-body{padding:0 10px 10px;display:flex;flex-wrap:wrap;column-gap:5px}' +
			'#nous-mon-body>*{flex:1 1 100%;min-width:0}' +
			/* atalhos dos paineis (Baixar modelos, Agenda, Habilidades...) em 2 colunas */
			'#nous-mon-body>button:not(#nous-mon-stop){flex:1 1 calc(50% - 5px);font-size:12px!important;' +
			'padding:6px 3px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
			'.nous-mon-row{display:flex;justify-content:space-between;margin:6px 0 3px;opacity:.85}' +
			'.nous-mon-val{font-variant-numeric:tabular-nums}' +
			'.nous-mon-track{height:6px;border-radius:4px;background:rgba(var(--nd-tom),.1);overflow:hidden}' +
			'.nous-mon-fill{height:100%;width:0;background:linear-gradient(90deg,var(--nous-acc),var(--nd-texto-ouro));transition:width .5s}' +
			'.nous-mon-fill2{background:linear-gradient(90deg,#6b7280,#9ca3af)}' +
			'#nous-mon-models{margin:9px 0 4px;display:flex;flex-direction:column;gap:5px}' +
			'.nous-mon-model{display:flex;flex-direction:column;background:rgba(var(--nd-tom),.05);border-radius:7px;padding:5px 7px}' +
			'.nous-mon-model span{color:var(--nd-mut);font-size:12px}' +
			'.nous-mon-empty{color:var(--nd-mut);font-style:italic;padding:4px 0}' +
			'#nous-mon-stop{width:100%;margin-top:4px;padding:6px;border:0;border-radius:8px;cursor:pointer;' +
			'background:rgba(var(--nous-acc-rgb),.18);color:var(--nd-texto-ouro);font-weight:600;font-size:12px;transition:background .15s}' +
			'#nous-mon-stop:hover:not(:disabled){background:rgba(var(--nous-acc-rgb),.32)}' +
			'#nous-mon-stop:disabled{opacity:.4;cursor:default}' +
			'#nous-store-open{width:100%;margin-top:5px;padding:6px;border:1px solid rgba(var(--nous-acc-rgb),.4);' +
			'border-radius:8px;cursor:pointer;background:transparent;color:var(--nd-texto-ouro);' +
			'font-weight:600;font-size:12px;transition:background .15s}' +
			'#nous-store-open:hover{background:rgba(var(--nous-acc-rgb),.18)}' +
			'#nous-voice-open{width:100%;margin-top:5px;padding:6px;border:1px solid rgba(var(--nous-acc-rgb),.25);' +
			'border-radius:8px;cursor:pointer;background:transparent;color:var(--nd-texto-ouro);' +
			'font-weight:600;font-size:12px;transition:background .15s}' +
			'#nous-voice-open:hover{background:rgba(var(--nous-acc-rgb),.12)}' +
			'#nous-voice-ov{position:fixed;inset:0;z-index:10001;background:var(--nd-veu);' +
			'display:flex;align-items:center;justify-content:center}' +
			'#nous-voice-ov.nous-hidden{display:none}' +
			'#nous-voice-box{width:400px;max-width:92vw;font-family:var(--nous-letra);' +
			'font-size:13px;color:var(--nd-txt);background:var(--nous-vidro-janela);-webkit-backdrop-filter:var(--nous-desfoque);backdrop-filter:var(--nous-desfoque);' +
			'border:1px solid rgba(var(--nous-acc-rgb),.4);border-radius:16px;' +
			'box-shadow:0 16px 48px var(--nd-sombra);overflow:hidden}' +
			'#nous-voice-head{display:flex;align-items:center;gap:8px;padding:14px 16px 10px}' +
			'#nous-voice-head span{flex:1;font-weight:700;font-size:15px;color:var(--nd-texto-ouro)}' +
			'#nous-voice-close{background:none;border:none;color:var(--nd-mut);cursor:pointer;font-size:19px;line-height:1}' +
			'#nous-voice-close:hover{color:var(--nd-txt)}' +
			'#nous-voice-body{padding:0 16px 16px}' +
			'#nous-voice-desc{font-size:12px;line-height:1.55;opacity:.8;margin-bottom:12px}' +
			'#nous-voice-status{font-size:12px;margin-bottom:10px}' +
			'.nous-voice-prog{display:flex;flex-direction:column;gap:5px}' +
			'.nous-voice-ptxt{font-size:12px;color:var(--nd-mut)}' +
			'#nous-voice-btn{width:100%;padding:8px;border:0;border-radius:9px;cursor:pointer;' +
			'background:rgba(var(--nous-acc-rgb),.22);color:var(--nd-texto-ouro);font-weight:700;font-size:13px;transition:background .15s}' +
			'#nous-voice-btn:hover:not(:disabled){background:rgba(var(--nous-acc-rgb),.38)}' +
			'#nous-voice-btn:disabled{opacity:.4;cursor:default}' +
			'#nous-email-open{width:100%;margin-top:5px;padding:6px;border:1px solid rgba(var(--nous-acc-rgb),.25);' +
			'border-radius:8px;cursor:pointer;background:transparent;color:var(--nd-texto-ouro);' +
			'font-weight:600;font-size:12px;transition:background .15s}' +
			'#nous-email-open:hover{background:rgba(var(--nous-acc-rgb),.12)}' +
			'#nous-email-ov{position:fixed;inset:0;z-index:10001;background:var(--nd-veu);' +
			'display:flex;align-items:center;justify-content:center}' +
			'#nous-email-ov.nous-hidden{display:none}' +
			'#nous-email-box{width:460px;max-width:95vw;max-height:85vh;overflow-y:auto;' +
			'font-family:var(--nous-letra);font-size:13px;color:var(--nd-txt);' +
			'background:var(--nous-vidro-janela);-webkit-backdrop-filter:var(--nous-desfoque);backdrop-filter:var(--nous-desfoque);border:1px solid rgba(var(--nous-acc-rgb),.4);' +
			'border-radius:16px;box-shadow:0 16px 48px var(--nd-sombra)}' +
			'#nous-email-head{display:flex;align-items:center;gap:8px;padding:14px 16px 10px;' +
			'border-bottom:1px solid rgba(var(--nous-acc-rgb),.15);' +
			'position:sticky;top:0;z-index:1;background:var(--nd-bg)}' +
			'#nous-email-head span{flex:1;font-weight:700;font-size:15px;color:var(--nd-texto-ouro)}' +
			'#nous-email-close{background:none;border:none;color:var(--nd-mut);cursor:pointer;font-size:19px;line-height:1}' +
			'#nous-email-close:hover{color:var(--nd-txt)}' +
			'#nous-email-body{padding:14px 16px}' +
			'.nous-email-form input{width:100%;box-sizing:border-box;padding:7px 10px;margin:5px 0 10px;' +
			'background:rgba(var(--nd-tom),.07);border:1px solid rgba(var(--nous-acc-rgb),.3);' +
			'border-radius:8px;color:var(--nd-txt);font-size:12px;outline:none}' +
			'.nous-email-form input:focus{border-color:var(--nous-acc)}' +
			'.nous-email-label{font-size:12px;color:var(--nd-mut);margin-bottom:2px}' +
			'.nous-email-hint{font-size:12px;color:var(--nd-mut);line-height:1.5;margin-bottom:12px}' +
			'.nous-email-btn{width:100%;padding:8px;border:0;border-radius:9px;cursor:pointer;margin-top:6px;' +
			'background:rgba(var(--nous-acc-rgb),.22);color:var(--nd-texto-ouro);font-weight:700;font-size:13px;transition:background .15s}' +
			'.nous-email-btn:hover:not(:disabled){background:rgba(var(--nous-acc-rgb),.38)}' +
			'.nous-email-btn:disabled{opacity:.4;cursor:default}' +
			'.nous-email-btn-danger{background:rgba(200,60,60,.18);color:var(--nd-perigo)}' +
			'.nous-email-btn-danger:hover:not(:disabled){background:rgba(200,60,60,.32)}' +
			'.nous-email-msg{font-size:12px;margin:8px 0;padding:7px 10px;border-radius:7px;' +
			'background:rgba(var(--nd-tom),.06);line-height:1.5}' +
			'.nous-email-row{padding:9px 0;border-bottom:1px solid rgba(var(--nd-tom),.06);cursor:pointer}' +
			'.nous-email-row:hover{background:rgba(var(--nous-acc-rgb),.06);border-radius:6px}' +
			'.nous-email-from{font-weight:600;font-size:12px}' +
			'.nous-email-subj{font-size:12px;margin:2px 0}' +
			'.nous-email-cat{display:inline-block;font-size:12px;padding:1px 6px;border-radius:10px;' +
			'background:rgba(var(--nous-acc-rgb),.2);color:var(--nd-texto-ouro);margin-right:5px}' +
			'.nous-email-summ{font-size:12px;color:var(--nd-mut);margin-top:2px}' +
			'.nous-email-back{background:none;border:none;color:var(--nd-texto-ouro);cursor:pointer;font-size:12px;' +
			'padding:0 0 10px;display:block}' +
			'.nous-email-back:hover{text-decoration:underline}' +
			'.nous-email-draft{width:100%;box-sizing:border-box;min-height:120px;padding:8px;' +
			'background:rgba(var(--nd-tom),.06);border:1px solid rgba(var(--nous-acc-rgb),.25);' +
			'border-radius:8px;color:var(--nd-txt);font-size:12px;resize:vertical;margin:8px 0}' +
			/* galeria */
			'#nous-gallery-open{width:100%;margin-top:5px;padding:6px;border:1px solid rgba(var(--nous-acc-rgb),.25);' +
			'border-radius:8px;cursor:pointer;background:transparent;color:var(--nd-texto-ouro);' +
			'font-weight:600;font-size:12px;transition:background .15s}' +
			'#nous-gallery-open:hover{background:rgba(var(--nous-acc-rgb),.12)}' +
			'#nous-gal-ov{position:fixed;inset:0;z-index:10001;background:var(--nd-veu);' +
			'display:flex;align-items:center;justify-content:center}' +
			'#nous-gal-ov.nous-hidden{display:none}' +
			'#nous-gal-box{width:700px;max-width:96vw;max-height:88vh;display:flex;flex-direction:column;' +
			'font-family:var(--nous-letra);font-size:13px;color:var(--nd-txt);' +
			'background:var(--nous-vidro-janela);-webkit-backdrop-filter:var(--nous-desfoque);backdrop-filter:var(--nous-desfoque);border:1px solid rgba(var(--nous-acc-rgb),.4);' +
			'border-radius:16px;box-shadow:0 16px 48px var(--nd-sombra);overflow:hidden}' +
			'#nous-gal-head{display:flex;align-items:center;gap:8px;padding:14px 16px 10px;' +
			'border-bottom:1px solid rgba(var(--nd-tom),.07);flex-shrink:0}' +
			'#nous-gal-head span{flex:1;font-weight:700;font-size:15px;color:var(--nd-texto-ouro)}' +
			'#nous-gal-count{font-size:12px;color:var(--nd-mut);font-weight:400}' +
			'#nous-gal-close{background:none;border:none;color:var(--nd-mut);cursor:pointer;font-size:19px;line-height:1}' +
			'#nous-gal-close:hover{color:var(--nd-txt)}' +
			'#nous-gal-grid{flex:1;overflow-y:auto;padding:14px;' +
			'display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}' +
			'#nous-gal-grid::-webkit-scrollbar{width:6px}' +
			'#nous-gal-grid::-webkit-scrollbar-thumb{background:rgba(var(--nous-acc-rgb),.3);border-radius:4px}' +
			'.nous-gal-card{position:relative;border-radius:10px;overflow:hidden;' +
			'background:rgba(var(--nd-tom),.04);border:1px solid rgba(var(--nd-tom),.08);' +
			'aspect-ratio:1/1;cursor:pointer;transition:border-color .15s}' +
			'.nous-gal-card:hover{border-color:rgba(var(--nous-acc-rgb),.5)}' +
			'.nous-gal-card img{width:100%;height:100%;object-fit:cover;display:block}' +
			'.nous-gal-card .nous-gal-overlay{position:absolute;inset:0;background:rgba(0,0,0,.0);' +
			'display:flex;flex-direction:column;justify-content:flex-end;transition:background .2s}' +
			'.nous-gal-card:is(:hover,:focus-within) .nous-gal-overlay{background:rgba(0,0,0,.62)}' +
			'.nous-gal-actions{display:flex;flex-wrap:wrap;gap:5px;padding:8px;opacity:0;transition:opacity .2s}' +
			'.nous-gal-card:is(:hover,:focus-within) .nous-gal-actions{opacity:1}' +
			/* sem mouse (toque) nao ha' "passar por cima": as acoes ficam sempre a' vista */
			'@media (hover:none){.nous-gal-actions{opacity:1}.nous-gal-card .nous-gal-overlay{background:rgba(0,0,0,.45)}}' +
			'.nous-gal-btn{flex:1;padding:5px;border:none;border-radius:6px;font-size:12px;' +
			'font-weight:600;cursor:pointer;transition:background .15s}' +
			'.nous-gal-btn-trash{background:rgba(240,120,60,.25);color:var(--nd-perigo)}' +
			'.nous-gal-btn-trash:hover{background:rgba(240,120,60,.5)}' +
			'.nous-gal-btn-del{background:rgba(220,50,50,.25);color:var(--nd-perigo)}' +
			'.nous-gal-btn-del:hover{background:rgba(220,50,50,.5)}' +
			'.nous-gal-date{font-size:12px;color:var(--nd-mut);padding:0 8px 6px;' +
			'overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
			'.nous-gal-empty{grid-column:1/-1;text-align:center;padding:40px 20px;' +
			'color:var(--nd-mut);font-size:13px;line-height:1.6}' +
			'#nous-gal-lightbox{position:fixed;inset:0;z-index:10010;background:rgba(0,0,0,.92);' +
			'display:flex;align-items:center;justify-content:center;overflow:hidden}' +
			'#nous-gal-lightbox.nous-hidden{display:none}' +
			'#nous-gal-lightbox img{max-width:90vw;max-height:90vh;border-radius:8px;' +
			'box-shadow:0 8px 40px var(--nd-sombra);cursor:zoom-in;transform-origin:center center;' +
			'transition:transform .2s ease,border-radius .2s;user-select:none;-webkit-user-drag:none}' +
			'#nous-gal-lightbox img.zoomed{cursor:zoom-out;border-radius:2px}' +
			'#nous-gal-lb-close{position:absolute;top:16px;right:20px;background:none;border:none;' +
			'color:#fff;font-size:28px;cursor:pointer;line-height:1;opacity:.7;z-index:1}' +
			'#nous-gal-lb-close:hover{opacity:1}' +
			'#nous-gal-lb-edit{position:absolute;top:16px;left:20px;padding:7px 13px;border-radius:9px;cursor:pointer;' +
			'border:1px solid rgba(var(--nous-acc-rgb),.6);background:var(--nd-bg);color:var(--nd-texto-ouro);font-weight:600;font-size:13px}' +
			'#nous-gal-filter{display:flex;gap:6px;flex-wrap:wrap;padding:0 16px 8px}' +
			'.nous-gal-chip{min-height:28px;padding:4px 10px;border-radius:99px;border:1px solid rgba(var(--nous-acc-rgb),.35);background:transparent;' +
			'color:var(--nd-texto-ouro);font-size:12px;cursor:pointer}.nous-gal-chip.on{background:rgba(var(--nous-acc-rgb),.25)}' +
			'#nous-gal-lb-hint{position:absolute;bottom:18px;left:50%;transform:translateX(-50%);' +
			'color:rgba(255,255,255,.55);font-size:12px;pointer-events:none;font-family:var(--nous-letra)}';
		var st = document.createElement('style');
		st.id = 'nous-monitor-style';
		st.textContent = css;
		document.head.appendChild(st);
	}

	function buildMonitor() {
		if (monEl && document.body && document.body.contains(monEl)) return;
		if (!document.body) return;
		monEl = document.createElement('div');
		monEl.id = 'nous-monitor';
		monEl.innerHTML =
			'<div id="nous-mon-head"><span class="nous-mon-dot"></span>' +
			'<span id="nous-mon-title">Recursos</span><span id="nous-mon-caret"></span></div>' +
			'<div id="nous-mon-body">' +
			'<div class="nous-mon-row"><span>VRAM (GPU)</span><span class="nous-mon-val" data-k="ded">—</span></div>' +
			'<div class="nous-mon-track"><div class="nous-mon-fill" data-k="ded"></div></div>' +
			'<div class="nous-mon-row"><span>Compartilhada</span><span class="nous-mon-val" data-k="shr">—</span></div>' +
			'<div class="nous-mon-track"><div class="nous-mon-fill nous-mon-fill2" data-k="shr"></div></div>' +
			'<div id="nous-mon-models"></div>' +
			'<button id="nous-mon-stop" type="button" disabled>Parar modelos</button>' +
			'<button id="nous-store-open" type="button">Baixar modelos</button>' +
			'<button id="nous-voice-open" type="button">' + NousIcone('mic') + ' Ativar voz em PT-BR</button>' +
			'<button id="nous-email-open" type="button">' + NousIcone('mail') + ' Assistente de E-mail</button>' +
			'<button id="nous-gallery-open" type="button">' + NousIcone('img') + ' Galeria de Imagens</button></div>';
		document.body.appendChild(monEl);
		monModels = monEl.querySelector('#nous-mon-models');
		monBtn = monEl.querySelector('#nous-mon-stop');
		monBars = {
			dedVal: monEl.querySelector('.nous-mon-val[data-k="ded"]'),
			shrVal: monEl.querySelector('.nous-mon-val[data-k="shr"]'),
			dedFill: monEl.querySelector('.nous-mon-fill[data-k="ded"]'),
			shrFill: monEl.querySelector('.nous-mon-fill[data-k="shr"]')
		};
		monEl.querySelector('#nous-mon-head').addEventListener('click', function () {
			monCollapsed = !monCollapsed;
			try { localStorage.setItem('nous-monitor-collapsed', monCollapsed ? '1' : '0'); } catch (e) {}
			monEl.classList.toggle('nous-collapsed', monCollapsed);
		});
		monBtn.addEventListener('click', function () {
			monBtn.disabled = true; monBtn.textContent = 'Liberando…';
			fetch(MON_URL + '/unload', { method: 'POST' })
				.catch(function () {})
				.then(function () { setTimeout(refreshMonitor, 700); });
		});
		monEl.querySelector('#nous-store-open').addEventListener('click', openStore);
		monEl.querySelector('#nous-voice-open').addEventListener('click', openVoice);
		monEl.querySelector('#nous-email-open').addEventListener('click', openEmail);
		monEl.querySelector('#nous-gallery-open').addEventListener('click', openGallery);
		monEl.classList.toggle('nous-collapsed', monCollapsed);
	}

	function refreshMonitor() {
		if (!monEl) return;
		fetch(MON_URL + '/stats', { cache: 'no-store' })
			.then(function (r) { return r.json(); })
			.then(function (s) {
				monEl.classList.remove('nous-mon-off');
				var g = s.gpu || {};
				if (g.ded_total) {
					monBars.dedVal.textContent = fmtGB(g.ded_used) + ' / ' + fmtGB(g.ded_total) + ' GB';
					monBars.dedFill.style.width = Math.min(100, 100 * g.ded_used / g.ded_total) + '%';
				}
				if (g.shr_total) {
					monBars.shrVal.textContent = fmtGB(g.shr_used) + ' / ' + fmtGB(g.shr_total) + ' GB';
					monBars.shrFill.style.width = Math.min(100, 100 * g.shr_used / g.shr_total) + '%';
				}
				var models = s.models || [];
				if (!models.length) {
					monModels.innerHTML = '<div class="nous-mon-empty">Nenhum modelo na memória</div>';
					monBtn.disabled = true; monBtn.textContent = 'Parar modelos';
				} else {
					monModels.innerHTML = models.map(function (m) {
						var left = (m.seconds_left != null) ? (' · libera em ' + m.seconds_left + 's') : '';
						return '<div class="nous-mon-model"><b>' + m.name + '</b><span>' +
							fmtGB(m.vram) + ' GB VRAM' +
							(m.shared > 0 ? ' + ' + fmtGB(m.shared) + ' compart.' : '') +
							left + '</span></div>';
					}).join('');
					monBtn.disabled = false; monBtn.textContent = 'Parar modelos';
				}
			})
			.catch(function () {
				monEl.classList.add('nous-mon-off');
				if (monModels) monModels.innerHTML = '<div class="nous-mon-empty">Monitor offline</div>';
			});
	}

	/* Mostra o botao apenas na tela inicial (rota "/") */
	function onHome() {
		var p = location.pathname;
		return p === '/' || p === '' || p === '/index.html';
	}

	/* ====================== Painel "O que o Nous sabe" ====================== */
	var MEM_URL    = window.NousUrl(8993);
	var memBtnEl   = null;
	var memPanelEl = null, memOrigem = null;
	var memOpen    = false;
	var _nousUid   = null;   /* user_id do Open WebUI (carregado uma vez) */
	var _activePer = 'default';
	var _personas  = {};
	var _editingId = null;
	var _memBusy   = false;

	/* Obtem user_id via API do Open WebUI (token em localStorage) */
	function loadUserId(cb) {
		if (_nousUid) { cb(_nousUid); return; }
		var token = '';
		try { token = localStorage.getItem('token') || ''; } catch (e) {}
		if (!token) { cb(null); return; }
		fetch('/api/v1/auths/', { headers: { 'Authorization': 'Bearer ' + token } })
			.then(function(r) { return r.json(); })
			.then(function(d) { _nousUid = d.id || null; cb(_nousUid); })
			.catch(function() { cb(null); });
	}

	/* ---- Estilos ---- */
	function injectMemStyle() {
		if (document.getElementById('nous-mem-style')) return;
		var css =
			/* botao flutuante */
			'#nous-mem-btn{position:fixed;right:14px;bottom:90px;z-index:9999;' +
			'width:40px;height:40px;border-radius:50%;border:1.5px solid rgba(var(--nous-acc-rgb),.5);' +
			'background:var(--nous-vidro-janela);-webkit-backdrop-filter:var(--nous-desfoque);backdrop-filter:var(--nous-desfoque);color:var(--nd-texto-ouro);' +
			'cursor:pointer;display:flex;align-items:center;justify-content:center;' +
			'box-shadow:0 4px 16px var(--nd-sombra);transition:background .15s}' +
			'#nous-mem-btn:hover{background:rgba(var(--nous-acc-rgb),.18)}' +
			'#nous-mem-btn svg{width:20px;height:20px}' +
			/* painel */
			'#nous-mem-panel{position:fixed;right:14px;bottom:140px;z-index:9998;width:340px;max-width:calc(100vw - 28px);' +
			'max-height:520px;display:flex;flex-direction:column;' +
			'font-family:var(--nous-letra);font-size:13px;color:var(--nd-txt);' +
			'background:var(--nous-vidro-janela);-webkit-backdrop-filter:var(--nous-desfoque);backdrop-filter:var(--nous-desfoque);' +
			'border:1px solid rgba(var(--nous-acc-rgb),.35);border-radius:14px;' +
			'box-shadow:0 12px 32px var(--nd-sombra);overflow:hidden}' +
			'#nous-mem-panel.nous-hidden{display:none}' +
			/* cabecalho */
			'#nous-mem-head{display:flex;align-items:center;gap:8px;padding:10px 12px 8px;' +
			'border-bottom:1px solid rgba(var(--nd-tom),.07)}' +
			'#nous-mem-head span{flex:1;font-weight:700;letter-spacing:-.01em;color:var(--nd-texto-ouro)}' +
			'#nous-mem-close{background:none;border:none;color:var(--nd-mut);cursor:pointer;' +
			'font-size:18px;line-height:1;padding:0 2px}' +
			'#nous-mem-close:hover{color:var(--nd-txt)}' +
			/* seletor de persona */
			'#nous-per-row{display:flex;align-items:center;gap:7px;padding:8px 12px;' +
			'border-bottom:1px solid rgba(var(--nd-tom),.07)}' +
			'#nous-per-row label{font-size:12px;color:var(--nd-mut);white-space:nowrap}' +
			'#nous-per-sel{flex:1;background:rgba(var(--nd-tom),.07);border:1px solid rgba(var(--nd-tom),.15);' +
			'border-radius:7px;color:var(--nd-txt);padding:4px 7px;font-size:12px;cursor:pointer}' +
			'#nous-per-new{background:rgba(var(--nous-acc-rgb),.15);border:1px solid rgba(var(--nous-acc-rgb),.4);' +
			'color:var(--nd-texto-ouro);border-radius:7px;padding:4px 8px;font-size:12px;cursor:pointer;white-space:nowrap}' +
			'#nous-per-new:hover{background:rgba(var(--nous-acc-rgb),.28)}' +
			/* formulario nova persona */
			'#nous-per-form{padding:0 12px 8px;display:none;flex-direction:column;gap:5px;' +
			'border-bottom:1px solid rgba(var(--nd-tom),.07)}' +
			'#nous-per-form.active{display:flex}' +
			'.nous-per-inp{background:rgba(var(--nd-tom),.07);border:1px solid rgba(var(--nd-tom),.15);' +
			'border-radius:7px;color:var(--nd-txt);padding:5px 8px;font-size:12px;width:100%;box-sizing:border-box}' +
			'.nous-per-row2{display:flex;gap:6px}' +
			'.nous-per-save{flex:1;background:rgba(var(--nous-acc-rgb),.18);border:1px solid rgba(var(--nous-acc-rgb),.4);' +
			'color:var(--nd-texto-ouro);border-radius:7px;padding:5px;font-size:12px;cursor:pointer}' +
			'.nous-per-save:hover{background:rgba(var(--nous-acc-rgb),.32)}' +
			'.nous-per-cancel{background:rgba(var(--nd-tom),.07);border:1px solid rgba(var(--nd-tom),.15);' +
			'color:var(--nd-mut);border-radius:7px;padding:5px 10px;font-size:12px;cursor:pointer}' +
			/* lista de memorias */
			'#nous-mem-list{flex:1;overflow-y:auto;padding:6px 8px}' +
			'#nous-mem-list::-webkit-scrollbar{width:5px}' +
			'#nous-mem-list::-webkit-scrollbar-track{background:transparent}' +
			'#nous-mem-list::-webkit-scrollbar-thumb{background:rgba(var(--nous-acc-rgb),.3);border-radius:4px}' +
			'.nous-mem-item{display:flex;align-items:flex-start;gap:6px;padding:6px 4px;' +
			'border-bottom:1px solid rgba(var(--nd-tom),.05)}' +
			'.nous-mem-item:last-child{border-bottom:none}' +
			'.nous-mem-text{flex:1;padding-top:4px;font-size:13px;line-height:1.45;overflow-wrap:anywhere}' +
			'.nous-mem-acts{display:flex;gap:0;flex-shrink:0}' +
			'.nous-mem-acts button{display:grid;place-items:center;width:28px;height:28px;padding:0;background:none;border:none;' +
			'color:var(--nd-mut);cursor:pointer;font-size:14px;border-radius:7px;transition:background .1s}' +
			'.nous-mem-edit:hover,.nous-mem-pin:hover{background:rgba(var(--nous-acc-rgb),.2)}' +
			'.nous-mem-del:hover{background:rgba(220,60,60,.2)}' +
			'.nous-mem-edit-row{display:flex;gap:5px;flex:1}' +
			'.nous-mem-edit-inp{flex:1;background:rgba(var(--nd-tom),.1);border:1px solid rgba(var(--nous-acc-rgb),.4);' +
			'border-radius:6px;color:var(--nd-txt);padding:3px 6px;font-size:12px}' +
			'.nous-mem-save-btn,.nous-mem-cancel-btn{width:28px;height:28px;background:none;border:none;border-radius:7px;color:inherit;cursor:pointer;font-size:14px;padding:0}' +
			'.nous-mem-empty{color:var(--nd-mut);font-style:italic;padding:10px;text-align:center;font-size:12px}' +
			'.nous-mem-loading{color:var(--nd-mut);padding:10px;text-align:center;font-size:12px}' +
			/* rodape / adicionar */
			'#nous-mem-foot{padding:8px 10px;border-top:1px solid rgba(var(--nd-tom),.07);' +
			'display:flex;gap:6px}' +
			'#nous-mem-inp{flex:1;background:rgba(var(--nd-tom),.07);' +
			'border:1px solid rgba(var(--nd-tom),.15);border-radius:8px;' +
			'color:var(--nd-txt);padding:6px 9px;font-size:12px}' +
			'#nous-mem-inp::placeholder{color:var(--nd-mut)}' +
			'#nous-mem-add{background:rgba(var(--nous-acc-rgb),.18);border:1px solid rgba(var(--nous-acc-rgb),.4);' +
			'color:var(--nd-texto-ouro);border-radius:8px;padding:6px 10px;font-size:12px;cursor:pointer;' +
			'font-weight:600;white-space:nowrap}' +
			'#nous-mem-add:hover{background:rgba(var(--nous-acc-rgb),.32)}' +
			'.nous-mem-acts .nous-mem-pin.on{color:var(--nd-texto-ouro)}.nous-mem-pin.on svg{fill:currentColor}' +
			'#nous-mem-tidy{width:100%;margin-top:8px;padding:6px;border:1px dashed rgba(var(--nous-acc-rgb),.4);border-radius:8px;' +
			'background:transparent;color:var(--nd-texto-ouro);cursor:pointer;font-size:12px}' +
			'#nous-mem-tidy:hover{background:rgba(var(--nous-acc-rgb),.12)}' +
			'.nous-tidy-g{display:flex;gap:7px;align-items:flex-start;padding:7px 4px;font-size:12px;line-height:1.45;' +
			'border-bottom:1px solid rgba(var(--nd-tom),.06);cursor:pointer}' +
			'.nous-tidy-g i{color:var(--nd-mut);font-style:normal}' +
			'.nous-tidy-row{display:flex;gap:6px;margin-top:8px}.nous-tidy-row button{flex:1;padding:6px;border-radius:8px;' +
			'cursor:pointer;border:1px solid rgba(var(--nous-acc-rgb),.4);background:rgba(var(--nous-acc-rgb),.18);color:var(--nd-texto-ouro);font-size:12px}' +
			'#nous-mem-find{width:100%;box-sizing:border-box;margin:2px 0 6px;padding:5px 8px;background:rgba(var(--nd-tom),.07);' +
			'border:1px solid rgba(var(--nd-tom),.15);border-radius:7px;color:var(--nd-txt);font-size:12px;outline:none}#nous-mem-find:focus{border-color:var(--nous-acc)}' +
			'.nous-tidy-row button:disabled{opacity:.45;cursor:default}' +
			'#nous-mem-head span{font-family:var(--nous-letra);letter-spacing:-.01em;font-weight:600}' +
			'.nous-imp-file{display:block;text-align:center;padding:6px;margin:4px 0;border:1px dashed rgba(var(--nous-acc-rgb),.45);' +
			'border-radius:8px;color:var(--nd-texto-ouro);cursor:pointer;font-size:12px}.nous-imp-file:hover{background:rgba(var(--nous-acc-rgb),.12)}' +
			'.nous-imp-txt{width:100%;box-sizing:border-box;min-height:90px;margin-top:6px;padding:6px 8px;resize:vertical;' +
			'background:rgba(var(--nd-tom),.07);border:1px solid rgba(var(--nd-tom),.15);border-radius:8px;color:var(--nd-txt);font-size:12px}';
		var st = document.createElement('style');
		st.id = 'nous-mem-style';
		st.textContent = css;
		document.head.appendChild(st);
	}

	/* ---- Icone cerebro ---- */
	var BRAIN_SVG =
		'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"' +
		' stroke-linecap="round" stroke-linejoin="round">' +
		'<path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96-.44 2.5 2.5 0 0 1-2.96-3.08' +
		' 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.44-4.66z"/>' +
		'<path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96-.44 2.5 2.5 0 0 0 2.96-3.08' +
		' 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.44-4.66z"/>' +
		'</svg>';

	/* ---- Botao flutuante ---- */
	function ensureMemBtn() {
		if (memBtnEl && document.body && document.body.contains(memBtnEl)) return;
		if (!document.body) return;
		memBtnEl = document.createElement('button');
		memBtnEl.id = 'nous-mem-btn';
		memBtnEl.type = 'button';
		memBtnEl.title = 'O que o Nous sabe';
		memBtnEl.setAttribute('aria-label', 'O que o Nous sabe');
		memBtnEl.innerHTML = BRAIN_SVG;
		memBtnEl.addEventListener('click', toggleMemPanel);
		document.body.appendChild(memBtnEl);
		buildMemPanel();
	}

	/* ---- Construcao do painel ---- */
	function buildMemPanel() {
		if (memPanelEl && document.body && document.body.contains(memPanelEl)) return;
		if (!document.body) return;
		memPanelEl = document.createElement('div');
		memPanelEl.id = 'nous-mem-panel';
		memPanelEl.classList.add('nous-hidden');
		/* nao prende o foco: da' para conversar com ele aberto. Esc fecha de dentro dele */
		memPanelEl.setAttribute('role', 'dialog');
		memPanelEl.setAttribute('aria-label', 'O que o Nous sabe');
		memPanelEl.tabIndex = -1;
		document.addEventListener('keydown', function (e) {
			if (e.key !== 'Escape' || e.defaultPrevented || !memOpen || window.NousUI.janelaAberta()) return;
			/* a lista se refaz depois de salvar ou apagar, e o foco cai no body */
			var a = document.activeElement;
			if (a === document.body || memPanelEl.contains(a)) closeMemPanel();
		});
		memPanelEl.innerHTML =
			'<div id="nous-mem-head">' +
			'<span>O que o Nous sabe</span>' +
			'<button id="nous-mem-close" type="button" aria-label="Fechar">&#x2715;</button>' +
			'</div>' +
			'<div id="nous-per-row">' +
			'<label for="nous-per-sel">Persona</label>' +
			'<select id="nous-per-sel"></select>' +
			'<button id="nous-per-new" type="button">+ Nova</button>' +
			'</div>' +
			'<div id="nous-per-form">' +
			'<input class="nous-per-inp" id="nous-per-name" type="text" placeholder="Nome da persona (ex.: trabalho)">' +
			'<input class="nous-per-inp" id="nous-per-folder" type="text" placeholder="Pasta de arquivos (opcional)">' +
			'<div class="nous-per-row2">' +
			'<button class="nous-per-save" id="nous-per-create" type="button">Criar persona</button>' +
			'<button class="nous-per-cancel" id="nous-per-cancel" type="button">Cancelar</button>' +
			'</div></div>' +
			'<div id="nous-mem-list"><div class="nous-mem-loading">Carregando...</div></div>' +
			'<div id="nous-mem-foot">' +
			'<input id="nous-mem-inp" type="text" placeholder="Adicionar memória...">' +
			'<button id="nous-mem-add" type="button">+ Salvar</button>' +
			'</div>';
		document.body.appendChild(memPanelEl);

		memPanelEl.querySelector('#nous-mem-close').addEventListener('click', function() {
			closeMemPanel();
		});
		memPanelEl.querySelector('#nous-per-new').addEventListener('click', function() {
			var f = memPanelEl.querySelector('#nous-per-form');
			f.classList.toggle('active');
		});
		memPanelEl.querySelector('#nous-per-cancel').addEventListener('click', function() {
			memPanelEl.querySelector('#nous-per-form').classList.remove('active');
		});
		memPanelEl.querySelector('#nous-per-create').addEventListener('click', createPersona);
		memPanelEl.querySelector('#nous-per-sel').addEventListener('change', function() {
			switchPersona(this.value);
		});
		memPanelEl.querySelector('#nous-mem-add').addEventListener('click', addMemory);
		memPanelEl.querySelector('#nous-mem-inp').addEventListener('keydown', function(e) {
			if (e.key === 'Enter') addMemory();
		});
	}

	function toggleMemPanel() {
		memOpen = !memOpen;
		if (!memPanelEl) buildMemPanel();
		if (memOpen) {
			memOrigem = document.activeElement;
			memPanelEl.classList.remove('nous-hidden');
			memPanelEl.focus();
			loadUserId(function(uid) {
				if (!uid) {
					memPanelEl.querySelector('#nous-mem-list').innerHTML =
						'<div class="nous-mem-empty">Faça login para ver suas memórias.</div>';
					return;
				}
				loadPersonas(function() { loadMemories(); });
			});
		} else {
			closeMemPanel();
		}
	}

	function closeMemPanel() {
		memOpen = false;
		_memBusy = false;
		if (!memPanelEl || memPanelEl.classList.contains('nous-hidden')) return;
		var dentro = memPanelEl.contains(document.activeElement);
		memPanelEl.classList.add('nous-hidden');
		if (dentro) window.NousUI.devolver(memOrigem);
		memOrigem = null;
	}

	/* ---- Personas ---- */
	function loadPersonas(cb) {
		fetch(MEM_URL + '/personas', { cache: 'no-store' })
			.then(function(r) { return r.json(); })
			.then(function(data) {
				_personas = data || {};
				var sel = memPanelEl.querySelector('#nous-per-sel');
				fetch(MEM_URL + '/persona?user_id=' + encodeURIComponent(_nousUid), { cache: 'no-store' })
					.then(function(r) { return r.json(); })
					.then(function(d) {
						_activePer = d.persona || 'default';
						renderPersonaSel(sel);
						if (cb) cb();
					})
					.catch(function() { if (cb) cb(); });
			})
			.catch(function() { if (cb) cb(); });
	}

	function renderPersonaSel(sel) {
		if (!sel) return;
		sel.innerHTML = '';
		var keys = Object.keys(_personas).sort(function(a, b) {
			if (a === 'default') return -1;
			if (b === 'default') return 1;
			return a.localeCompare(b);
		});
		keys.forEach(function(k) {
			var opt = document.createElement('option');
			opt.value = k;
			opt.textContent = k === 'default' ? 'Padrão' : k;
			if (k === _activePer) opt.selected = true;
			sel.appendChild(opt);
		});
	}

	function switchPersona(name) {
		if (!_nousUid) return;
		_activePer = name;
		fetch(MEM_URL + '/persona', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ user_id: _nousUid, name: name })
		}).then(function() { loadMemories(); }).catch(function() {});
	}

	function createPersona() {
		var name   = (memPanelEl.querySelector('#nous-per-name').value || '').trim();
		var folder = (memPanelEl.querySelector('#nous-per-folder').value || '').trim();
		if (!name) return;
		fetch(MEM_URL + '/persona/config', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ name: name, folder: folder, description: '' })
		}).then(function() {
			memPanelEl.querySelector('#nous-per-name').value = '';
			memPanelEl.querySelector('#nous-per-folder').value = '';
			memPanelEl.querySelector('#nous-per-form').classList.remove('active');
			loadPersonas(function() { switchPersona(name); });
		}).catch(function() {});
	}

	/* ---- Memorias ---- */
	/* _memBusy: "Organizar" ou "Importar" na tela; um recarregar atrasado
	 * (troca de persona, abrir o painel) nao apaga o que o usuario esta vendo. */
	function memDone() { _memBusy = false; loadMemories(); }

	function loadMemories() {
		if (!_nousUid || _memBusy) return;
		var list = memPanelEl.querySelector('#nous-mem-list');
		list.innerHTML = '<div class="nous-mem-loading">Carregando...</div>';
		fetch(MEM_URL + '/memories?user_id=' + encodeURIComponent(_nousUid) +
			'&persona=' + encodeURIComponent(_activePer), { cache: 'no-store' })
			.then(function(r) { return r.json(); })
			.then(function(mems) { if (!_memBusy) renderMemories(mems); })
			.catch(function() {
				if (!_memBusy) list.innerHTML = '<div class="nous-mem-empty">A memória não respondeu. Abra o Nous pelo atalho e tente de novo.</div>';
			});
	}

	function renderMemories(mems) {
		var list = memPanelEl.querySelector('#nous-mem-list');
		_editingId = null;
		if (!mems || !mems.length) {
			list.innerHTML = '<div class="nous-mem-empty">Nenhuma memória nesta persona.<br>' +
				'Já escreveu sobre você em algum lugar (currículo, "sobre mim", memórias do ChatGPT)? Importe abaixo.</div>';
			memIO(list);
			return;
		}
		list.innerHTML = '';
		if (mems.length >= 8) {
			var find = document.createElement('input');
			find.type = 'search';
			find.id = 'nous-mem-find';
			find.placeholder = 'Procurar entre ' + mems.length + ' memórias';
			find.setAttribute('aria-label', 'Procurar memória');
			find.addEventListener('input', function() {
				var q = _sem(find.value.trim()), vis = 0;
				list.querySelectorAll('.nous-mem-item').forEach(function(it) {
					var ok = !q || _sem(it.textContent).indexOf(q) >= 0;
					it.style.display = ok ? '' : 'none';
					if (ok) vis++;
				});
				var nada = list.querySelector('#nous-mem-none');
				if (nada) nada.style.display = vis ? 'none' : '';
			});
			list.appendChild(find);
			var none = document.createElement('div');
			none.id = 'nous-mem-none';
			none.className = 'nous-mem-empty';
			none.style.display = 'none';
			none.textContent = 'Nenhuma memória com esse texto.';
			list.appendChild(none);
		}
		mems.forEach(function(m) {
			var item = document.createElement('div');
			item.className = 'nous-mem-item';
			item.dataset.id = m.id;
			item.innerHTML =
				'<span class="nous-mem-text">' + _esc(m.text) + '</span>' +
				'<div class="nous-mem-acts">' +
				'<button class="nous-mem-pin' + (m.pinned ? ' on' : '') + '" type="button" title="' +
				(m.pinned ? 'Fixada: entra em toda conversa. Clique para soltar' : 'Fixar: entra em toda conversa') +
				'" aria-pressed="' + !!m.pinned + '">' + NousIcone('pino') + '</button>' +
				'<button class="nous-mem-edit" title="Editar" type="button">' + NousIcone('lapis') + '</button>' +
				'<button class="nous-mem-del" title="Apagar" type="button">' + NousIcone('lixo') + '</button>' +
				'</div>';
			item.querySelector('.nous-mem-pin').addEventListener('click', function() { pinMem(m.id, !m.pinned); });
			item.querySelector('.nous-mem-edit').addEventListener('click', function() { startEdit(item, m); });
			item.querySelector('.nous-mem-del').addEventListener('click', function() { deleteMem(m.id, m); });
			list.appendChild(item);
		});
		if (mems.length >= 2) {
			var tidy = document.createElement('button');
			tidy.type = 'button';
			tidy.id = 'nous-mem-tidy';
			tidy.innerHTML = NousIcone('varinha') + ' Organizar memórias';
			tidy.title = 'O Nous procura memórias repetidas ou que se contradizem e propõe juntar. Você aprova antes.';
			tidy.addEventListener('click', tidyMemories);
			list.appendChild(tidy);
		}
		memIO(list);
	}

	/* ---- Importar / exportar (v2.9) ---- */
	function memIO(list) {
		var row = document.createElement('div');
		row.className = 'nous-tidy-row';
		row.innerHTML = '<button type="button" id="nous-mem-imp" title="Trazer fatos de um arquivo ou texto: o Nous propõe, você escolhe">' + NousIcone('subir') + ' Importar</button>' +
			'<button type="button" id="nous-mem-exp" title="Baixar todas as memórias (backup ou outro computador)">' + NousIcone('baixar') + ' Exportar</button>';
		row.querySelector('#nous-mem-imp').addEventListener('click', importStart);
		row.querySelector('#nous-mem-exp').addEventListener('click', exportMemories);
		list.appendChild(row);
	}

	function exportMemories() {
		if (!_nousUid) return;
		fetch(MEM_URL + '/memories/export?user_id=' + encodeURIComponent(_nousUid), { cache: 'no-store' })
			.then(function(r) { if (!r.ok) throw new Error(); return r.blob(); })
			.then(function(blob) { return blob.text().then(function(t) { return [blob, JSON.parse(t).memorias.length]; }); })
			.then(function(par) {
				var blob = par[0];
				if (window.NousUI && window.NousUI.toast) window.NousUI.toast(par[1] ? window.NousUI.qtd(par[1], 'memória exportada.', 'memórias exportadas.') : 'Nenhuma memória para exportar.');
				if (!par[1]) return;
				var a = document.createElement('a');
				a.href = URL.createObjectURL(blob);
				a.download = 'memorias-nous-' + new Date().toISOString().slice(0, 10) + '.json';
				document.body.appendChild(a);
				a.click();
				setTimeout(function() { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
			}).catch(function() {
				if (window.NousUI && window.NousUI.toast) window.NousUI.toast('Não consegui exportar. A API de memória está no ar?', { tipo: 'erro' });
			});
	}

	function importStart() {
		_memBusy = true;
		var list = memPanelEl.querySelector('#nous-mem-list');
		list.innerHTML =
			'<div class="nous-mem-empty" style="text-align:left">Escolha um arquivo (.txt, .md, .docx, .pdf ou um backup .json do Nous) ' +
			'ou cole um texto sobre você. O Nous propõe os fatos e você escolhe o que guardar.</div>' +
			'<label class="nous-imp-file">' + NousIcone('pasta') + ' Escolher arquivo<input type="file" accept=".txt,.md,.markdown,.docx,.pdf,.html,.htm,.json" style="display:none"></label>' +
			'<textarea class="nous-imp-txt" placeholder="...ou cole aqui. Dica: no ChatGPT, Configurações > Personalização > Memória > Gerenciar: copie a lista e cole."></textarea>' +
			'<div class="nous-tidy-row"><button type="button" id="nous-imp-read">Ler o texto</button>' +
			'<button type="button" id="nous-imp-no">Cancelar</button></div>';
		list.querySelector('#nous-imp-no').addEventListener('click', memDone);
		list.querySelector('input[type=file]').addEventListener('change', function(e) {
			var f = e.target.files && e.target.files[0];
			if (f) importExtract(MEM_URL + '/memories/import/extract?user_id=' + encodeURIComponent(_nousUid) +
				'&nome=' + encodeURIComponent(f.name), { method: 'POST', body: f });
		});
		list.querySelector('#nous-imp-read').addEventListener('click', function() {
			var t = list.querySelector('.nous-imp-txt').value.trim();
			if (t) importExtract(MEM_URL + '/memories/import/extract', { method: 'POST',
				headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: _nousUid, texto: t }) });
		});
	}

	function importExtract(url, opts) {
		var list = memPanelEl.querySelector('#nous-mem-list');
		list.innerHTML = '<div class="nous-mem-loading">Lendo... (um texto longo pode levar alguns minutos)</div>';
		fetch(url, opts).then(function(r) { return r.json(); }).then(function(d) {
			if (d.error) throw new Error(d.error);
			var fs = d.fatos || [], novos = fs.filter(function(f) { return !f.ja; }).length;
			if (!fs.length) throw new Error('Não achei nada sobre você neste texto.');
			if (!novos) throw new Error('Nada novo: o Nous já sabe tudo o que está neste texto.');
			list.innerHTML = '<div class="nous-mem-empty" style="text-align:left">' +
				(d.origem === 'backup' ? 'Backup do Nous: ' : 'O Nous encontrou: ') + window.NousUI.qtd(novos, 'fato novo', 'fatos novos') + '. Desmarque o que estiver errado.' +
				(d.truncado ? '<br>O texto era longo: li só o começo.' : '') + '</div>' +
				fs.map(function(f, i) {
					return '<label class="nous-tidy-g"><input type="checkbox" data-f="' + i + '"' + (f.ja ? ' disabled' : ' checked') + '>' +
						'<span>' + _esc(f.text) + (f.ja ? ' <i>(já sei)</i>' : '') + (f.pinned ? ' <i>' + NousIcone('pino') + '</i>' : '') + '</span></label>';
				}).join('') +
				'<div class="nous-tidy-row"><button type="button" id="nous-imp-all">Marcar todas</button>' +
				'<button type="button" id="nous-imp-none">Nenhuma</button></div>' +
				'<div class="nous-tidy-row"><button type="button" id="nous-imp-ok">Guardar marcadas</button>' +
				'<button type="button" id="nous-imp-no2">Cancelar</button></div>';
			function conta() {
				var n = list.querySelectorAll('[data-f]:checked:not(:disabled)').length;
				var ok = list.querySelector('#nous-imp-ok');
				ok.textContent = n ? 'Guardar ' + n : 'Nada marcado';
				ok.disabled = !n;
			}
			list.querySelectorAll('[data-f]').forEach(function(cb) { cb.addEventListener('change', conta); });
			['all', 'none'].forEach(function(k) {
				list.querySelector('#nous-imp-' + k).addEventListener('click', function() {
					list.querySelectorAll('[data-f]:not(:disabled)').forEach(function(cb) { cb.checked = k === 'all'; });
					conta();
				});
			});
			conta();
			list.querySelector('#nous-imp-no2').addEventListener('click', memDone);
			list.querySelector('#nous-imp-ok').addEventListener('click', function() {
				var sel = [];
				list.querySelectorAll('[data-f]').forEach(function(cb) { if (cb.checked && !cb.disabled) sel.push(fs[+cb.getAttribute('data-f')]); });
				if (!sel.length) { memDone(); return; }
				fetch(MEM_URL + '/memories/import/apply', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ user_id: _nousUid, persona: _activePer, fatos: sel })
				}).then(function(r) { return r.json(); }).then(function(d) {
					if (window.NousUI && window.NousUI.toast) window.NousUI.toast(window.NousUI.qtd(d.salvas || 0, 'memória guardada.', 'memórias guardadas.') + (d.recusadas ? ' ' + window.NousUI.qtd(d.recusadas, 'recusada: parecia uma ordem escondida', 'recusadas: pareciam ordens escondidas') + ' para a IA.' : ''));
					memDone();
				}, memDone);
			});
		}).catch(function(e) {
			list.innerHTML = '<div class="nous-mem-empty">' + _esc(e.message || 'Não consegui ler agora.') + '</div>';
			setTimeout(memDone, 4000);
		});
	}

	function pinMem(id, pinned) {
		if (!_nousUid) return;
		fetch(MEM_URL + '/memories/' + id + '/pin', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ user_id: _nousUid, pinned: pinned })
		}).then(function() { loadMemories(); }).catch(loadMemories);
	}

	/* Faxina: o modelo PROPOE, o usuario marca o que aceita e aplica. */
	function tidyMemories() {
		_memBusy = true;
		var list = memPanelEl.querySelector('#nous-mem-list');
		list.innerHTML = '<div class="nous-mem-loading">Lendo as memórias... (pode levar um minuto)</div>';
		fetch(MEM_URL + '/memories/tidy', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ user_id: _nousUid, persona: _activePer })
		}).then(function(r) { return r.json(); }).then(function(d) {
			if (d.error) throw new Error(d.error);
			var gs = d.grupos || [];
			if (!gs.length) {
				list.innerHTML = '<div class="nous-mem-empty">Tudo em ordem: nada repetido nem contraditório.</div>';
				setTimeout(memDone, 2500);
				return;
			}
			list.innerHTML = '<div class="nous-mem-empty" style="text-align:left">Marque o que pode juntar:</div>' +
				gs.map(function(g, i) {
					return '<label class="nous-tidy-g"><input type="checkbox" checked data-g="' + i + '">' +
						'<span><b>' + (g.motivo === 'contradicao' ? 'Contradição' : 'Repetida') + ':</b> ' +
						g.antes.map(_esc).join(' <i>+</i> ') + '<br>&rarr; <b>' + _esc(g.texto) + '</b></span></label>';
				}).join('') +
				'<div class="nous-tidy-row"><button type="button" id="nous-tidy-ok">Aplicar</button>' +
				'<button type="button" id="nous-tidy-no">Cancelar</button></div>';
			list.querySelector('#nous-tidy-no').addEventListener('click', memDone);
			list.querySelector('#nous-tidy-ok').addEventListener('click', function() {
				var sel = [];
				list.querySelectorAll('[data-g]').forEach(function(cb) {
					if (cb.checked) sel.push(gs[+cb.getAttribute('data-g')]);
				});
				fetch(MEM_URL + '/memories/tidy/apply', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ user_id: _nousUid, grupos: sel })
				}).then(memDone, memDone);
			});
		}).catch(function(e) {
			list.innerHTML = '<div class="nous-mem-empty">' + _esc(e.message || 'Não consegui organizar agora.') + '</div>';
			setTimeout(memDone, 4000);
		});
	}

	function startEdit(item, m) {
		_editingId = m.id;
		var inp = document.createElement('input');
		inp.className = 'nous-mem-edit-inp';
		inp.type = 'text';
		inp.value = m.text;
		var saveBtn   = document.createElement('button');
		saveBtn.type  = 'button';
		saveBtn.className = 'nous-mem-save-btn';
		saveBtn.textContent = '✓';
		saveBtn.title = 'Salvar';
		var cancelBtn = document.createElement('button');
		cancelBtn.type  = 'button';
		cancelBtn.className = 'nous-mem-cancel-btn';
		cancelBtn.textContent = '✕';
		cancelBtn.title = 'Cancelar';
		var row = document.createElement('div');
		row.className = 'nous-mem-edit-row';
		row.appendChild(inp);
		row.appendChild(saveBtn);
		row.appendChild(cancelBtn);
		item.innerHTML = '';
		item.appendChild(row);
		inp.focus();
		saveBtn.addEventListener('click', function() { saveMem(m.id, inp.value); });
		cancelBtn.addEventListener('click', loadMemories);
		inp.addEventListener('keydown', function(e) {
			if (e.key === 'Enter') saveMem(m.id, inp.value);
			if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); loadMemories(); memPanelEl.focus(); }
		});
	}

	function saveMem(id, text) {
		text = (text || '').trim();
		if (!text || !_nousUid) { loadMemories(); return; }
		fetch(MEM_URL + '/memories/' + id, {
			method: 'PUT',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ user_id: _nousUid, text: text })
		}).then(function() { loadMemories(); }).catch(loadMemories);
	}

	/* Apaga na hora e oferece Desfazer (recria a memoria com o mesmo texto,
	 * persona e alfinete) em vez de perguntar "tem certeza?". */
	function deleteMem(id, m) {
		if (!_nousUid) return;
		fetch(MEM_URL + '/memories/' + id + '?user_id=' + encodeURIComponent(_nousUid), {
			method: 'DELETE'
		}).then(function() {
			loadMemories();
			if (m && window.NousUI && window.NousUI.toast) window.NousUI.toast('Memória apagada.', { acao: function() {
				fetch(MEM_URL + '/memories/import/apply', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ user_id: _nousUid, persona: m.persona || _activePer, fatos: [{ text: m.text, pinned: m.pinned, persona: m.persona }] })
				}).then(function() { loadMemories(); });
			} });
		}).catch(loadMemories);
	}

	function addMemory() {
		var inp  = memPanelEl.querySelector('#nous-mem-inp');
		var text = (inp.value || '').trim();
		if (!text || !_nousUid) return;
		fetch(MEM_URL + '/memories', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ user_id: _nousUid, text: text, persona: _activePer })
		}).then(function() {
			inp.value = '';
			loadMemories();
		}).catch(function() {});
	}

	function _sem(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

	function _esc(s) {
		return (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
	}

	/* ====================== Loja de Modelos (v2.2) ======================
	 * Painel com o catalogo curado servido pelo monitor (8990/catalog):
	 * recomendados para ESTA maquina primeiro, download em 1 clique com
	 * progresso real. O estado do download vive no monitor — pode fechar
	 * e reabrir o painel sem perder nada.
	 * ==================================================================== */
	var storeJan = null, storeEl = null, storeOpen = false, storeTimer = null;
	var storeSim = null;   /* {vram_gb, ram_gb, gpu}: "e se eu tivesse outra maquina?" */
	var storeFilt = '', storeData = null, _pullPrev = {};   /* filtro escolhido, ultimo /catalog, status anterior dos downloads */
	var CAT_LABEL = {
		leve: 'Leve e rápido', conversa: 'Conversa e escrita',
		raciocinio: 'Raciocínio', programacao: 'Programação'
	};

	function injectStoreStyle() {
		if (document.getElementById('nous-store-style')) return;
		var css =
			'#nous-store-ov{position:fixed;inset:0;z-index:10000;background:var(--nd-veu);' +
			'display:flex;align-items:center;justify-content:center}' +
			'#nous-store-ov.nous-hidden{display:none}' +
			'#nous-store{width:460px;max-width:92vw;max-height:82vh;display:flex;flex-direction:column;' +
			'font-family:var(--nous-letra);font-size:13px;color:var(--nd-txt);' +
			'background:var(--nous-vidro-janela);-webkit-backdrop-filter:var(--nous-desfoque);backdrop-filter:var(--nous-desfoque);border:1px solid rgba(var(--nous-acc-rgb),.4);' +
			'border-radius:16px;box-shadow:0 16px 48px var(--nd-sombra);overflow:hidden}' +
			'#nous-store-head{display:flex;align-items:center;gap:8px;padding:14px 16px 10px}' +
			'#nous-store-head span{flex:1;font-weight:700;font-size:15px;letter-spacing:-.01em;color:var(--nd-texto-ouro)}' +
			'#nous-store-close{background:none;border:none;color:var(--nd-mut);cursor:pointer;font-size:19px;line-height:1}' +
			'#nous-store-close:hover{color:var(--nd-txt)}' +
			'#nous-store-hw{padding:0 16px 10px;font-size:12px;color:var(--nd-mut);' +
			'border-bottom:1px solid rgba(var(--nd-tom),.07)}' +
			'#nous-store-list{flex:1;overflow-y:auto;padding:10px 12px 14px}' +
			'#nous-store-list::-webkit-scrollbar{width:6px}' +
			'#nous-store-list::-webkit-scrollbar-thumb{background:rgba(var(--nous-acc-rgb),.3);border-radius:4px}' +
			'.nous-store-card{border:1px solid rgba(var(--nd-tom),.09);border-radius:12px;' +
			'padding:10px 12px;margin-bottom:8px;background:rgba(var(--nd-tom),.03)}' +
			'.nous-store-card.nous-rec{border-color:rgba(var(--nous-acc-rgb),.55);background:rgba(var(--nous-acc-rgb),.07)}' +
			'.nous-store-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
			'.nous-store-name{font-weight:700;font-size:13px}' +
			'.nous-store-badge{font-size:12px;font-weight:600;padding:2px 7px;border-radius:99px;white-space:nowrap}' +
			'.nous-b-rec{background:rgba(var(--nous-acc-rgb),.22);color:var(--nd-texto-ouro);border:1px solid rgba(var(--nous-acc-rgb),.5)}' +
			'.nous-b-ok{background:rgba(var(--nd-tom),.08);color:var(--nd-txt);border:1px solid rgba(var(--nd-tom),.15)}' +
			'.nous-b-heavy{background:rgba(220,60,60,.12);color:var(--nd-perigo);border:1px solid rgba(220,60,60,.35)}' +
			'.nous-b-inst{background:rgba(58,208,122,.14);color:var(--nd-ok);border:1px solid rgba(58,208,122,.4)}' +
			'.nous-b-vis{background:rgba(110,150,230,.14);color:var(--nd-azul);border:1px solid rgba(110,150,230,.35)}' +
			'.nous-store-desc{margin:5px 0 7px;font-size:12px;line-height:1.45;opacity:.8}' +
			'.nous-store-speed{margin:-3px 0 7px;font-size:12px;color:var(--nd-mut)}' +
			'.nous-store-speed b{color:var(--nd-texto-ouro);font-weight:600}' +
			'.nous-store-row{display:flex;align-items:center;gap:10px}' +
			'.nous-store-size{font-size:12px;color:var(--nd-mut);flex:1}' +
			'.nous-store-btn{background:rgba(var(--nous-acc-rgb),.18);border:1px solid rgba(var(--nous-acc-rgb),.45);' +
			'color:var(--nd-texto-ouro);border-radius:8px;padding:5px 14px;font-size:12px;font-weight:600;cursor:pointer;' +
			'transition:background .15s}' +
			'.nous-store-btn:hover{background:rgba(var(--nous-acc-rgb),.32)}' +
			'.nous-store-prog{flex:1;display:flex;flex-direction:column;gap:4px}' +
			'.nous-store-ptxt{font-size:12px;color:var(--nd-mut);font-variant-numeric:tabular-nums}' +
			'.nous-store-err{font-size:12px;color:var(--nd-perigo);flex:1}' +
			'.nous-store-empty{color:var(--nd-mut);text-align:center;padding:22px 10px;font-size:12px;line-height:1.5}' +
			/* v2.9: qualquer modelo + simulacao */
			'#nous-store-tools{padding:10px 12px 4px;border-bottom:1px solid rgba(var(--nd-tom),.07)}' +
			'.nous-store-any{display:flex;gap:6px}' +
			'#nous-store-name,#nous-sim-gpu,#nous-store-sim select{box-sizing:border-box;padding:6px 9px;background:rgba(var(--nd-tom),.07);' +
			'border:1px solid rgba(var(--nous-acc-rgb),.28);border-radius:8px;color:var(--nd-txt);font-size:12px;outline:none;color-scheme:var(--nd-esquema)}' +
			'#nous-store-name{flex:1;min-width:0}#nous-store-name:focus{border-color:var(--nous-acc)}' +
			'#nous-store-res{margin-top:8px}#nous-store-res .nous-store-card{margin-bottom:4px}' +
			'.nous-store-note{font-size:12px;color:var(--nd-mut);margin:2px 0 6px}.nous-store-res .nous-store-err{display:block}' +
			'.nous-store-links{display:flex;flex-wrap:wrap;gap:4px 14px;padding:6px 0 4px}' +
			'#nous-store-simbtn,#nous-store-anybtn{background:none;border:none;color:var(--nd-texto-ouro);cursor:pointer;font-size:12px;min-height:28px;padding:2px 0}' +
			'#nous-store-simbtn:hover,#nous-store-anybtn:hover{text-decoration:underline}' +
			'#nous-store-anybox{padding:2px 0 4px}#nous-store-anybox.nous-hidden{display:none}#nous-store-anybox .nous-store-note{margin-top:5px}' +
			'#nous-store-chips{display:flex;flex-wrap:wrap;gap:5px}' +
			'.nous-store-chip{min-height:28px;padding:3px 10px;border-radius:99px;border:1px solid rgba(var(--nous-acc-rgb),.35);background:transparent;' +
			'color:var(--nd-texto-ouro);font-size:12px;cursor:pointer}.nous-store-chip small{font-size:12px;color:inherit}' +
			'.nous-store-chip:hover{background:rgba(var(--nous-acc-rgb),.14)}.nous-store-chip.on{background:rgba(var(--nous-acc-rgb),.3);border-color:rgba(var(--nous-acc-rgb),.7)}' +
			'.nous-store-mem{margin:-4px 0 7px;font-size:12px;color:var(--nd-mut)}.nous-store-mem b{color:var(--nd-perigo)}' +
			'.nous-store-warn{color:var(--nd-texto-ouro);opacity:1}' +
			'#nous-store-head span{font-family:var(--nous-letra);letter-spacing:-.01em}' +
			'#nous-store-sim{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:4px 0 8px;font-size:12px}' +
			'#nous-store-sim.nous-hidden{display:none}#nous-store-sim label{display:flex;gap:5px;align-items:center;opacity:.9}' +
			'#nous-sim-gpu{flex:1;min-width:140px}' +
			'#nous-store-hw.nous-store-simon{color:var(--nd-texto-ouro);opacity:1}' +
			'.nous-store-btn:disabled{opacity:.4;cursor:default}';
		var st = document.createElement('style');
		st.id = 'nous-store-style';
		st.textContent = css;
		document.head.appendChild(st);
	}

	function buildStore() {
		if (storeEl && document.body && document.body.contains(storeEl)) return;
		if (!document.body) return;
		injectStoreStyle();
		storeEl = document.createElement('div');
		storeEl.id = 'nous-store-ov';
		storeEl.classList.add('nous-hidden');
		storeEl.innerHTML =
			'<div id="nous-store">' +
			'<div id="nous-store-head"><span>Modelos de IA</span>' +
			'<button id="nous-store-close" type="button" aria-label="Fechar">&#x2715;</button></div>' +
			'<div id="nous-store-hw">Analisando sua máquina...</div>' +
			'<div id="nous-store-tools">' +
			'<div id="nous-store-chips" role="group" aria-label="Filtrar modelos"></div>' +
			'<div class="nous-store-links"><button id="nous-store-anybtn" type="button" aria-expanded="false">' + NousIcone('lupa') + ' Procurar outro modelo</button>' +
			'<button id="nous-store-simbtn" type="button">' + NousIcone('ajuste') + ' E se eu tivesse outra máquina?</button></div>' +
			'<div id="nous-store-anybox" class="nous-hidden"><div class="nous-store-any"><input id="nous-store-name" type="text" spellcheck="false" ' +
			'aria-label="Nome ou link do modelo" placeholder="Nome (qwen3:8b) ou link do ollama.com / Hugging Face">' +
			'<button class="nous-store-btn" id="nous-store-chk" type="button">Conferir</button></div>' +
			'<div class="nous-store-note">O Nous confere o tamanho e se cabe na sua máquina antes de baixar. ' +
			'Do Hugging Face, use repositórios com "GGUF" no nome.</div></div>' +
			'<div id="nous-store-res"></div>' +
			'<div id="nous-store-sim" class="nous-hidden">' +
			'<label>Placa de vídeo <select id="nous-sim-vram">' +
			[[0, 'sem placa (só processador)'], [4, '4 GB'], [6, '6 GB'], [8, '8 GB'], [10, '10 GB'], [12, '12 GB'], [16, '16 GB'],
				[20, '20 GB'], [24, '24 GB'], [32, '32 GB'], [48, '48 GB']].map(function (o) {
				return '<option value="' + o[0] + '">' + o[1] + '</option>';
			}).join('') + '</select></label>' +
			'<label>Memória RAM <select id="nous-sim-ram">' + [8, 16, 32, 64, 128].map(function (g) {
				return '<option value="' + g + '">' + g + ' GB</option>';
			}).join('') + '</select></label>' +
			'<input id="nous-sim-gpu" type="text" placeholder="Modelo da placa (opcional, ex.: RTX 4070)">' +
			'<button class="nous-store-btn" id="nous-sim-go" type="button">Simular</button></div>' +
			'</div>' +
			'<div id="nous-store-list"><div class="nous-store-empty">Carregando catálogo...</div></div>' +
			'</div>';
		document.body.appendChild(storeEl);
		storeJan = window.NousUI.janela(storeEl.firstChild, { titulo: 'Modelos de IA', esc: closeStore });
		storeEl.addEventListener('click', function (e) {
			if (e.target === storeEl) closeStore();
		});
		storeEl.querySelector('#nous-store-close').addEventListener('click', closeStore);
		storeEl.querySelector('#nous-store-chk').addEventListener('click', checkModel);
		storeEl.querySelector('#nous-store-name').addEventListener('keydown', function (e) {
			if (e.key === 'Enter') checkModel();
		});
		storeEl.querySelector('#nous-store-simbtn').addEventListener('click', function () {
			if (storeSim) { storeSim = null; storeRefresh(); return; }
			storeEl.querySelector('#nous-store-sim').classList.toggle('nous-hidden');
		});
		storeEl.querySelector('#nous-store-anybtn').addEventListener('click', function () {
			var box = storeEl.querySelector('#nous-store-anybox'), abre = box.classList.contains('nous-hidden');
			box.classList.toggle('nous-hidden', !abre);
			this.setAttribute('aria-expanded', abre ? 'true' : 'false');
			if (abre) storeEl.querySelector('#nous-store-name').focus();
		});
		storeEl.querySelector('#nous-store-chips').addEventListener('click', function (e) {
			var b = e.target.closest('[data-filt]');
			if (!b || !storeData) return;
			storeFilt = b.getAttribute('data-filt');
			renderStore(storeData);
		});
		storeEl.querySelector('#nous-store-list').addEventListener('click', function (e) {
			var b = e.target.closest('[data-filt-reset]');
			if (b && storeData) { storeFilt = ''; renderStore(storeData); }
		});
		storeEl.querySelector('#nous-sim-go').addEventListener('click', function () {
			storeSim = { vram_gb: storeEl.querySelector('#nous-sim-vram').value,
				ram_gb: storeEl.querySelector('#nous-sim-ram').value,
				gpu: storeEl.querySelector('#nous-sim-gpu').value.trim() };
			storeEl.querySelector('#nous-store-sim').classList.add('nous-hidden');
			storeRefresh();
		});
	}

	/* ---- Qualquer modelo (v2.9): confere tamanho e se cabe ANTES de baixar ---- */
	function checkModel() {
		var inp = storeEl.querySelector('#nous-store-name'), res = storeEl.querySelector('#nous-store-res');
		var name = inp.value.trim();
		if (!name) return;
		res.innerHTML = '<div class="nous-store-note">Conferindo no catálogo do Ollama...</div>';
		fetch(MON_URL + '/model/check?name=' + encodeURIComponent(name), { cache: 'no-store' })
			.then(function (r) { return r.json(); })
			.then(function (d) {
				if (!d.ok) { res.innerHTML = '<div class="nous-store-note nous-store-err">' + _esc(d.erro || 'Não achei esse modelo.') + '</div>'; return; }
				var badge = d.installed ? '<span class="nous-store-badge nous-b-inst">Instalado</span>' :
					d.fit === 'recomendado' ? '<span class="nous-store-badge nous-b-rec">Bom para sua máquina</span>' :
					d.fit === 'ok' ? '<span class="nous-store-badge nous-b-ok">Roda na sua máquina</span>' :
					'<span class="nous-store-badge nous-b-heavy">Pesado para sua máquina</span>';
				if (d.vision) badge += '<span class="nous-store-badge nous-b-vis">Entende imagens</span>';
				var aviso = !d.cabe_disco ? '<div class="nous-store-err">Falta espaço: precisa de ~' + (d.download_gb + 2) +
					' GB livres e o disco tem ' + d.disk_free_gb + ' GB.</div>' :
					d.fit === 'pesado' ? '<div class="nous-store-err">Pode não abrir ou ficar muito lento nesta máquina.</div>' : '';
				res.innerHTML = '<div class="nous-store-card"><div class="nous-store-top"><span class="nous-store-name">' +
					_esc(d.name) + '</span>' + badge + '</div>' + _speedTxt(d) + aviso +
					'<div class="nous-store-row"><span class="nous-store-size">~' + d.download_gb + ' GB de download</span>' +
					(d.installed ? '' : '<button class="nous-store-btn" type="button" id="nous-store-anyget"' +
						(d.cabe_disco ? '' : ' disabled') + '>Baixar</button>') + '</div></div>';
				var b = res.querySelector('#nous-store-anyget');
				if (b) b.addEventListener('click', function () {
					confirmarPesado(d.fit, d.name).then(function (sim) {
						if (!sim) return;
						b.disabled = true;
						startPull(d.name).then(function (ok) {
							if (ok) { res.innerHTML = ''; inp.value = ''; }
							else { b.disabled = false; res.insertAdjacentHTML('beforeend', '<div class="nous-store-err">Não consegui iniciar o download. Confira de novo.</div>'); }
						});
					});
				});
			})
			.catch(function () { res.innerHTML = '<div class="nous-store-note nous-store-err">A loja está indisponível. Abra o Nous pelo atalho.</div>'; });
	}

	function CAT(m) { var c = CAT_LABEL[m.category] || m.category; return c ? ' · ' + c : ''; }

	function openStore() {
		buildStore();
		if (!storeEl) return;
		storeOpen = true;
		storeEl.classList.remove('nous-hidden');
		storeJan.abriu();
		storeRefresh();
	}

	function closeStore() {
		storeOpen = false;
		storeSim = null;  /* reabrir mostra sempre a maquina de verdade */
		if (storeEl) { storeEl.classList.add('nous-hidden'); storeJan.fechou(); }
		if (storeTimer) { clearTimeout(storeTimer); storeTimer = null; }
	}

	function storeRefresh() {
		if (!storeOpen || !storeEl) return;
		var q = storeSim ? '?vram_gb=' + encodeURIComponent(storeSim.vram_gb) + '&ram_gb=' + encodeURIComponent(storeSim.ram_gb) +
			'&gpu=' + encodeURIComponent(storeSim.gpu || '') : '';
		fetch(MON_URL + '/catalog' + q, { cache: 'no-store' })
			.then(function (r) { return r.json(); })
			.then(renderStore)
			.catch(function () {
				var list = storeEl.querySelector('#nous-store-list');
				if (list) list.innerHTML =
					'<div class="nous-store-empty">A loja está indisponível.<br>' +
					'Abra o Nous pelo atalho da área de trabalho e tente de novo.</div>';
			});
	}

	function _hwLine(hw) {
		if (!hw) return '';
		if (hw.simulado) {
			return NousIcone('ajuste') + ' Simulação: ' + (hw.tier === 'cpu' ? 'sem placa de vídeo' : _esc(hw.gpu_name) + ' · ' + hw.vram_gb + ' GB de VRAM') +
				' · ' + hw.ram_gb + ' GB de RAM (não é a sua máquina)';
		}
		if (hw.tier === 'cpu') {
			return 'Sua máquina: sem GPU dedicada — modo CPU' +
				(hw.ram_gb ? ' · ' + hw.ram_gb + ' GB de RAM' : '');
		}
		return 'Sua máquina: ' + _esc(hw.gpu_name || 'GPU') + ' · ' + hw.vram_gb + ' GB de VRAM';
	}

	/* Estimativa do monitor (tokens/s) em palavras por segundo: ~0,7 palavra
	 * por token em portugues. Abaixo de ~3 palavras/s a leitura fica arrastada. */
	function _speedTxt(m) {
		var s = m.speed;
		if (!s || !s.tps) return '';
		var wps = Math.max(1, Math.round(s.tps * 0.7));
		var nivel = wps >= 15 ? 'rápido' : wps >= 6 ? 'bom' : wps >= 3 ? 'devagar' : 'muito lento';
		var onde = s.onde === 'misto' ? ' · parte fica na RAM' : s.onde === 'cpu' ? ' · roda no processador' : '';
		return '<div class="nous-store-speed">Velocidade estimada: <b>' + nivel + '</b> (~' + wps +
			' palavras/s)' + onde + '</div>';
	}

	/* "Ocupa ~7 GB dos 16 GB da placa": o selo explicado em numeros */
	function _memTxt(m, hw) {
		if (!hw || !m.min_vram_gb) return '';
		if (hw.tier !== 'cpu' && hw.vram_gb) {
			return '<div class="nous-store-mem">Ocupa ~' + m.min_vram_gb + ' GB dos ' + hw.vram_gb + ' GB da placa' +
				(m.min_vram_gb > hw.vram_gb ? ' — <b>não cabe</b>' : '') + '</div>';
		}
		return hw.ram_gb ? '<div class="nous-store-mem">Precisa de ~' + m.min_ram_cpu_gb + ' GB de RAM (a máquina tem ' + hw.ram_gb + ' GB)</div>' : '';
	}

	function confirmarPesado(fit, nome) {
		if (fit !== 'pesado') return Promise.resolve(true);
		var txt = nome + ' é pesado para a sua máquina: pode não abrir ou responder muito devagar.';
		if (window.NousUI && window.NousUI.confirmar) return window.NousUI.confirmar(txt, { titulo: 'Baixar mesmo assim?', ok: 'Baixar mesmo assim' });
		return Promise.resolve(window.confirm(txt + ' Baixar mesmo assim?'));
	}

	var FILTROS = [['', 'Todos'], ['cabe', 'Cabem aqui'], ['leve', 'Leves'], ['conversa', 'Conversa'],
		['raciocinio', 'Raciocínio'], ['programacao', 'Programação'], ['visao', 'Entendem imagens']];

	function _passa(m, f) {
		if (!f) return true;
		if (f === 'cabe') return m.fit !== 'pesado';
		if (f === 'visao') return !!m.vision;
		return m.category === f;
	}

	function renderStore(data) {
		if (!storeOpen || !storeEl) return;
		storeData = data;
		/* aviso quando um download termina (o painel acompanha a cada 2 s) */
		(data.models || []).concat(data.outros || []).forEach(function (m) {
			var tag = m.tag, st = m.pull && m.pull.status;
			if (_pullPrev[tag] === 'baixando' && st && st !== 'baixando' && window.NousUI && window.NousUI.toast) {
				if (st === 'pronto') window.NousUI.toast((m.name || tag) + ' pronto. Escolha no seletor de modelos, dentro do campo de mensagem.');
				else window.NousUI.toast('O download de ' + (m.name || tag) + ' falhou.', { tipo: 'erro' });
			}
			if (st) _pullPrev[tag] = st;
		});
		var hwEl = storeEl.querySelector('#nous-store-hw');
		var list = storeEl.querySelector('#nous-store-list');
		var sim = !!(data.hardware && data.hardware.simulado);
		var qual = sim ? 'esta' : 'sua';
		if (hwEl) { hwEl.innerHTML = _hwLine(data.hardware); hwEl.classList.toggle('nous-store-simon', sim); }
		storeEl.querySelector('#nous-store-simbtn').innerHTML = sim ? '↩ Voltar para a minha máquina' : NousIcone('ajuste') + ' E se eu tivesse outra máquina?';
		if (!data.ollama_online) {
			list.innerHTML =
				'<div class="nous-store-empty">O motor de IA (Ollama) não está no ar.<br>' +
				'Abra o Nous pelo atalho da área de trabalho: ele inicia tudo sozinho.</div>';
			/* tenta de novo sozinho: o Ollama costuma subir alguns segundos depois */
			if (storeTimer) clearTimeout(storeTimer);
			storeTimer = setTimeout(storeRefresh, 3000);
			return;
		}
		var models = data.models || [];
		if (!models.length) {
			list.innerHTML = '<div class="nous-store-empty">Catálogo vazio.</div>';
			return;
		}
		var chips = storeEl.querySelector('#nous-store-chips');
		chips.innerHTML = FILTROS.map(function (f) {
			var n = models.filter(function (m) { return _passa(m, f[0]); }).length;
			if (f[0] && !n) return '';
			return '<button type="button" class="nous-store-chip' + (storeFilt === f[0] ? ' on' : '') + '" data-filt="' + f[0] + '"' +
				' aria-pressed="' + (storeFilt === f[0]) + '">' + f[1] + ' <small>' + n + '</small></button>';
		}).join('');
		var todos = models;
		models = models.filter(function (m) { return _passa(m, storeFilt); });
		list.innerHTML = '';
		var anyPulling = todos.some(function (m) { return m.pull && m.pull.status === 'baixando'; });
		if (!models.length) {
			list.innerHTML = '<div class="nous-store-empty">Nenhum modelo com esse filtro.<br>' +
				'<button class="nous-store-btn" type="button" data-filt-reset="1" style="margin-top:8px">Ver todos</button></div>';
		}
		/* downloads de fora do catalogo ("Outro modelo"), com o progresso */
		(data.outros || []).forEach(function (o) {
			var p = o.pull || {}, row;
			if (p.status === 'baixando') {
				anyPulling = true;
				var pc = Math.round((p.pct || 0) * 100);
				row = '<div class="nous-store-prog"><div class="nous-mon-track"><div class="nous-mon-fill" style="width:' + pc + '%"></div></div>' +
					'<span class="nous-store-ptxt">Baixando... ' + pc + '%' + (p.total_gb ? ' · ' + p.completed_gb + ' / ' + p.total_gb + ' GB' : '') + '</span>' +
					(p.nota ? '<span class="nous-store-ptxt nous-store-warn">' + _esc(p.nota) + '</span>' : '') + '</div>';
			} else if (p.status === 'erro') {
				row = '<span class="nous-store-err">' + _esc(p.error || 'O download falhou.') + '</span>';
			} else {
				row = '<span class="nous-store-size">pronto para usar: escolha no campo de mensagem</span>';
			}
			var c = document.createElement('div');
			c.className = 'nous-store-card';
			c.innerHTML = '<div class="nous-store-top"><span class="nous-store-name">' + _esc(o.tag) + '</span>' +
				(o.installed ? '<span class="nous-store-badge nous-b-inst">Instalado</span>' : '') + '</div>' +
				'<div class="nous-store-row">' + row + '</div>';
			list.appendChild(c);
		});
		models.forEach(function (m) {
			var card = document.createElement('div');
			card.className = 'nous-store-card' + (m.fit === 'recomendado' ? ' nous-rec' : '');
			var badges = '';
			if (m.installed) badges += '<span class="nous-store-badge nous-b-inst">Instalado</span>';
			else if (m.fit === 'recomendado') badges += '<span class="nous-store-badge nous-b-rec">Recomendado para ' + qual + ' máquina</span>';
			else if (m.fit === 'ok') badges += '<span class="nous-store-badge nous-b-ok">Roda ' + (sim ? 'nesta' : 'na sua') + ' máquina</span>';
			else badges += '<span class="nous-store-badge nous-b-heavy">Pesado para ' + qual + ' máquina</span>';
			if (m.vision) badges += '<span class="nous-store-badge nous-b-vis">Entende imagens</span>';
			var pull = m.pull;
			var rowHtml;
			if (pull && pull.status === 'baixando') {
				anyPulling = true;
				var pct = Math.round((pull.pct || 0) * 100);
				rowHtml =
					'<div class="nous-store-prog">' +
					'<div class="nous-mon-track"><div class="nous-mon-fill" style="width:' + pct + '%"></div></div>' +
					'<span class="nous-store-ptxt">Baixando... ' + pct + '%' +
					(pull.total_gb ? ' · ' + pull.completed_gb + ' / ' + pull.total_gb + ' GB' : '') +
					'</span>' + (pull.nota ? '<span class="nous-store-ptxt nous-store-warn">' + _esc(pull.nota) + '</span>' : '') + '</div>';
			} else if (pull && pull.status === 'erro') {
				rowHtml =
					'<span class="nous-store-err">' + _esc(pull.error || 'O download falhou.') + '</span>' +
					'<button class="nous-store-btn" type="button" data-pull="' + _esc(m.tag) + '">Tentar de novo</button>';
			} else if (m.installed) {
				rowHtml = '<span class="nous-store-size">~' + m.download_gb +
					' GB · pronto para usar: escolha no campo de mensagem</span>';
			} else if (sim) {
				/* simulacao: so' mostra; baixar e' para a maquina de verdade */
				rowHtml = '<span class="nous-store-size">~' + m.download_gb + ' GB de download' + CAT(m) + '</span>';
			} else {
				rowHtml = '<span class="nous-store-size">~' + m.download_gb + ' GB de download' + CAT(m) + '</span>' +
					'<button class="nous-store-btn" type="button" data-pull="' + _esc(m.tag) + '">Baixar</button>';
			}
			card.innerHTML =
				'<div class="nous-store-top"><span class="nous-store-name">' + _esc(m.name) + '</span>' +
				badges + '</div>' +
				'<div class="nous-store-desc">' + _esc(m.desc) + '</div>' +
				_speedTxt(m) + _memTxt(m, data.hardware) +
				'<div class="nous-store-row">' + rowHtml + '</div>';
			list.appendChild(card);
		});
		list.querySelectorAll('[data-pull]').forEach(function (b) {
			b.addEventListener('click', function () {
				var tag = b.getAttribute('data-pull'), m = todos.filter(function (x) { return x.tag === tag; })[0] || {};
				confirmarPesado(m.fit, m.name || tag).then(function (sim) {
					if (!sim) return;
					b.disabled = true;
					b.textContent = 'Iniciando...';
					startPull(tag);
				});
			});
		});
		if (storeTimer) clearTimeout(storeTimer);
		if (anyPulling) storeTimer = setTimeout(storeRefresh, 2000);
	}

	/* Resolve true se o download comecou (ou ja estava em andamento). */
	function startPull(tag) {
		if (!tag) return Promise.resolve(false);
		return fetch(MON_URL + '/pull', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ model: tag })
		})
			.then(function (r) { return r.json().catch(function () { return {}; }); })
			.then(function (d) { return !!(d.started || d.reason === 'em andamento'); })
			.catch(function () { return false; })
			.then(function (ok) { setTimeout(storeRefresh, 400); return ok; });
	}

	/* ====================== Painel de Voz local (v2.3) ======================
	 * Botao "Ativar voz em PT-BR" no card Recursos abre este painel.
	 * Se a voz ja esta instalada: mostra status e instrucao de uso.
	 * Se nao esta: botao "Ativar" dispara o download via /voice/install.
	 * ======================================================================= */
	var voiceEl = null, voiceJan = null, voiceOpen = false, voiceTimer = null;

	function buildVoice() {
		if (voiceEl && document.body && document.body.contains(voiceEl)) return;
		if (!document.body) return;
		voiceEl = document.createElement('div');
		voiceEl.id = 'nous-voice-ov';
		voiceEl.classList.add('nous-hidden');
		voiceEl.innerHTML =
			'<div id="nous-voice-box">' +
			'<div id="nous-voice-head"><span>' + NousIcone('mic') + ' Conversa por Voz</span>' +
			'<button id="nous-voice-close" type="button" aria-label="Fechar">&#x2715;</button></div>' +
			'<div id="nous-voice-body">' +
			'<div id="nous-voice-desc">Fale com o Nous e ouça a resposta em português. Sua voz não sai deste computador.<br><br>' +
			'Ativar baixa cerca de 90 MB, uma vez só. Na primeira conversa são mais 150 MB, para o Nous entender o que você fala. ' +
			'Depois disso funciona sem internet.</div>' +
			'<div id="nous-voice-status"></div>' +
			'<button id="nous-voice-btn" type="button">Ativar conversa por voz</button>' +
			'</div></div>';
		document.body.appendChild(voiceEl);
		voiceJan = window.NousUI.janela(voiceEl.firstChild, { titulo: 'Conversa por voz', esc: closeVoice });
		voiceEl.addEventListener('click', function (e) {
			if (e.target === voiceEl) closeVoice();
		});
		voiceEl.querySelector('#nous-voice-close').addEventListener('click', closeVoice);
		voiceEl.querySelector('#nous-voice-btn').addEventListener('click', doVoiceInstall);
	}

	function openVoice() {
		buildVoice();
		if (!voiceEl) return;
		voiceOpen = true;
		voiceEl.classList.remove('nous-hidden');
		voiceJan.abriu();
		voiceRefresh();
	}

	function closeVoice() {
		voiceOpen = false;
		if (voiceEl) { voiceEl.classList.add('nous-hidden'); voiceJan.fechou(); }
		if (voiceTimer) { clearTimeout(voiceTimer); voiceTimer = null; }
	}

	function voiceRefresh() {
		if (!voiceOpen || !voiceEl) return;
		fetch(MON_URL + '/voice/status', { cache: 'no-store' })
			.then(function (r) { return r.json(); })
			.then(renderVoice)
			.catch(function () {
				var st = voiceEl.querySelector('#nous-voice-status');
				if (st) st.textContent = 'O Nous não respondeu. Abra-o pelo atalho e tente de novo.';
			});
	}

	/* Rede de seguranca: o backend ja' manda mensagens amigaveis, mas se algum
	 * erro tecnico (stack trace do PowerShell, etc.) vazar, nunca o mostramos
	 * cru ao usuario — trocamos por uma frase generica e acionavel. */
	function _voiceFriendlyErr(msg) {
		var s = String(msg || '').trim();
		if (!s) return 'Não foi possível ativar a voz agora. Tente de novo.';
		var techy = /ParserError|CategoryInfo|FullyQualified|MissingEnd|Exception|at line|System\.|\+ ~|\.ps1:|Token|Unexpected/i;
		if (s.length > 160 || techy.test(s)) {
			return 'Não foi possível ativar a voz agora. Tente de novo; se persistir, reinicie o Nous.';
		}
		return s;
	}

	function renderVoice(data) {
		if (!voiceOpen || !voiceEl) return;
		var stEl  = voiceEl.querySelector('#nous-voice-status');
		var btn   = voiceEl.querySelector('#nous-voice-btn');
		var inst  = data.install || {};

		// Atualizar o botao do card Recursos
		var cardBtn = document.getElementById('nous-voice-open');

		if (data.ativo) {
			if (stEl) stEl.innerHTML =
				'<span style="color:var(--nd-ok);font-weight:600">✓ Voz ativada!</span><br><br>' +
				'<span style="opacity:.8">Recarregue a página e toque no ícone de <b>telefone</b> no chat para conversar por voz.</span>';
			if (btn) { btn.textContent = 'Voz já ativada'; btn.disabled = true; }
			if (cardBtn) { cardBtn.innerHTML = NousIcone('mic') + ' Voz ativada'; cardBtn.style.color = 'var(--nd-ok)'; }
			return;
		}

		if (cardBtn) { cardBtn.innerHTML = NousIcone('mic') + ' Ativar voz em PT-BR'; cardBtn.style.color = ''; }

		if (inst.status === 'instalando') {
			var pct = Math.round((inst.pct || 0) * 100);
			if (stEl) stEl.innerHTML =
				'<div class="nous-voice-prog">' +
				'<div class="nous-mon-track"><div class="nous-mon-fill" style="width:' + pct + '%"></div></div>' +
				'<span class="nous-voice-ptxt">' + _esc(inst.step || 'Baixando...') + ' ' + pct + '%</span></div>';
			if (btn) { btn.textContent = 'Instalando...'; btn.disabled = true; }
			voiceTimer = setTimeout(voiceRefresh, 1500);
		} else if (inst.status === 'erro') {
			if (stEl) stEl.innerHTML =
				'<span style="color:var(--nd-perigo)">' + _esc(_voiceFriendlyErr(inst.error)) + '</span>';
			if (btn) { btn.textContent = 'Tentar de novo'; btn.disabled = false; }
		} else {
			if (stEl) stEl.textContent = '';
			if (btn) { btn.textContent = 'Ativar conversa por voz'; btn.disabled = false; }
		}
	}

	function doVoiceInstall() {
		if (!voiceEl) return;
		var btn = voiceEl.querySelector('#nous-voice-btn');
		if (btn) { btn.disabled = true; btn.textContent = 'Iniciando...'; }
		fetch(MON_URL + '/voice/install', { method: 'POST' })
			.catch(function () {})
			.then(function () { setTimeout(voiceRefresh, 800); });
	}

	/* ========================== Painel Email ================================
	 * O painel (contas, caixa, rascunhos, newsletters, contatos) mora em
	 * branding/modules/email.js desde a v2.8; o botao do card Recursos o abre.
	 * ======================================================================= */
	function openEmail() {
		if (window.NousEmail) window.NousEmail.open();
	}

	/* ====================== Assistente de primeiro uso ======================
	 * Se o usuario esta logado e o Ollama nao tem NENHUM modelo de chat,
	 * mostra uma boas-vindas com o modelo recomendado e um botao unico.
	 * Some sozinho (para sempre) depois do primeiro download.
	 * ======================================================================= */
	var wizEl = null, wizShown = false, wizTimer = null, wizBg = false, wizPronto = false;

	function wizCheck() {
		if (wizShown || storeOpen || !onHome() || !document.body) return;
		try { if (sessionStorage.getItem('nous-wizard-skip') === '1') return; } catch (e) {}
		var token = '';
		try { token = localStorage.getItem('token') || ''; } catch (e) {}
		if (!token) return;
		fetch(MON_URL + '/installed', { cache: 'no-store' })
			.then(function (r) { return r.json(); })
			.then(function (data) {
				if (data.online && !(data.chat || []).length && !wizShown && !storeOpen) showWizard();
			})
			.catch(function () {});
	}

	function _wizSkip() {
		try { sessionStorage.setItem('nous-wizard-skip', '1'); } catch (e) {}
		var baixando = !!(wizEl && wizEl.querySelector('#nous-wiz-fill')) && !wizPronto;
		if (wizEl) wizEl.remove();
		wizEl = null;
		/* o download continua no monitor: segue de olho e avisa quando terminar */
		if (baixando) {
			wizBg = true;
			if (window.NousUI && window.NousUI.toast) window.NousUI.toast('O download continua. Avisamos quando terminar; para acompanhar, abra Modelos no painel Seu Nous.', { tipo: 'info', ms: 6500 });
		} else if (wizTimer) { clearTimeout(wizTimer); wizTimer = null; }
		var b = document.getElementById('nous-pp-aj'); if (b) b.focus();
	}

	function showWizard() {
		wizShown = true;
		fetch(MON_URL + '/catalog', { cache: 'no-store' })
			.then(function (r) { return r.json(); })
			.then(function (data) {
				var models = (data && data.models) || [];
				var rec = null, baixando = null;
				models.forEach(function (m) {
					if (!baixando && m.pull && m.pull.status === 'baixando') baixando = m;
					if (!rec && m.fit === 'recomendado' && !m.installed) rec = m;
				});
				/* a pagina recarregou no meio do download: volta direto para o progresso */
				if (baixando) rec = baixando;
				if (!rec) rec = models.length ? models[0] : null;
				if (rec) renderWizard(rec, !!baixando);
				else wizShown = false; /* loja offline: tenta de novo no proximo ciclo */
			})
			.catch(function () { wizShown = false; });
	}

	function renderWizard(rec, retomar) {
		injectStoreStyle();
		if (wizEl) wizEl.remove();
		wizPronto = false; wizBg = false;
		wizEl = document.createElement('div');
		wizEl.id = 'nous-wiz-ov';
		wizEl.setAttribute('style',
			'position:fixed;inset:0;z-index:10010;background:var(--nd-veu);' +
			'display:flex;align-items:center;justify-content:center;' +
			'font-family:var(--nous-letra);color:var(--nd-txt)');
		wizEl.innerHTML =
			'<div id="nous-wiz-box" role="dialog" aria-modal="true" aria-labelledby="nous-wiz-tit" style="width:520px;max-width:94vw;max-height:94vh;overflow:auto;' +
			'background:var(--nous-vidro-janela);-webkit-backdrop-filter:var(--nous-desfoque);backdrop-filter:var(--nous-desfoque);border:1px solid rgba(var(--nous-acc-rgb),.45);border-radius:18px;padding:26px 24px;' +
			'box-shadow:0 20px 60px var(--nd-sombra);text-align:center">' +
			'<img id="nous-wiz-logo" src="/static/favicon.png" alt="" style="display:block;margin:0 auto 10px;width:58px;height:58px">' +
			'<h2 id="nous-wiz-tit" style="margin:0 0 8px;font-size:19px;font-weight:700;color:var(--nd-texto-ouro);letter-spacing:-.01em">' +
			'Bem-vindo ao Nous</h2>' +
			'<div id="nous-wiz-texto" style="font-size:13.5px;opacity:.88;line-height:1.55;margin-bottom:16px">' +
			'O Nous é uma IA que mora no seu computador. Você conversa escrevendo, como num aplicativo de mensagens, ' +
			'e ela ajuda com textos, contas, planos e dúvidas. Nada do que você escreve sai daqui.<br><br>' +
			'Falta um passo: baixar o "cérebro" dela, que chamamos de <b style="color:var(--nd-texto-ouro)">modelo</b>. ' +
			'É grátis e leva alguns minutos, conforme a sua internet.</div>' +
			'<div class="nous-store-card nous-rec" style="text-align:left;margin-bottom:14px">' +
			'<div class="nous-store-top"><span class="nous-store-name">' + _esc(rec.name) + '</span>' +
			'<span class="nous-store-badge nous-b-rec">Recomendado para sua máquina</span>' +
			(rec.vision ? '<span class="nous-store-badge nous-b-vis">Entende imagens</span>' : '') +
			'</div>' +
			'<div class="nous-store-desc">' + _esc(rec.desc) + ' (~' + rec.download_gb + ' GB de download)</div>' +
			'<div id="nous-wiz-zone" class="nous-store-row" role="status" aria-live="polite"></div>' +
			'</div>' +
			'<div id="nous-wiz-lic" style="display:none;text-align:left;margin:0 0 14px;padding:14px 2px 0;border-top:1px solid rgba(var(--nous-acc-rgb),.25)"></div>' +
			'<div style="display:flex;gap:16px;justify-content:center;font-size:12.5px">' +
			'<a id="nous-wiz-more" href="javascript:void(0)" role="button" style="color:var(--nd-texto-ouro);text-decoration:none;padding:4px">ver outros modelos</a>' +
			'<a id="nous-wiz-skip" href="javascript:void(0)" role="button" style="color:var(--nd-mut);text-decoration:none;padding:4px">agora não</a>' +
			'</div></div>';
		document.body.appendChild(wizEl);
		wizEl.querySelector('#nous-wiz-more').addEventListener('click', function () {
			_wizSkip(); openStore();
		});
		wizEl.querySelector('#nous-wiz-skip').addEventListener('click', _wizSkip);
		/* teclado: os dois links respondem a Enter/Espaco e o Esc fecha, como "agora nao" */
		['#nous-wiz-more', '#nous-wiz-skip'].forEach(function (s) {
			wizEl.querySelector(s).addEventListener('keydown', function (e) {
				if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.target.click(); }
			});
		});
		wizEl.addEventListener('keydown', function (e) {
			if (e.key === 'Escape') { e.stopPropagation(); _wizSkip(); return; }
			if (e.key !== 'Tab') return;
			var fs = [].filter.call(wizEl.querySelectorAll('button:not(:disabled), a[role=button]'), function (b) { return b.offsetParent !== null; });
			if (!fs.length) return;
			var a = document.activeElement, p = fs[0], u = fs[fs.length - 1];
			if (e.shiftKey && (a === p || !wizEl.contains(a))) { u.focus(); e.preventDefault(); }
			else if (!e.shiftKey && (a === u || !wizEl.contains(a))) { p.focus(); e.preventDefault(); }
		});
		if (retomar) { _wizTextoBaixando(); _wizProgress(rec); _wizLicoes(); }
		else _wizIdle(rec);
		var b0 = wizEl.querySelector('#nous-wiz-zone button'); if (b0) b0.focus();
	}

	/* licoes curtas enquanto baixa (primeiros.js); quem ja' usava o Nous ou tocou em "Pular dicas" nao ve' */
	function _wizLicoes() {
		var host = wizEl && wizEl.querySelector('#nous-wiz-lic');
		if (!host || !window.NousPrimeiros || !window.NousPrimeiros.licoes || !window.NousPrimeiros.deveMostrarLicoes()) return;
		host.style.display = '';
		function fim(txt) {
			host.innerHTML = '<div style="font-size:12.5px;opacity:.8;text-align:center;line-height:1.5">' + txt +
				' As lições ficam no botão <b style="color:var(--nd-texto-ouro)">?</b> quando você quiser rever.</div>';
		}
		window.NousPrimeiros.licoes(host, { pular: true, aoFim: function () { fim('Lições concluídas.'); },
			aoPular: function () { fim('Tudo bem, sem lições.'); } });
	}
	function _wizTextoBaixando() {
		var t = wizEl && wizEl.querySelector('#nous-wiz-texto');
		if (!t) return;
		var tem = window.NousPrimeiros && window.NousPrimeiros.deveMostrarLicoes && window.NousPrimeiros.deveMostrarLicoes();
		var lg = wizEl.querySelector('#nous-wiz-logo');
		if (lg && tem) lg.style.display = 'none';   /* mais espaco para as licoes */
		t.innerHTML = tem ? 'Enquanto o modelo baixa, leia estas lições curtas, no seu ritmo. O download continua sozinho.'
			: 'O download continua sozinho. Pode deixar esta janela aberta: avisamos quando terminar.';
	}

	function _wizIdle(rec) {
		var zone = wizEl && wizEl.querySelector('#nous-wiz-zone');
		if (!zone) return;
		zone.innerHTML =
			'<button class="nous-store-btn" type="button" style="width:100%;padding:9px;font-size:13px">' +
			'Baixar e começar</button>';
		zone.querySelector('button').addEventListener('click', function () { _wizStart(rec); });
	}

	function _wizStart(rec) {
		_wizTextoBaixando();
		_wizProgress(rec);
		_wizLicoes();
		startPull(rec.tag).then(function (ok) {
			if (!ok) _wizError(rec, 'Não consegui iniciar o download. Confira a internet e tente de novo.');
		});
	}

	function _wizProgress(rec) {
		var zone = wizEl && wizEl.querySelector('#nous-wiz-zone');
		if (!zone) return;
		wizPronto = false;
		zone.innerHTML =
			'<div class="nous-store-prog">' +
			'<div class="nous-mon-track"><div class="nous-mon-fill" id="nous-wiz-fill" style="width:0%"></div></div>' +
			'<span class="nous-store-ptxt" id="nous-wiz-ptxt">Iniciando o download...</span></div>';
		var none = 0;
		if (wizTimer) { clearTimeout(wizTimer); wizTimer = null; }
		function poll() {
			if (!wizEl && !wizBg) return;
			fetch(MON_URL + '/pull/status?model=' + encodeURIComponent(rec.tag), { cache: 'no-store' })
				.then(function (r) { return r.json(); })
				.then(function (st) {
					if (!wizEl && !wizBg) return;
					if (st.status === 'pronto') { _wizDone(rec); return; }
					if (st.status === 'erro') { _wizError(rec, st.error); return; }
					/* "nenhum" = o monitor nao conhece este download (o pedido falhou
					   ou o monitor reiniciou). Antes: "Baixando... 0%" para sempre. */
					if (st.status === 'nenhum' && ++none >= 5) {
						_wizError(rec, 'O download parou. Tente de novo.');
						return;
					}
					var pct = Math.round((st.pct || 0) * 100);
					var fill = wizEl && wizEl.querySelector('#nous-wiz-fill');
					var txt = wizEl && wizEl.querySelector('#nous-wiz-ptxt');
					if (fill) fill.style.width = pct + '%';
					if (txt) txt.textContent = 'Baixando... ' + pct + '%' +
						(st.total_gb ? ' · ' + st.completed_gb + ' / ' + st.total_gb + ' GB' : '');
					wizTimer = setTimeout(poll, 2000);
				})
				.catch(function () { wizTimer = setTimeout(poll, 4000); });
		}
		poll();
	}

	function _wizError(rec, msg) {
		var zone = wizEl && wizEl.querySelector('#nous-wiz-zone');
		if (!zone) {
			if (wizBg && window.NousUI && window.NousUI.toast) window.NousUI.toast('O download falhou. Abra Modelos no painel Seu Nous para tentar de novo.', { tipo: 'erro', ms: 8000 });
			wizBg = false;
			return;
		}
		zone.innerHTML =
			'<span class="nous-store-err">' + _esc(msg || 'O download falhou.') + '</span>' +
			'<button class="nous-store-btn" type="button">Tentar de novo</button>';
		zone.querySelector('button').addEventListener('click', function () { _wizStart(rec); });
	}

	/* O download terminou, talvez no meio das licoes: so' o quadro do modelo muda; as licoes ficam onde estao. */
	function _wizDone(rec) {
		wizPronto = true;
		function ir() {
			/* Abre o chat JA com o modelo novo: com reload puro o Open WebUI podia
			   escolher o primeiro da lista - as vezes o de embeddings, que nao conversa. */
			location.href = '/?model=' + encodeURIComponent(rec.tag);
		}
		var zone = wizEl && wizEl.querySelector('#nous-wiz-zone');
		if (!zone) {   /* janela fechada: so' avisa */
			if (wizBg && window.NousUI && window.NousUI.toast) window.NousUI.toast((rec.name || 'O modelo') + ' está pronto.', { acao: ir, rotulo: 'Começar a conversar', ms: 12000 });
			wizBg = false;
			return;
		}
		var tem = wizEl.querySelector('#nous-wiz-lic').style.display !== 'none';
		zone.innerHTML =
			'<div style="flex:1;text-align:center">' +
			'<div style="color:var(--nd-ok);font-weight:600;font-size:13px;margin-bottom:8px">' +
			'Tudo pronto! Sua IA foi instalada.' + (tem ? ' Termine as lições no seu tempo e depois clique abaixo.' : '') + '</div>' +
			'<button class="nous-store-btn" type="button" style="width:100%;padding:9px;font-size:13px">' +
			'Começar a conversar</button></div>';
		zone.querySelector('button').addEventListener('click', ir);
	}

	/* ====================== Dica de cadastro na tela de login ====================== *
	 * O Open WebUI fecha o cadastro depois que a primeira conta (admin) e' criada, e  *
	 * novas contas nascem "pendentes". O antigo link "Criar conta" levava a          *
	 * /auth?mode=signup, parametro que o Open WebUI ignora: voltava ao login.        *
	 * Agora: so' na tela de LOGIN (sem campo de nome), explica o caminho real.       *
	 * ============================================================================== */
	function onAuth() {
		return location.pathname === '/auth';
	}

	function ensureSignupLink() {
		var old = document.getElementById('nous-signup-link');
		var form = onAuth() ? document.querySelector('form') : null;
		/* Cadastro aberto (1a conta = administrador) tem campo de nome: sem dica */
		var isLogin = form && !form.querySelector('input[autocomplete="name"]') &&
			form.querySelector('input[type="password"]');
		if (!isLogin) { if (old) old.remove(); return; }
		if (old) return;
		var hint = document.createElement('p');
		hint.id = 'nous-signup-link';
		hint.style.cssText =
			'text-align:center;margin-top:14px;font-size:13px;line-height:1.5;' +
			'font-family:var(--nous-letra);color:var(--nd-mut);';
		hint.innerHTML =
			'Novo por aqui? Peça a quem administra o Nous para criar sua conta em ' +
			'<b style="color:var(--nd-texto-ouro);font-weight:600">Painel Admin › Usuários</b>.';
		form.parentNode.insertBefore(hint, form.nextSibling);
	}

	/* ====================== Capability gate (badge VRAM nos modelos) ==================
	 * Mostra um badge colorido ao lado de cada modelo no dropdown do chat:
	 *   🟢 verde  — cabe confortavelmente na VRAM da placa (< 85%)
	 *   🟡 amarelo — cabe mas apertado (85-100% da VRAM)
	 *   🔴 vermelho — nao cabe (maior que a VRAM da placa)
	 *   ⚪ cinza   — sem informacao de tamanho
	 * Dados: /installed (tamanho) + /stats (VRAM total), ambos do monitor.
	 * ================================================================================= */
	var _capModels  = {};   /* { modelName: sizeBytes } */
	/* VRAM TOTAL da placa. Comparar com a livre deixava vermelho justamente o
	   modelo que ja estava carregado (ele mesmo ocupa a VRAM). -1 = sem dado. */
	var _capVramTotal = -1;
	var _capLastFetch = 0;

	function _capRefresh() {
		var now = Date.now();
		if (now - _capLastFetch < 10000) return; /* atualiza a cada 10s */
		_capLastFetch = now;
		fetch(MON_URL + '/stats', { cache: 'no-store' })
			.then(function(r) { return r.json(); })
			.then(function(s) {
				var g = s.gpu || {};
				if (g.ded_total) _capVramTotal = g.ded_total;
			}).catch(function() {});
		/* Tamanhos dos modelos via monitor (que consulta o Ollama) */
		fetch(MON_URL + '/installed', { cache: 'no-store' })
			.then(function(r) { return r.json(); })
			.then(function(data) {
				var models = data.models || [];
				models.forEach(function(m) {
					if (!m.name || !m.size) return;
					_capModels[m.name] = m.size;
					/* Ollama retorna nome com tag; normaliza sem tag para match parcial */
					var base = m.name.split(':')[0];
					if (base) _capModels[base] = m.size;
				});
			}).catch(function() {});
	}

	function _capBadge(modelName) {
		if (_capVramTotal < 0) return '';
		/* Tenta match exato, depois base (sem tag), depois prefixo */
		var sz = _capModels[modelName];
		if (!sz) {
			var base = (modelName || '').split(':')[0];
			sz = _capModels[base];
		}
		if (!sz) return '';
		var ratio = sz / (_capVramTotal || 1);
		var dot, tip;
		if (ratio <= 0.85)      { dot = 'var(--nd-ok)'; tip = 'Cabe bem na VRAM'; }
		else if (ratio <= 1.0)  { dot = '#f5a623'; tip = 'Cabe (VRAM apertada)'; }
		else                    { dot = '#e05252'; tip = 'Pode não caber na VRAM'; }
		return '<span title="' + tip + '" style="display:inline-block;width:8px;height:8px;' +
			'border-radius:50%;background:' + dot + ';margin-left:6px;flex-shrink:0;' +
			'vertical-align:middle;box-shadow:0 0 4px ' + dot + '55"></span>';
	}

	function _capApply() {
		/* Funciona para o dropdown de modelos do Open WebUI (lista de <button> com texto) */
		var items = document.querySelectorAll('[data-nous-cap]');
		items.forEach(function(el) { el.removeAttribute('data-nous-cap'); });

		/* O Open WebUI renderiza os modelos em botoes ou opcoes dentro de um dropdown */
		var candidates = document.querySelectorAll(
			'[role="option"][data-value], ' +      /* 0.12: linha do modelo no seletor */
			'[aria-label*="Model"], [aria-label*="model"], ' +
			'.model-item, [data-model-id], ' +
			'button[id*="model"], li[id*="model"]'
		);
		/* Fallback: qualquer elemento que tenha um atributo data-value ou similar */
		if (!candidates.length) return;

		candidates.forEach(function(el) {
			if (el.querySelector('.nous-cap-dot')) return; /* ja tem badge */
			if (el.id === 'model-selector-model-button') return; /* o botao do seletor, nao uma linha */
			var name = el.getAttribute('data-model-id') ||
				el.getAttribute('data-value') ||
				el.getAttribute('value') ||
				(el.textContent || '').trim().split('\n')[0].trim();
			if (!name) return;
			var badge = _capBadge(name);
			if (!badge) return;
			el.setAttribute('data-nous-cap', '1');
			/* Injeta badge como ultimo elemento inline */
			var span = document.createElement('span');
			span.className = 'nous-cap-dot';
			span.innerHTML = badge;
			el.appendChild(span);
		});
	}

	/* Inicia refresh de dados de capacidade periodicamente */
	function startCapGate() {
		_capRefresh();
		setInterval(_capRefresh, 10000);
		setInterval(_capApply, 1000);
	}

	/* ====================== "O que ha de novo" do Open WebUI ======================
	 * Logo apos criar a conta, o Open WebUI abria as notas de versao EM INGLES, com
	 * links do GitHub - a primeira coisa que o leigo via. O modal aparece quando a
	 * conta e' admin e settings.version != versao do servidor. Aqui: fechamos o
	 * modal (o fechar grava a versao) e desligamos showChangelog na conta, para
	 * nao voltar nem depois de um upgrade.
	 * =============================================================================== */
	var CHANGELOG_H3 = /^v\d+\.\d+\.\d+ - \d{4}-\d{2}-\d{2}$/;
	var _clPrefDone = false;

	function suppressChangelog() {
		/* 0.12: o modal "O que ha de novo" e' um dialogo com os links dos commits
		   do Open WebUI no GitHub; o primeiro botao (o X) fecha. Sem texto. */
		var dlgs = document.querySelectorAll('[role="dialog"]');
		for (var d = 0; d < dlgs.length; d++) {
			if (!dlgs[d].querySelector('a[href*="github.com/open-webui/open-webui/"]')) continue;
			var x = dlgs[d].querySelector('button');
			if (x) { x.click(); break; }
		}
		/* versoes ate a 0.9: o titulo da versao e' um h3 "vX.Y.Z - AAAA-MM-DD" */
		var hs = document.querySelectorAll('h3');
		for (var i = 0; i < hs.length; i++) {
			if (!CHANGELOG_H3.test((hs[i].textContent || '').trim())) continue;
			/* sobe ate o cartao do modal: o X e' o primeiro botao do cabecalho */
			var box = hs[i].parentElement;
			while (box && box !== document.body && !box.querySelector('h2 + button, h2 ~ button')) box = box.parentElement;
			var close = box && box !== document.body && box.querySelector('h2 ~ button');
			if (close) { close.click(); break; }
		}
		if (_clPrefDone) return;
		var token = '';
		try { token = localStorage.getItem('token') || ''; } catch (e) {}
		if (!token) return;
		_clPrefDone = true;
		var H = { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' };
		/* depois do fechar do modal salvar a versao, para nao disputar a escrita */
		setTimeout(function () {
			fetch('/api/v1/users/user/settings', { headers: H })
				.then(function (r) { return r.ok ? r.json() : null; })
				.then(function (cur) {
					var ui = (cur && cur.ui) || {};
					if (ui.showChangelog === false) return;
					ui.showChangelog = false;
					var body = cur || {};
					body.ui = ui;
					return fetch('/api/v1/users/user/settings/update',
						{ method: 'POST', headers: H, body: JSON.stringify(body) });
				})
				.catch(function () {});
		}, 3000);
	}

	/* ========================== Galeria de Imagens ========================== */

	/* Injeta item "Galeria" na sidebar lateral, entre /workspace e /notes */
	var _galNavInjected = false;
	function ensureGalleryNavItem() {
		if (_galNavInjected) return;
		/* âncora: o item "Notas" já renderizado pelo Svelte (id estável desde a
		   0.12; o href /notes vale nas versões antigas e em qualquer idioma) */
		var notesLink = document.getElementById('sidebar-notes-button') || document.querySelector('a[href="/notes"]');
		if (!notesLink) return;
		/* parentElement direto = o wrapper do item */
		var wrapper = notesLink.parentElement;
		if (!wrapper || !wrapper.parentElement) return;
		/* evita duplicar */
		if (wrapper.parentElement.querySelector('#nous-gal-nav')) return;
		_galNavInjected = true;

		var iconePath = 'M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z';
		if (notesLink.id !== 'sidebar-notes-button') {
			/* até a 0.9: markup próprio, no estilo do item "Notas" daquela versão */
			var antigo = document.createElement('div');
			antigo.id = 'nous-gal-nav';
			antigo.className = 'flex items-center w-full';
			antigo.innerHTML =
				'<a href="javascript:void(0)" id="nous-gal-nav-link" draggable="false" ' +
				'class="flex flex-1 rounded-xl py-1.5 px-3 hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer select-none">' +
				'<div class="self-center mr-3">' +
				'<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-5">' +
				'<path stroke-linecap="round" stroke-linejoin="round" d="' + iconePath + '"/>' +
				'</svg></div>' +
				'<div class="self-center truncate">Galeria</div>' +
				'</a>';
			wrapper.parentElement.insertBefore(antigo, wrapper);
			antigo.querySelector('#nous-gal-nav-link').addEventListener('click', openGallery);
			return;
		}

		/* 0.12: o item é uma CÓPIA do "Notas": herda o visual da versão; só
		   trocam o ícone, o rótulo e o destino */
		var item = wrapper.cloneNode(true);
		item.id = 'nous-gal-nav';
		item.removeAttribute('data-id');
		var link = item.querySelector('a') || item;
		link.id = 'nous-gal-nav-link';
		link.setAttribute('href', 'javascript:void(0)');
		link.setAttribute('aria-label', 'Galeria');
		var velho = item.querySelector('svg');
		if (velho) {
			var icone = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
			icone.setAttribute('viewBox', '0 0 24 24');
			icone.setAttribute('fill', 'none');
			icone.setAttribute('stroke', 'currentColor');
			icone.setAttribute('stroke-width', '1.5');
			icone.setAttribute('aria-hidden', 'true');
			icone.setAttribute('class', velho.getAttribute('class') || 'size-4');
			icone.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" d="' + iconePath + '"/>';
			velho.replaceWith(icone);
		}
		/* o rótulo é o último elemento sem filhos que tem texto */
		var folhas = [].filter.call(item.querySelectorAll('*'), function (e) { return !e.children.length && e.textContent.trim(); });
		if (folhas.length) folhas[folhas.length - 1].textContent = 'Galeria';
		else link.insertAdjacentText('beforeend', 'Galeria');

		/* insere ANTES do wrapper do /notes */
		wrapper.parentElement.insertBefore(item, wrapper);
		link.addEventListener('click', function (ev) { ev.preventDefault(); openGallery(ev); });
	}

	var galEl = null, galLbEl = null, galJan = null, galLbJan = null, galOpen = false;

	function buildGallery() {
		if (galEl && document.body && document.body.contains(galEl)) return;
		if (!document.body) return;
		galEl = document.createElement('div');
		galEl.id = 'nous-gal-ov';
		galEl.classList.add('nous-hidden');
		galEl.innerHTML =
			'<div id="nous-gal-box">' +
			'<div id="nous-gal-head">' +
			'<span>' + NousIcone('img') + ' Galeria de Imagens <small id="nous-gal-count"></small></span>' +
			'<button id="nous-gal-close" type="button" aria-label="Fechar">&#x2715;</button>' +
			'</div>' +
			'<div id="nous-gal-filter"></div>' +
			'<div id="nous-gal-grid"><div class="nous-gal-empty">Carregando...</div></div>' +
			'</div>';
		document.body.appendChild(galEl);
		galJan = window.NousUI.janela(galEl.firstChild, { titulo: 'Galeria de imagens', esc: closeGallery });
		galEl.addEventListener('click', function (e) { if (e.target === galEl) closeGallery(); });
		galEl.querySelector('#nous-gal-close').addEventListener('click', closeGallery);

		/* lightbox */
		galLbEl = document.createElement('div');
		galLbEl.id = 'nous-gal-lightbox';
		galLbEl.classList.add('nous-hidden');
		galLbEl.innerHTML =
			'<button id="nous-gal-lb-close" type="button" aria-label="Fechar">&#x2715;</button>' +
			'<img id="nous-gal-lb-img" src="" alt="Imagem ampliada">' +
			'<button id="nous-gal-lb-edit" type="button">' + NousIcone('lapis') + ' Editar esta imagem</button>' +
			'<div id="nous-gal-lb-hint">Clique ou gire a roda do mouse para ampliar · Esc para fechar</div>';
		document.body.appendChild(galLbEl);
		galLbJan = window.NousUI.janela(galLbEl, { titulo: 'Imagem ampliada', esc: closeLightbox, foco: '#nous-gal-lb-close' });
		galLbEl.addEventListener('click', function (e) { if (e.target === galLbEl) closeLightbox(); });
		galLbEl.querySelector('#nous-gal-lb-close').addEventListener('click', closeLightbox);
		galLbEl.querySelector('#nous-gal-lb-edit').addEventListener('click', function (e) {
			e.stopPropagation();
			editImage(galLbEl.dataset.id);
		});

		/* zoom com scroll */
		var lbImg = galLbEl.querySelector('#nous-gal-lb-img');
		var lbScale = 1, lbMinScale = 1, lbMaxScale = 4;
		function _lbApplyZoom(newScale) {
			lbScale = Math.min(lbMaxScale, Math.max(lbMinScale, newScale));
			lbImg.style.transform = lbScale > 1 ? 'scale(' + lbScale + ')' : '';
			lbImg.classList.toggle('zoomed', lbScale > 1);
		}
		galLbEl.addEventListener('wheel', function (e) {
			e.preventDefault();
			_lbApplyZoom(lbScale * (e.deltaY < 0 ? 1.15 : 0.87));
		}, { passive: false });
		/* clique na imagem: toggle zoom 1x / 2x */
		lbImg.addEventListener('click', function (e) {
			e.stopPropagation();
			_lbApplyZoom(lbScale > 1 ? lbMinScale : 2);
		});
		galLbEl._resetZoom = function () { lbScale = 1; lbImg.style.transform = ''; lbImg.classList.remove('zoomed'); };
	}

	function openGallery() {
		buildGallery();
		if (!galEl) return;
		galOpen = true;
		galEl.classList.remove('nous-hidden');
		galJan.abriu();
		loadGallery();
	}

	function closeGallery() {
		galOpen = false;
		closeLightbox();
		if (galEl) { galEl.classList.add('nous-hidden'); galJan.fechou(); }
	}

	function closeLightbox() {
		if (galLbEl) {
			galLbEl.classList.add('nous-hidden');
			if (galLbEl._resetZoom) galLbEl._resetZoom();
			galLbJan.fechou();
		}
	}

	function openLightbox(id) {
		buildGallery();
		if (!galLbEl) return;
		if (galLbEl._resetZoom) galLbEl._resetZoom();
		var img = galLbEl.querySelector('#nous-gal-lb-img');
		if (img) img.src = MON_URL + '/gallery/image/' + encodeURIComponent(id);
		galLbEl.dataset.id = id;
		galLbEl.classList.remove('nous-hidden');
		galLbJan.abriu();
	}

	function _galFmt(ts) {
		if (!ts) return '';
		try {
			var d = new Date(ts * 1000);
			return d.toLocaleDateString('pt-BR') + ' ' +
				d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
		} catch (e) { return ''; }
	}

	function _galSize(bytes) {
		if (!bytes) return '';
		if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + ' MB';
		return Math.round(bytes / 1024) + ' KB';
	}

	function loadGallery() {
		if (!galEl) return;
		var grid = galEl.querySelector('#nous-gal-grid');
		if (grid) grid.innerHTML = '<div class="nous-gal-empty">Carregando...</div>';
		fetch(MON_URL + '/gallery', { cache: 'no-store' })
			.then(function (r) { return r.json(); })
			.then(renderGallery)
			.catch(function () {
				if (grid) grid.innerHTML =
					'<div class="nous-gal-empty">A galeria não respondeu.<br>Abra o Nous pelo atalho e tente de novo.</div>';
			});
	}

	/* Abre a imagem no Editor de fotos (branding/modules/editor.js). */
	function editImage(id) {
		if (!window.NousEditor || !id) return;
		closeGallery();
		window.NousEditor.openUrl(MON_URL + '/gallery/image/' + encodeURIComponent(id), 'imagem');
	}

	function galMeta(id, patch) {
		return fetch(MON_URL + '/gallery/meta', {
			method: 'POST', headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(Object.assign({ id: id }, patch))
		}).then(loadGallery, loadGallery);
	}

	var galFilter = '';  /* '' = todas, '*' = favoritas, outro = nome do album */

	/* vazia por causa do filtro nao e' o mesmo que nao ter imagem nenhuma */
	function galVazia() {
		return '<div class="nous-gal-empty">' + (galFilter === '*' ? 'Nenhuma favorita ainda.<br>Passe o mouse numa imagem e clique na estrela.'
			: galFilter ? 'Nenhuma imagem neste álbum.'
			: 'Nenhuma imagem gerada ainda.<br>Diga ao Nous: <em>"crie uma imagem de..."</em>') + '</div>';
	}

	function renderFilter(data) {
		var bar = galEl.querySelector('#nous-gal-filter');
		if (!bar) return;
		var opts = [['', 'Todas'], ['*', '★ Favoritas']].concat(((data && data.albums) || []).map(function (a) { return [a, a, 1]; }));
		bar.innerHTML = opts.map(function (o) {
			return '<button type="button" class="nous-gal-chip' + (o[0] === galFilter ? ' on' : '') + '" data-f="' + _esc(o[0]) + '">' + (o[2] ? NousIcone('pasta') + ' ' : '') + _esc(o[1]) + '</button>';
		}).join('');
		bar.querySelectorAll('[data-f]').forEach(function (b) {
			b.addEventListener('click', function () { galFilter = b.getAttribute('data-f'); renderGallery(data); });
		});
	}

	function renderGallery(data) {
		if (!galEl) return;
		var grid = galEl.querySelector('#nous-gal-grid');
		var count = galEl.querySelector('#nous-gal-count');
		renderFilter(data);
		var images = ((data && data.images) || []).filter(function (img) {
			return !galFilter || (galFilter === '*' ? img.fav : img.album === galFilter);
		});
		if (count) count.textContent = images.length ? '(' + images.length + ')' : '';
		if (!images.length) {
			grid.innerHTML = galVazia();
			return;
		}
		grid.innerHTML = '';
		images.forEach(function (img) {
			var card = document.createElement('div');
			card.className = 'nous-gal-card';
			card.dataset.id = img.id;
			var thumbSrc = img.exists
				? MON_URL + '/gallery/image/' + encodeURIComponent(img.id)
				: '';
			var thumbHtml = thumbSrc
				? '<img src="' + thumbSrc + '" alt="" loading="lazy" onerror="this.parentElement.style.background=\'rgba(var(--nd-tom),.08)\'">'
				: '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;opacity:.3;font-size:28px">' + NousIcone('img') + '</div>';
			card.innerHTML =
				thumbHtml +
				'<div class="nous-gal-overlay">' +
				'<div class="nous-gal-actions">' +
				'<button class="nous-gal-btn nous-gal-btn-fav" type="button" title="' + (img.fav ? 'Tirar das favoritas' : 'Marcar como favorita') + '" aria-pressed="' + !!img.fav + '">' + (img.fav ? '★' : '☆') + '</button>' +
				'<button class="nous-gal-btn nous-gal-btn-alb" type="button" title="Pôr num álbum">' + NousIcone('pasta') + '</button>' +
				'<button class="nous-gal-btn nous-gal-btn-edit" type="button" title="Editar">' + NousIcone('lapis') + '</button>' +
				'<button class="nous-gal-btn nous-gal-btn-trash" type="button" title="Mover para a lixeira">' + NousIcone('lixo') + ' Lixeira</button>' +
				'<button class="nous-gal-btn nous-gal-btn-del" type="button" title="Apagar definitivamente">✕ Apagar</button>' +
				'</div>' +
				'<div class="nous-gal-date">' + _galFmt(img.created_at) +
				(img.size ? ' · ' + _galSize(img.size) : '') + '</div>' +
				'</div>';

			/* clique no card (exceto botões) abre lightbox */
			if (img.exists) {
				card.tabIndex = 0;
				card.setAttribute('role', 'group');
				card.setAttribute('aria-label', 'Imagem de ' + _galFmt(img.created_at) + '. Enter amplia');
				card.addEventListener('click', function (e) {
					if (e.target.closest('.nous-gal-btn')) return;
					openLightbox(img.id);
				});
				card.addEventListener('keydown', function (e) {
					if (e.key === 'Enter' && e.target === card) { e.preventDefault(); openLightbox(img.id); }
				});
			}

			card.querySelector('.nous-gal-btn-fav').addEventListener('click', function (e) {
				e.stopPropagation();
				galMeta(img.id, { fav: !img.fav });
			});
			card.querySelector('.nous-gal-btn-alb').addEventListener('click', function (e) {
				e.stopPropagation();
				window.NousUI.pergunta('Pôr num álbum', { valor: img.album, sugestoes: (data && data.albums) || [],
					dica: 'Escreva o nome de um álbum novo ou de um que já existe. Vazio tira a imagem do álbum.' })
					.then(function (nome) { if (nome !== null) galMeta(img.id, { album: nome }); });
			});
			card.querySelector('.nous-gal-btn-edit').addEventListener('click', function (e) {
				e.stopPropagation();
				editImage(img.id);
			});
			card.querySelector('.nous-gal-btn-trash').addEventListener('click', function (e) {
				e.stopPropagation();
				deleteImage(img.id, false, card);
			});
			card.querySelector('.nous-gal-btn-del').addEventListener('click', function (e) {
				e.stopPropagation();
				window.NousUI.pede('Apagar permanentemente esta imagem?\nEsta ação não pode ser desfeita.').then(function (sim) {
					if (!sim) return;
					deleteImage(img.id, true, card);
				});
			});
			grid.appendChild(card);
		});
	}

	function deleteImage(id, permanent, card) {
		/* feedback imediato: esmaece o card */
		if (card) { card.style.opacity = '0.35'; card.style.pointerEvents = 'none'; }
		fetch(MON_URL + '/gallery/delete', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ id: id, permanent: permanent })
		})
		.then(function (r) { return r.json(); })
		.then(function (res) {
			if (res.ok) {
				if (card) card.remove();
				/* atualiza contador */
				var grid = galEl && galEl.querySelector('#nous-gal-grid');
				var count = galEl && galEl.querySelector('#nous-gal-count');
				if (grid && count) {
					var remaining = grid.querySelectorAll('.nous-gal-card').length;
					count.textContent = remaining ? '(' + remaining + ')' : '';
					if (!remaining) {
						grid.innerHTML = galVazia();
					}
				}
			} else {
				if (card) { card.style.opacity = '1'; card.style.pointerEvents = ''; }
				window.NousUI.aviso('Não foi possível apagar a imagem: ' + (res.error || 'erro desconhecido'));
			}
		})
		.catch(function () {
			if (card) { card.style.opacity = '1'; card.style.pointerEvents = ''; }
			window.NousUI.aviso('Erro de comunicação com o monitor. Tente de novo.');
		});
	}

	/* ======================================================================== */

	function tick() {
		buildMonitor();
		ensureMemBtn();
		ensureSignupLink();
		suppressChangelog();
		/* Tela de login/cadastro: nada de VRAM, modelos ou memoria antes de entrar */
		var auth = onAuth();
		if (monEl) monEl.style.display = auth ? 'none' : '';
		if (memBtnEl) memBtnEl.style.display = auth ? 'none' : '';
		/* re-injeta se o Svelte re-renderizou a sidebar (troca de rota) */
		if (!document.getElementById('nous-gal-nav')) _galNavInjected = false;
		ensureGalleryNavItem();
	}

	function start() {
		injectMonitorStyle();
		injectMemStyle();
		tick();
		setInterval(tick, 500);
		refreshMonitor();
		setInterval(refreshMonitor, 3000);
		startCapGate();
		/* primeiro uso: oferece o download do modelo se nao ha nenhum */
		setTimeout(wizCheck, 3000);
		setInterval(wizCheck, 12000);
	}

	/* Utilitarios para os modulos em branding/modules/*.js (agenda, skills...),
	 * que o apply_branding.py concatena depois deste arquivo no loader.js. */
	window.NousUI = { loadUserId: loadUserId, esc: _esc, onAuth: onAuth, openStore: openStore,
		openMemory: function () { if (!memOpen) toggleMemPanel(); }, setTheme: setTheme, openGallery: openGallery };

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', start);
	} else {
		start();
	}
})();
