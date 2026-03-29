interface RoutePoint {
  label: string;
  lat: number;
  lng: number;
}

const LOCATION_COORDS: Record<string, RoutePoint> = {
  North: { label: 'North', lat: 9.6615, lng: 80.0255 },
  South: { label: 'South', lat: 6.0535, lng: 80.221 },
  East: { label: 'East', lat: 7.7167, lng: 81.7 },
  West: { label: 'West', lat: 6.9271, lng: 79.8612 },
  Central: { label: 'Central', lat: 7.2906, lng: 80.6337 },
};

const distance = (a: RoutePoint, b: RoutePoint) => {
  const dx = a.lat - b.lat;
  const dy = a.lng - b.lng;
  return Math.sqrt(dx * dx + dy * dy);
};

const normalizeLocationName = (input: string) => {
  const key = Object.keys(LOCATION_COORDS).find(
    (name) => input.toLowerCase().includes(name.toLowerCase())
  );
  return key || 'Central';
};

export const optimizeRouteOrder = (stops: string[], startFrom = 'Central') => {
  const unresolved = [...new Set(stops.map(normalizeLocationName))];
  const route: string[] = [];
  let current = normalizeLocationName(startFrom);

  while (unresolved.length > 0) {
    let nearestIndex = 0;
    let nearestDistance = Number.POSITIVE_INFINITY;

    unresolved.forEach((candidate, index) => {
      const d = distance(LOCATION_COORDS[current], LOCATION_COORDS[candidate]);
      if (d < nearestDistance) {
        nearestDistance = d;
        nearestIndex = index;
      }
    });

    const [next] = unresolved.splice(nearestIndex, 1);
    route.push(next);
    current = next;
  }

  return route;
};
