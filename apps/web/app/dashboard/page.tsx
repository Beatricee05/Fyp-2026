import Link from "next/link";
import { StatCard } from "../../components/StatCard";
import { IncidentCharts } from "../../components/IncidentCharts";
import { IncidentsTable } from "../../components/IncidentsTable";
import { fetchDashboardStats } from "../../lib/queries";
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const stats = await fetchDashboardStats();
  const incidentTypes = Array.from(new Set(stats.incidents.map((item) => item.type)));

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">IUU Monitoring Dashboard</h1>
          <p className="text-slate-500">Patrol, incident, and violation analytics</p>
        </div>
        <div className="flex gap-3">
          <Link href="/map" className="rounded bg-blue-700 px-3 py-2 text-white">
            Map
          </Link>
          <Link href="/incidents" className="rounded bg-slate-700 px-3 py-2 text-white">
            Incidents
          </Link>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-3">
        <StatCard label="Total Patrols" value={stats.totalPatrols} />
        <StatCard label="Total Incidents" value={stats.totalIncidents} />
        <StatCard label="Most Common Violation" value={stats.mostCommonViolation} />
      </section>

      <IncidentCharts incidentsPerMonth={stats.incidentsPerMonth} violationsByType={stats.violationsByType} />

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="mb-3 text-lg font-semibold">Repeat hotspots</h3>
        <ul className="space-y-1 text-sm text-slate-600">
          {stats.repeatHotspots.length === 0 ? <li>No repeat hotspots detected yet.</li> : null}
          {stats.repeatHotspots.map((item) => (
            <li key={item.coordinates}>
              {item.coordinates} • {item.count} incidents
            </li>
          ))}
        </ul>
      </section>

      <IncidentsTable incidents={stats.incidents} typeFilter={incidentTypes[0]} />
    </main>
  );
}
