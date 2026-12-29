// ---------------------------------------------------------------------------
// De korte labels van een move: hoe hard hij slaat en wat hij kost ("PWR 50-150", "2 BOOST").
// Gebruikt in het spel (overzicht, training, Fight-menu) en op de wiki. Zonder Phaser, zodat de wiki ze ook kan lezen.
// ---------------------------------------------------------------------------
import { CHAIN_MAX, MAX_BOOST, MAX_DEBRIS, SPEED_POWER, fusionOf, polishStep, type Fighter, type MoveDef } from './fighters';

/** "PWR 55", "PWR 50-150", "HEAL 30%" ... */
export function powerLabel(m: MoveDef, f?: Fighter) {
  const s = plainPower(m), add = f && m.power > 0 ? (f.polish[m.id] ?? 0) * polishStep(m) : 0, k = f ? fusionOf(f, m) : 1;
  // (Move Polish en Chaos Fusion tellen mee in het getal)
  if (!(add || k > 1) || !s.startsWith('PWR')) return s;
  const [pw, hits] = s.split(' x');
  return pw.replace(/(PWR |\/|-)(\d+)/g, (_all, a, n) => `${a}${Math.round((Number(n) + add) * k)}`) + (hits ? ` x${hits}` : '');
}
/** Hoe vaak een multi-hit slaat ("2-5", "3"); Homing Chain 1 tot CHAIN_MAX. */
export const hitsLabel = (m: MoveDef) => m.chain ? `1-${CHAIN_MAX}` : `${m.hits ?? '2-5'}`;
function plainPower(m: MoveDef) {
  if (m.teamHeal) return `HEAL ${Math.round(m.teamHeal * 100)}%`;
  if (m.heal) return `HEAL ${Math.round(m.heal * 100)}%`;
  if (m.boostAll) return `PWR ${m.boostAll.base + m.boostAll.per * m.boostAll.min}-${m.boostAll.base + m.boostAll.per * MAX_BOOST}`;
  if (m.multiHit && m.scaling !== 'speed') return `PWR ${m.power} x${hitsLabel(m)}`;
  if (m.perDebuff) return `PWR ${m.power}+`;
  if (m.perDebris) return `PWR ${m.power}-${m.power + m.perDebris * (m.throwMax ?? MAX_DEBRIS)}`;
  if (m.debuffDouble || m.thunder) return `PWR ${m.power}/${m.power * 2}`;
  if (m.boostRange) return 'STATUS';
  if (m.power === 0) return 'STATUS';
  if (m.scaling === 'speed') { const t = m.speedTable ?? SPEED_POWER; return `PWR ${t[t.length - 1][1]}-${t[0][1]}${m.multiHit ? ` x${hitsLabel(m)}` : ''}`; }
  if (m.scaling === 'stages' || m.scaling === 'atk') return `PWR ${m.power}+`;
  return `PWR ${m.power}`;
}

/** "+1 BOOST" voor gratis moves, anders wat hij kost. */
export function costLabel(m: MoveDef, spinGain?: number) {
  if (m.boostRange) return m.boostRange[0] === m.boostRange[1] ? 'FULL BOOST' : `+${m.boostRange[0]}-${m.boostRange[1]} BOOST`;
  if (m.boostAll) return 'ALL BOOST';
  if (!m.cost) return `+${m.id === 'spinAttack' && spinGain ? spinGain : m.boostGain ?? 0} BOOST`;
  return m.cost >= MAX_BOOST ? 'ALL BOOST' : `${m.cost} BOOST`;
}
