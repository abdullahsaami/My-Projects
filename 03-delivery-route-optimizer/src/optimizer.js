function optimizeRoute(stops) {
  // Simple nearest-neighbor heuristic
  const route = [stops[0]];
  const remaining = stops.slice(1);
  while (remaining.length) {
    const last = route[route.length - 1];
    let best = 0, bestDist = Infinity;
    remaining.forEach((s, i) => {
      const d = Math.abs(s.x - last.x) + Math.abs(s.y - last.y);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    route.push(remaining.splice(best, 1)[0]);
  }
  return route;
}
module.exports = { optimizeRoute };
