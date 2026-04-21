type Patrol = {
  id: string;
  patrol_type: string;
  route: Array<{ latitude: number; longitude: number; timestamp: string }>;
};

type Incident = {
  id: string;
  type: string;
  latitude: number;
  longitude: number;
};

type Props = {
  patrols: Patrol[];
  incidents: Incident[];
};

export function MapPanel({ patrols, incidents }: Props) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <h3 className="mb-2 text-lg font-semibold">Map View (Mapbox/Google Maps ready)</h3>
      <p className="text-sm text-slate-500">
        Integrate your preferred provider by rendering polyline routes from `patrol.route` and marker pins from incidents.
      </p>
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 p-3">
          <h4 className="mb-2 font-medium">Patrol routes</h4>
          <ul className="space-y-1 text-sm text-slate-600">
            {patrols.map((patrol) => (
              <li key={patrol.id}>
                {patrol.patrol_type} patrol • {patrol.route?.length ?? 0} route points
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border border-slate-200 p-3">
          <h4 className="mb-2 font-medium">Incident markers</h4>
          <ul className="space-y-1 text-sm text-slate-600">
            {incidents.map((incident) => (
              <li key={incident.id}>
                {incident.type} • {incident.latitude.toFixed(4)}, {incident.longitude.toFixed(4)}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
