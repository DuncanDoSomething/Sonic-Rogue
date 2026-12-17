// Welke team move welke film heeft (een duo zonder film krijgt de titelkaart en de gewone aanval).
import type { FilmScript } from './film';
import { cheeseDash, doubleSpinDash, hammerLaunch, tornadoToss } from './sonic';
import { copterHammer, flightFormation, skyDrop } from './tails';
import { SHADOW_FILMS } from './shadow';
import { SILVER_FILMS } from './silver';
import { friendshipHeart, guardianCheer, powerSmash } from './friends';

export const FILMS: Record<string, FilmScript | undefined> = {
  tornadoToss, doubleSpinDash, hammerLaunch, cheeseDash, skyDrop, copterHammer, flightFormation, powerSmash, guardianCheer, friendshipHeart, ...SHADOW_FILMS, ...SILVER_FILMS,
};
