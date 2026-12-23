// Fundo escolhido no Nous (Aparencia). A escolha e' da instalacao e fica em
// NousData/aparencia.json, gravada pelo monitor (monitor/aparencia.py); aqui so' se le'.
// Qualquer problema (sem arquivo, estragado, paleta antiga que nao existe mais) = serra.
import fs from 'node:fs';
import path from 'node:path';

const AQUI = import.meta.dirname;
const BRANDING = path.join(AQUI, '..', 'branding');
export const FOLHA_PALETAS = path.join(BRANDING, 'nous-paletas.css');
export const LETRA = path.join(BRANDING, 'fundos', 'instrument.woff2');
const PADRAO = 'serra';

function ids(): string[] {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(BRANDING, 'fundos.json'), 'utf8'));
    return (j.fundos || []).map((p: { id: string }) => p.id);
  } catch { return [PADRAO]; }
}

/* As cores do Nous para o terminal (jogo escuro do fundo escolhido): a de texto e a
 * de destaque. Usadas na coruja da abertura, no prompt e nos olhos do "pensando". */
export function coresMarca(dataDir: string): { clara: string; escura: string } | undefined {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(BRANDING, 'fundos.json'), 'utf8'));
    const id = paletaEscolhida(dataDir);
    const p = (j.fundos || []).find((x: { id: string }) => x.id === id);
    if (p && p.escuro && p.escuro.acc_txt && p.escuro.acc) return { clara: p.escuro.acc_txt, escura: p.escuro.acc };
  } catch { /* sem fundos.json: o terminal usa as cores dele */ }
  return undefined;
}

export function paletaEscolhida(dataDir: string): string {
  try {
    const v = JSON.parse(fs.readFileSync(path.join(dataDir, 'aparencia.json'), 'utf8'));
    const p = v && typeof v === 'object' && !Array.isArray(v) ? v.paleta : null;
    return typeof p === 'string' && ids().includes(p) ? p : PADRAO;
  } catch { return PADRAO; }
}
