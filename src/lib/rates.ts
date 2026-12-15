// Route price lookup (rate cards). Pure code so it can be tested without a database.

export type RateCard = {
  id: string;
  from_places: string;
  to_places: string;
  both_ways: boolean;
  vehicle_id: string | null;
  vehicle_label: string;
  trip_type: "one_way" | "round_trip";
  currency: string;
  price_minor: number;
  cost_minor: number;
  notes: string | null;
  active: boolean;
};

/** Lower case, no accents, Arabic letter variants unified, punctuation → spaces. */
export function norm(s: string | null | undefined): string {
  return ` ${String(s ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ًͯ-ْ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()} `;
}

const aliases = (list: string) => list.split(",").map((x) => norm(x)).filter((x) => x.trim().length >= 2);

/** Length of the longest alias found as a whole word in the text, 0 if none. */
function placeScore(text: string, list: string): number {
  const t = norm(text);
  let best = 0;
  for (const a of aliases(list)) if (t.includes(a)) best = Math.max(best, a.trim().length);
  return best;
}

export type RateMatch = { rate: RateCard; score: number; vehicleExact: boolean };

/**
 * Rates for a trip. Only the best-matching route is returned (most specific place names),
 * so "Dammam Airport" beats "Dammam" when both exist. If a vehicle is given and some rates
 * match it, only those are returned; otherwise every vehicle priced on that route is returned.
 */
export function matchRates(
  rates: RateCard[],
  q: { from: string; to: string; tripType?: "one_way" | "round_trip" | "multi_city"; vehicle?: string; vehicleId?: string | null }
): RateMatch[] {
  const trip = q.tripType === "round_trip" ? "round_trip" : "one_way";
  const scored: RateMatch[] = [];
  for (const r of rates) {
    if (!r.active || r.trip_type !== trip) continue;
    // Both ends must match; the score (sum of matched name lengths) prefers the most specific route.
    const pair = (a: number, b: number) => (a && b ? a + b : 0);
    let s = pair(placeScore(q.from, r.from_places), placeScore(q.to, r.to_places));
    if (!s && r.both_ways) s = pair(placeScore(q.from, r.to_places), placeScore(q.to, r.from_places));
    if (!s) continue;
    const v = norm(q.vehicle);
    const label = norm(r.vehicle_label);
    const vehicleExact = (!!q.vehicleId && r.vehicle_id === q.vehicleId) || (v.trim().length > 1 && label.trim().length > 1 && v === label);
    scored.push({ rate: r, score: s, vehicleExact });
  }
  if (!scored.length) return [];
  const top = Math.max(...scored.map((m) => m.score));
  const route = scored.filter((m) => m.score === top);
  const exact = route.filter((m) => m.vehicleExact);
  return (exact.length ? exact : route).sort((a, b) => a.rate.price_minor - b.rate.price_minor);
}
