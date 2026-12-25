// Accusation scoring. Pure. Multi answers may be arrays or {id: true} maps.
export function chosen(value) {
  if (!value) return [];
  return Array.isArray(value) ? value : Object.keys(value).filter((k) => value[k]).sort();
}

export function scoreQuestion(q, value) {
  if (q.type === "single") return value === q.answer ? q.points : 0;
  const hits = chosen(value).slice(0, q.pick).filter((id) => q.accept.includes(id));
  return hits.length * q.pointsEach;
}

export function score(accusation, draft = {}) {
  const parts = accusation.questions.map((q) => ({ id: q.id, points: scoreQuestion(q, draft?.[q.id]), max: q.points }));
  const total = parts.reduce((n, p) => n + p.points, 0);
  const rank = accusation.ranks.find((r) => total >= r.min);
  return { total, parts, rank };
}
