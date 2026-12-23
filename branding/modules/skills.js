/* =====================================================================
   Nous - Habilidades (v2.7). Botao "Habilidades" no card Recursos -> lista
   o que o Nous aprendeu (NousData/skills), com editar, apagar, criar e
   importar de um link do GitHub (SKILL.md), sempre revisando antes de salvar.
   Fala com o servico local 127.0.0.1:8997. Usa window.NousUI.
   ===================================================================== */
(function () {
	'use strict';

	var SK_URL = window.NousUrl(8997);
	var UI = window.NousUI || {};
	var esc = UI.esc || function (s) { return String(s || ''); };
	var uid = null, ov = null;
	var dlg = UI.dialogo({ id: 'nous-sk', titulo: 'Habilidades' });
	var ORIGEM = { conversa: 'aprendida no chat', manual: 'criada por você', importada: 'importada',
		estilo: 'seu jeito de escrever' };

	function api(method, path, body) {
		var opt = { method: method, headers: {} };
		if (body) {
			body.user_id = uid;
			opt.headers['Content-Type'] = 'application/json';
			opt.body = JSON.stringify(body);
		}
		return fetch(SK_URL + path, opt).then(function (r) {
			return r.json().then(function (d) {
				if (!r.ok) throw new Error(d.error || 'erro');
				return d;
			});
		});
	}

	function injectStyle() {
		if (document.getElementById('nous-sk-style')) return;
		var g = 'rgba(var(--nous-acc-rgb),';
		var css =
			'#nous-skills-open{width:100%;margin-top:5px;padding:6px;border:1px solid ' + g + '.25);' +
			'border-radius:8px;cursor:pointer;background:transparent;color:var(--nd-texto-ouro);font-weight:600;font-size:12px}' +
			'#nous-skills-open:hover{background:' + g + '.12)}' +
			'#nous-sk{width:540px;max-width:95vw;max-height:84vh;display:flex;flex-direction:column;' +
			'font-family:var(--nous-letra);font-size:13px;color:var(--nd-txt);background:var(--nous-vidro-janela);-webkit-backdrop-filter:var(--nous-desfoque);backdrop-filter:var(--nous-desfoque);' +
			'border:1px solid ' + g + '.4);border-radius:16px;box-shadow:0 16px 48px var(--nd-sombra);overflow:hidden}' +
			'#nous-sk-head{display:flex;align-items:center;gap:8px;padding:14px 16px 10px;border-bottom:1px solid ' + g + '.15)}' +
			'#nous-sk-head span{flex:1;font-weight:700;font-size:15px;color:var(--nd-texto-ouro)}' +
			'#nous-sk-body{flex:1;overflow-y:auto;padding:12px 16px 16px}' +
			'.nous-sk-hint{font-size:12px;color:var(--nd-mut);line-height:1.55;margin-bottom:10px}' +
			'.nous-sk-item{padding:9px 10px;border-radius:10px;background:rgba(var(--nd-tom),.04);margin-bottom:6px;' +
			'display:flex;gap:8px;align-items:flex-start}' +
			'.nous-sk-main{flex:1;min-width:0;cursor:pointer}' +
			'.nous-sk-name{font-weight:700}' +
			'.nous-sk-sub{font-size:12px;color:var(--nd-mut);margin-top:2px}' +
			'.nous-sk-act{min-width:28px;min-height:28px;padding:0;background:none;border:none;border-radius:7px;color:var(--nd-mut);cursor:pointer;font-size:14px}' +
			'.nous-sk-act:hover{color:var(--nd-texto-ouro);background:rgba(var(--nd-tom),.08)}' +
			'.nous-sk-form input,.nous-sk-form textarea{box-sizing:border-box;width:100%;padding:7px 9px;margin:3px 0 9px;' +
			'background:rgba(var(--nd-tom),.07);border:1px solid ' + g + '.28);border-radius:8px;color:var(--nd-txt);' +
			'font-size:12px;outline:none;font-family:inherit}' +
			'.nous-sk-form textarea{min-height:220px;resize:vertical;font-family:ui-monospace,Consolas,monospace;line-height:1.5}' +
			'.nous-sk-lbl{font-size:12px;color:var(--nd-mut)}' +
			'.nous-sk-btn{padding:6px 12px;border:1px solid ' + g + '.45);border-radius:8px;cursor:pointer;' +
			'background:' + g + '.18);color:var(--nd-texto-ouro);font-weight:600;font-size:12px;margin-right:6px}' +
			'.nous-sk-btn:hover{background:' + g + '.32)}.nous-sk-btn.ghost{background:transparent}' +
			'.nous-sk-row{display:flex;gap:8px;margin-bottom:10px}.nous-sk-row input{flex:1;margin:0}' +
			'.nous-sk-msg{font-size:12px;margin-left:4px}.nous-sk-bad{color:var(--nd-perigo)}' +
			'.nous-sk-warn{font-size:12px;line-height:1.5;padding:7px 9px;border-radius:8px;margin-bottom:9px;' +
			'background:rgba(220,160,60,.1);border:1px solid rgba(220,160,60,.3)}' +
			'.nous-sk-empty{color:var(--nd-mut);text-align:center;padding:16px 8px;font-size:12px;line-height:1.6}';
		var st = document.createElement('style');
		st.id = 'nous-sk-style';
		st.textContent = css;
		document.head.appendChild(st);
	}

	function ensureButton() {
		var body = document.getElementById('nous-mon-body');
		if (!body || document.getElementById('nous-skills-open')) return;
		var b = document.createElement('button');
		b.id = 'nous-skills-open';
		b.type = 'button';
		b.innerHTML = NousIcone('spark') + ' Habilidades';
		b.addEventListener('click', open);
		body.appendChild(b);
	}

	function open() {
		(UI.loadUserId || function (cb) { cb(null); })(function (id) {
			uid = id;
			ov = dlg.abrir();
			renderList();
		});
	}
	function close() { dlg.fechar(); }
	function box() { return ov.querySelector('#nous-sk-body'); }

	function renderList() {
		var b = box();
		if (!uid) { b.innerHTML = '<div class="nous-sk-empty">Entre no Nous para ver as habilidades.</div>'; return; }
		b.innerHTML = '<div class="nous-sk-empty">Carregando...</div>';
		api('GET', '/skills?user_id=' + encodeURIComponent(uid)).then(function (d) {
			var html = '<div class="nous-sk-hint">Habilidades são o <b>jeito</b> que você gosta que as coisas sejam feitas. ' +
				'Depois de acertar algo numa conversa, diga <b>"aprenda isso"</b>: o Nous guarda o passo a passo e usa ' +
				'sozinho quando um pedido parecido aparecer.</div>' +
				'<div style="margin-bottom:10px"><button class="nous-sk-btn" id="nous-sk-new" type="button">+ Nova habilidade</button>' +
				'<button class="nous-sk-btn ghost" id="nous-sk-imp" type="button">Importar do GitHub</button>' +
				'<button class="nous-sk-btn ghost" id="nous-sk-sty" type="button">' + NousIcone('lapis') + ' Ensinar meu jeito de escrever</button></div>';
			if (!d.skills.length) html += '<div class="nous-sk-empty">O Nous ainda não aprendeu nenhuma habilidade.</div>';
			d.skills.forEach(function (s) {
				html += '<div class="nous-sk-item"><div class="nous-sk-main" data-open="' + esc(s.id) + '">' +
					'<div class="nous-sk-name">' + esc(s.nome) + '</div>' +
					'<div class="nous-sk-sub">Usar ' + esc(s.quando_usar) + '</div>' +
					'<div class="nous-sk-sub">' + (ORIGEM[s.origem] || esc(s.origem)) + (s.criado ? ' · ' + esc(String(s.criado).replace(/^(\d{4})-(\d\d)-(\d\d).*/, '$3/$2/$1')) : '') + '</div></div>' +
					'<button class="nous-sk-act" title="Editar" data-open="' + esc(s.id) + '">' + NousIcone('lapis') + '</button>' +
					'<button class="nous-sk-act" title="Apagar" data-del="' + esc(s.id) + '">' + NousIcone('lixo') + '</button></div>';
			});
			b.innerHTML = html;
			b.querySelector('#nous-sk-new').addEventListener('click', function () { renderEdit({ origem: 'manual' }); });
			b.querySelector('#nous-sk-imp').addEventListener('click', renderImport);
			b.querySelector('#nous-sk-sty').addEventListener('click', renderStyle);
			b.querySelectorAll('[data-open]').forEach(function (el) {
				el.addEventListener('click', function () {
					api('GET', '/skills/get?user_id=' + encodeURIComponent(uid) + '&id=' + encodeURIComponent(el.getAttribute('data-open')))
						.then(function (r) { renderEdit(r.skill); });
				});
			});
			b.querySelectorAll('[data-del]').forEach(function (el) {
				el.addEventListener('click', function () {
					window.NousUI.pede('Apagar esta habilidade? O Nous deixa de usá-la.').then(function (sim) {
						if (!sim) return;
						api('POST', '/skills/delete', { id: el.getAttribute('data-del') }).then(renderList);
					});
				});
			});
		}).catch(function () {
			b.innerHTML = '<div class="nous-sk-empty">O serviço de habilidades não está no ar.<br>' +
				'Abra o Nous pelo atalho da área de trabalho e tente de novo.</div>';
		});
	}

	function renderEdit(s) {
		var b = box();
		b.innerHTML = '<div class="nous-sk-form">' +
			(s.origem === 'importada' ? '<div class="nous-sk-warn">Habilidade de fora: leia os passos antes de salvar. ' +
				'Ela vai entrar no contexto do modelo sempre que combinar com um pedido seu.</div>' : '') +
			'<span class="nous-sk-lbl">Nome</span><input id="nous-sk-n" value="' + esc(s.nome || '') + '" placeholder="Ex.: Relatório semanal de vendas">' +
			'<span class="nous-sk-lbl">Quando usar</span><input id="nous-sk-q" value="' + esc(s.quando_usar || '') +
			'" placeholder="Ex.: quando eu pedir o relatório semanal de vendas">' +
			'<span class="nous-sk-lbl">Passo a passo (Markdown)</span><textarea id="nous-sk-c" placeholder="1. ...&#10;2. ...">' +
			esc(s.corpo || '') + '</textarea>' +
			'<button class="nous-sk-btn" id="nous-sk-save" type="button">Salvar</button>' +
			'<button class="nous-sk-btn ghost" id="nous-sk-back" type="button">Voltar</button>' +
			'<span class="nous-sk-msg" id="nous-sk-m"></span></div>';
		b.querySelector('#nous-sk-back').addEventListener('click', renderList);
		b.querySelector('#nous-sk-save').addEventListener('click', function () {
			api('POST', '/skills', {
				id: s.id || null, nome: b.querySelector('#nous-sk-n').value, quando_usar: b.querySelector('#nous-sk-q').value,
				corpo: b.querySelector('#nous-sk-c').value, origem: s.origem, fonte: s.fonte, criado: s.criado
			}).then(renderList).catch(function (e) {
				var m = b.querySelector('#nous-sk-m');
				m.textContent = e.message;
				m.className = 'nous-sk-msg nous-sk-bad';
			});
		});
	}

	/* "Escreva como eu": textos do usuario viram a habilidade "Meu jeito de escrever". */
	function renderStyle() {
		var b = box();
		b.innerHTML = '<div class="nous-sk-hint">Cole dois ou três textos que <b>você</b> escreveu (e-mails, mensagens, posts). ' +
			'O Nous descreve o seu jeito de escrever e passa a usar esse estilo quando você pedir para ele escrever algo por você. ' +
			'Só o estilo e guardado, não o conteúdo.</div><div class="nous-sk-form">' +
			'<textarea id="nous-sk-t1" placeholder="Texto 1" style="min-height:110px"></textarea>' +
			'<textarea id="nous-sk-t2" placeholder="Texto 2 (opcional)" style="min-height:90px"></textarea>' +
			'<textarea id="nous-sk-t3" placeholder="Texto 3 (opcional)" style="min-height:90px"></textarea>' +
			'<button class="nous-sk-btn" id="nous-sk-go" type="button">Aprender meu estilo</button>' +
			'<button class="nous-sk-btn ghost" id="nous-sk-back" type="button">Voltar</button>' +
			'<span class="nous-sk-msg" id="nous-sk-m"></span></div>';
		b.querySelector('#nous-sk-back').addEventListener('click', renderList);
		b.querySelector('#nous-sk-go').addEventListener('click', function () {
			var m = b.querySelector('#nous-sk-m'), btn = this;
			btn.disabled = true; m.className = 'nous-sk-msg'; m.textContent = 'Lendo seus textos... (pode levar um minuto)';
			api('POST', '/skills/style', { textos: ['#nous-sk-t1', '#nous-sk-t2', '#nous-sk-t3'].map(function (s) { return b.querySelector(s).value; }) })
				.then(function (r) { renderEdit(r.skill); })
				.catch(function (e) { btn.disabled = false; m.textContent = e.message; m.className = 'nous-sk-msg nous-sk-bad'; });
		});
	}

	function renderImport() {
		var b = box();
		b.innerHTML = '<div class="nous-sk-hint">Cole o link de um <b>SKILL.md</b> no GitHub (arquivo ou pasta). ' +
			'O Nous baixa e mostra o conteúdo para você revisar antes de salvar.</div>' +
			'<div class="nous-sk-row"><input id="nous-sk-u" placeholder="https://github.com/.../SKILL.md" ' +
			'style="box-sizing:border-box;padding:7px 9px;background:rgba(var(--nd-tom),.07);border:1px solid rgba(var(--nous-acc-rgb),.28);' +
			'border-radius:8px;color:var(--nd-txt);font-size:12px;outline:none">' +
			'<button class="nous-sk-btn" id="nous-sk-get" type="button">Baixar</button></div>' +
			'<button class="nous-sk-btn ghost" id="nous-sk-back" type="button">Voltar</button>' +
			'<span class="nous-sk-msg" id="nous-sk-m"></span>';
		b.querySelector('#nous-sk-back').addEventListener('click', renderList);
		b.querySelector('#nous-sk-get').addEventListener('click', function () {
			var m = b.querySelector('#nous-sk-m');
			m.textContent = 'Baixando...';
			m.className = 'nous-sk-msg';
			api('POST', '/skills/fetch', { url: b.querySelector('#nous-sk-u').value })
				.then(function (r) { renderEdit(r.skill); })
				.catch(function (e) { m.textContent = e.message; m.className = 'nous-sk-msg nous-sk-bad'; });
		});
	}

	function start() {
		injectStyle();
		window.NousSkills = { open: open };
		setInterval(ensureButton, 1000);
	}

	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
	else start();
})();
