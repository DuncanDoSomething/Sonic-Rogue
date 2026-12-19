// ---------------------------------------------------------------------------
// Training in de Sonic Factory (docs/design/shop.md): je koopt moves met rings, in plaats van ze als reward te krijgen.
// Elk character heeft 4 vakjes (Attack, Move 1, Move 2, Ultimate). In elk vakje kun je zijn eigen move nemen of een van
// de 2-3 alternatieven uit moveAlts.ts. De prijs is VAST (Duncan: je spaart voor een ultimate en dan moet hij niet
// duurder zijn als je terugkomt) en hangt af van het vakje: een Attack en Move 1 zijn te doen, Move 2 en de ultimate duur.
// Het tempo (Duncan, 19 dec 2026): wave 1 nog niks; na wave 10 een Attack (met geluk twee); rond wave 20 een of twee
// keer Move 1; rond wave 30 genoeg voor een Move 2; rond wave 40 voor ongeveer twee. Getest met de sim (docs/design/shop.md).
// Een move die je ooit had (je eigen, of een die je eerder kocht) is gratis terug te nemen.
// Tickets (rewards en zone-bosses): een Training Ticket betaalt een Attack, een Golden Ticket elk ander vakje.
// ---------------------------------------------------------------------------
import { ULTIMATE_LEVEL, type Fighter } from './fighters';
import { ALTS } from './moveAlts';

export const TRAIN_SLOTS = ['ATTACK', 'MOVE 1', 'MOVE 2', 'ULTIMATE'] as const;
/** vaste prijs per vakje, in rings: Attack, Move 1, Move 2, Ultimate */
export const TRAIN_PRICE = [260, 300, 450, 800];
export type Ticket = 'train' | 'gold';
/** welk ticket dit vakje betaalt */
export const TICKET_FOR: Ticket[] = ['train', 'gold', 'gold', 'gold'];

export interface TrainSlot {
  i: number;
  /** de move die het character van zichzelf heeft */
  orig: string;
  /** wat er nu in zit */
  now: string;
  /** zijn eigen move, dan de alternatieven */
  options: string[];
}

/** De vier vakjes van een character (een character zonder ultimate heeft er drie). */
export function trainSlots(f: Fighter): TrainSlot[] {
  const base = [...f.def.moves, f.def.ultimate].filter((m): m is string => !!m);
  return base.map((orig, i) => ({ i, orig, now: f.swaps[orig] ?? orig,
    options: [orig, ...Object.entries(ALTS).filter(([, a]) => a.hero === f.def.id && a.of === orig).map(([id]) => id)] }));
}

export function trainPrice(slot: number) { return TRAIN_PRICE[slot]; }

export interface Wallet { rings: number; tickets: Record<Ticket, number> }
/**
 * Wat er gebeurt als je deze move kiest:
 * now = zit er al in, free = je eigen of eerder gekocht, ticket = een ticket betaalt hem, buy = genoeg rings,
 * poor = te weinig rings, locked = de ultimate pas vanaf level 30.
 */
export type TrainState = 'now' | 'free' | 'ticket' | 'buy' | 'poor' | 'locked';
export function trainState(f: Fighter, s: TrainSlot, id: string, w: Wallet): TrainState {
  if (id === s.now) return 'now';
  if (s.i === 3 && f.level < ULTIMATE_LEVEL) return 'locked';
  if (id === s.orig || f.owned.includes(id)) return 'free';
  if (w.tickets[TICKET_FOR[s.i]] > 0) return 'ticket';
  return w.rings >= trainPrice(s.i) ? 'buy' : 'poor';
}

/** Kiezen: betalen (rings of een ticket) en de move in het vakje zetten. Geeft terug wat het kostte, of undefined als het niet kan. */
export function train(f: Fighter, s: TrainSlot, id: string, w: Wallet): { rings: number; ticket?: Ticket } | undefined {
  const st = trainState(f, s, id, w);
  if (st === 'now' || st === 'poor' || st === 'locked') return undefined;
  const paid = st === 'buy' ? { rings: trainPrice(s.i) } : st === 'ticket' ? { rings: 0, ticket: TICKET_FOR[s.i] } : { rings: 0 };
  w.rings -= paid.rings;
  if (paid.ticket) w.tickets[paid.ticket]--;
  if (id === s.orig) delete f.swaps[s.orig];
  else {
    f.swaps[s.orig] = id;
    if (!f.owned.includes(id)) f.owned.push(id);
  }
  return paid;
}
