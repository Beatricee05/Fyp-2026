import { createClient } from "./supabase/server";

export async function fetchDashboardStats() {
  const supabase = await createClient();

  const [{ count: patrolCount, error: patrolError }, { data: incidents, error: incidentError }] = await Promise.all([
    supabase.from("patrols").select("id", { count: "exact", head: true }),
    supabase.from("incidents").select("id,type,created_at,latitude,longitude,description")
  ]);

  if (patrolError) throw patrolError;
  if (incidentError) throw incidentError;

  const typedIncidents = incidents ?? [];
  const totalIncidents = typedIncidents.length;

  const typeCounts = typedIncidents.reduce<Record<string, number>>((acc, item) => {
    acc[item.type] = (acc[item.type] ?? 0) + 1;
    return acc;
  }, {});

  const mostCommonViolation = Object.entries(typeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "N/A";

  const monthlyIncidentsMap = typedIncidents.reduce<Record<string, number>>((acc, item) => {
    const month = new Date(item.created_at).toISOString().slice(0, 7);
    acc[month] = (acc[month] ?? 0) + 1;
    return acc;
  }, {});

  const incidentsPerMonth = Object.entries(monthlyIncidentsMap).map(([month, count]) => ({ month, count }));
  const violationsByType = Object.entries(typeCounts).map(([type, count]) => ({ type, count }));

  const hotspots = typedIncidents.reduce<Record<string, number>>((acc, item) => {
    const bucket = `${item.latitude.toFixed(3)},${item.longitude.toFixed(3)}`;
    acc[bucket] = (acc[bucket] ?? 0) + 1;
    return acc;
  }, {});

  const repeatHotspots = Object.entries(hotspots)
    .filter(([, count]) => count > 1)
    .map(([coordinates, count]) => ({ coordinates, count }));

  return {
    totalPatrols: patrolCount ?? 0,
    totalIncidents,
    mostCommonViolation,
    incidentsPerMonth,
    violationsByType,
    repeatHotspots,
    incidents: typedIncidents
  };
}

export async function fetchPatrolRoutes() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("patrols").select("id,patrol_type,start_time,end_time,route");
  if (error) throw error;
  return data ?? [];
}
