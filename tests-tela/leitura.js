/* Leitura medida nos pixels de verdade. O texto agora fica em cima de vidro e paisagem, e
 * a conta de cores do CSS (medirContraste, em ajuda.js) nao enxerga foto nem desfoque.
 * Aqui: guarda a cor e o lugar de cada texto visivel, tira uma foto da tela com as letras
 * transparentes e compara cada texto com o que ha' atras dele. Vale o pior trecho: 5% dos
 * pixels podem ser piores que a nota (uma folha ou um galho fino atras de uma letra). */

async function medirLeitura(page, raiz = 'body') {
	/* o passeio de primeiro uso escurece a tela inteira enquanto esta' aberto: fora da conta
	 * (transparente e nao display:none, que tiraria o foco de dentro dela) */
	const semPasseio = raiz === '#nous-tour-card' ? null
		: await page.addStyleTag({ content: '#nous-tour-halo,#nous-tour-card{opacity:0!important;pointer-events:none!important;transition:none!important}' });
	const textos = await page.evaluate((raiz) => {
		const saida = [];
		const alcance = document.querySelector(raiz);
		const anda = document.createTreeWalker(alcance, NodeFilter.SHOW_TEXT);
		const tela = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
		const rgba = (cor) => {
			tela.clearRect(0, 0, 1, 1); tela.fillStyle = '#000'; tela.fillStyle = cor; tela.fillRect(0, 0, 1, 1);
			const d = tela.getImageData(0, 0, 1, 1).data;
			return [d[0], d[1], d[2], d[3] / 255];
		};
		const junta = (el, r, cor, texto) => {
			const c = getComputedStyle(el);
			let opaco = 1;
			for (let p = el; p; p = p.parentElement) opaco *= +getComputedStyle(p).opacity;
			if (opaco < 0.1 || c.visibility !== 'visible' || el.closest('[aria-hidden="true"],svg,:disabled,[disabled]')) return;
			if (r.width < 4 || r.height < 6 || r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) return;
			/* cortado pela borda de uma area que rola: meia letra nao se le' de qualquer jeito */
			for (let p = el.parentElement; p; p = p.parentElement) {
				if (getComputedStyle(p).overflowY === 'visible') continue;
				const q = p.getBoundingClientRect();
				if (r.top < q.top || r.bottom > q.bottom) return;
			}
			/* tem de estar por cima: texto atras de outra janela nao conta */
			const topo = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
			if (!topo || !(topo === el || el.contains(topo) || topo.contains(el))) return;
			const cc = rgba(cor);
			cc[3] *= opaco;
			const px = parseFloat(c.fontSize), grande = px >= 24 || (px >= 18.66 && +c.fontWeight >= 700);
			saida.push({ texto: texto.trim().slice(0, 50), cor: cc, minimo: grande ? 3 : 4.5,
				r: [r.left, r.top, r.width, r.height].map(Math.round) });
		};
		while (anda.nextNode()) {
			const n = anda.currentNode, el = n.parentElement;
			if (!/[\p{L}\p{N}]/u.test(n.data) || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(el.tagName)) continue;
			const faixa = document.createRange();
			faixa.selectNodeContents(n);
			for (const r of faixa.getClientRects()) junta(el, r, getComputedStyle(el).color, n.data);
		}
		for (const el of alcance.querySelectorAll('input[placeholder],textarea[placeholder]')) {
			const q = el.getBoundingClientRect();   /* o miolo: a borda do campo nao e' fundo de letra */
			if (!el.value) junta(el, new DOMRect(q.x + 5, q.y + 5, q.width - 10, q.height - 10), getComputedStyle(el, '::placeholder').color, el.placeholder);
		}
		/* o texto-guia do campo de mensagem e' um ::before do editor */
		for (const el of alcance.querySelectorAll('#chat-input p.is-editor-empty')) {
			const c = getComputedStyle(el, '::before');
			const cor = rgba(c.color);
			cor[3] *= +c.opacity;
			junta(el, el.getBoundingClientRect(), `rgb(${cor[0]} ${cor[1]} ${cor[2]} / ${cor[3]})`, 'texto-guia do campo');
		}
		return saida;
	}, raiz);

	const estilo = await page.addStyleTag({ content:
		'*,*::before,*::after,*::placeholder{color:transparent!important;-webkit-text-fill-color:transparent!important;caret-color:transparent!important;outline-color:transparent!important;transition:none!important;animation-play-state:paused!important}' +
		'svg,img{visibility:hidden!important}' });
	const foto = (await page.screenshot({ animations: 'disabled' })).toString('base64');
	await estilo.evaluate((n) => n.remove());
	if (semPasseio) await semPasseio.evaluate((n) => n.remove());

	return page.evaluate(async ({ textos, foto }) => {
		const img = new Image();
		img.src = 'data:image/png;base64,' + foto;
		await img.decode();
		const c = document.createElement('canvas');
		c.width = img.width; c.height = img.height;
		const t = c.getContext('2d', { willReadFrequently: true });
		t.drawImage(img, 0, 0);
		const k = img.width / innerWidth;
		const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
		const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
		return textos.map((x) => {
			const [l, tp, w, h] = x.r.map((v) => Math.round(v * k));
			const d = t.getImageData(l, tp, Math.max(1, w), Math.max(1, h)).data;
			const notas = [];
			for (let i = 0; i < d.length; i += 4 * 3) {
				const a = x.cor[3], f = [d[i], d[i + 1], d[i + 2]];
				const lt = lum(...f.map((v, j) => x.cor[j] * a + v * (1 - a))), lf = lum(...f);
				notas.push((Math.max(lt, lf) + 0.05) / (Math.min(lt, lf) + 0.05));
			}
			notas.sort((p, q) => p - q);
			return { texto: x.texto, nota: Math.round(notas[Math.floor(notas.length * 0.05)] * 100) / 100, minimo: x.minimo, r: x.r };
		});
	}, { textos, foto });
}

const reprovados = (lista) => lista.filter((x) => x.nota < x.minimo).map((x) => `${x.nota} (min ${x.minimo}) "${x.texto}" em ${x.r}`);

module.exports = { medirLeitura, reprovados };
