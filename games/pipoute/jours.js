// Ce qui change une fois par jour de visite. Un jour sauté ne fait rien perdre : la suite attend.
import { params } from '@kit/index.js';

export const aujourdhui = () => params.get('jour') ?? new Date().toLocaleDateString('sv');
/** vus[cle] = { n : combien en tout, jour : celui du dernier, neuf : pas encore vu }. depart : combien dès le premier jour. */
export function parJour(vus, cle, depart = 1) {
  const j = (vus[cle] ??= { n: depart, jour: aujourdhui(), neuf: true });
  if (aujourdhui() > j.jour) { j.jour = aujourdhui(); j.n++; j.neuf = true; }
  return j;
}
