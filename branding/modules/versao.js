/* =====================================================================
   Nous - Tela em dia. O Nous atualiza por tras (instalador, "Atualizar"), mas a
   janela pode ficar aberta por dias: ela seguia com a tela velha ate' alguem
   recarregar. Aqui ela compara a versao em que nasceu (NOUS_VERSAO, no comeco do
   loader.js) com a que o Nous serve agora (/static/nous/versao.json), quando a
   pessoa volta para a janela e de 5 em 5 minutos:
     tela inicial parada, sem nada escrito -> recarrega sozinha
     qualquer outra coisa em andamento      -> avisa, e a pessoa escolhe a hora
   As duas coisas sao gravadas juntas pelo apply_branding.py.
   ===================================================================== */
(function () {
	'use strict';

	var MINHA = window.NOUS_VERSAO || '';
	var ARQUIVOS = ['/static/loader.js', '/static/custom.css'];
	var TENTEI = 'nous-versao-tentei';
	var DE_NOVO = 30 * 60 * 1000;   /* quem dispensou o aviso so' o ve' outra vez meia hora depois */
	var avisei = 0, recarregando = false;

	function guardado(v) {
		try { if (v === undefined) return sessionStorage.getItem(TENTEI); sessionStorage.setItem(TENTEI, v); } catch (e) {}
		return null;
	}

	/* nada a perder: tela inicial, campo vazio, sem anexo e sem janela aberta */
	function parada() {
		var campo = document.getElementById('chat-input'), caixa = document.getElementById('message-input-container');
		return !!document.getElementById('nous-ini') && !!campo && !campo.textContent.trim() && !(campo.value || '').trim() &&
			!(caixa && caixa.querySelector('img, [aria-label="Remove File"], [aria-label="Remover arquivo"]')) &&
			!window.NousUI.janelaAberta() &&
			!document.querySelector('[role="dialog"]:not([id^="nous-"]), #nous-mem-panel:not(.nous-hidden), #nous-tour-card, #nous-wiz-box, #nous-pp-ov');
	}

	function recarregar(versao) {
		if (recarregando) return;
		recarregando = true;
		guardado(versao);
		/* recarregar a pagina reaproveita os arquivos guardados; assim eles vem novos */
		Promise.all(ARQUIVOS.map(function (u) { return fetch(u, { cache: 'reload' }).catch(function () {}); }))
			.then(function () { location.reload(); });
	}

	function conferir() {
		if (!MINHA || recarregando) return Promise.resolve();
		return fetch('/static/nous/versao.json', { cache: 'no-store' })
			.then(function (r) { return r.ok ? r.json() : null; })
			.then(function (j) {
				if (!j || !j.versao || j.versao === MINHA || recarregando) return;
				/* ja' recarregou por esta versao e nao adiantou: nao fica em laco */
				if (parada() && guardado() !== j.versao) { recarregar(j.versao); return; }
				if (avisei && Date.now() - avisei < DE_NOVO) return;
				avisei = Date.now();
				window.NousUI.toast('O Nous foi atualizado. Recarregue a tela quando terminar o que está fazendo.',
					{ tipo: 'info', ms: 60000, rotulo: 'Recarregar', acao: function () { recarregar(j.versao); } });
			})
			.catch(function () { /* Nous desligado ou reiniciando */ });
	}

	window.NousVersao = { conferir: conferir };
	window.addEventListener('focus', conferir);
	document.addEventListener('visibilitychange', function () { if (!document.hidden) conferir(); });
	setInterval(function () { if (!document.hidden) conferir(); }, 5 * 60 * 1000);
})();
