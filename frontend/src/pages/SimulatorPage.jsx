import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Play,
  RotateCcw,
} from "lucide-react";
import { useCloudWise } from "../context/CloudWiseContext";
import { formatINR, formatNumber } from "../utils/formatters";
import {
  Badge,
  Button,
  Card,
  PageHeader,
  StatCard,
} from "../components/common/UI";

export default function SimulatorPage() {
  const { estimate, config, workload, runEstimate, estimateLoading } =
    useCloudWise();
  const [modelTab, setModelTab] = useState("primary"); // primary | iaas | paas
  const [playingHour, setPlayingHour] = useState(23);
  const [isPlaying, setIsPlaying] = useState(false);

  const activeSim =
    modelTab === "iaas"
      ? estimate?.costs?.simulations?.iaas
      : modelTab === "paas"
      ? estimate?.costs?.simulations?.paas
      : estimate?.simulation;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setPlayingHour((prev) => {
        if (prev >= 23) {
          setIsPlaying(false);
          return 23;
        }
        return prev + 1;
      });
    }, 350);
    return () => clearInterval(timer);
  }, [isPlaying]);

  if (!estimate || !config || !activeSim) return null;

  const visibleHourly = activeSim.hourly.slice(0, playingHour + 1);

  const handleStartSimulation = async () => {
    setIsPlaying(false);
    await runEstimate(workload);
    setPlayingHour(0);
    setIsPlaying(true);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setPlayingHour(23);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="24-Hour Auto-scaling Simulator"
        description={`Simulating ${activeSim.label} (${activeSim.instanceCapacity} req/s capacity, ${activeSim.parameters.targetUtilisationPct}% target utilisation, ${activeSim.parameters.scaleUpDelayHours}h scale-up delay).`}
        actions={
          <>
            <div className="flex rounded-md border border-slate-300 bg-white p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setModelTab("primary")}
                className={`rounded px-2.5 py-1 font-medium ${
                  modelTab === "primary"
                    ? "bg-navy-700 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Recommended
              </button>
              <button
                type="button"
                onClick={() => setModelTab("iaas")}
                className={`rounded px-2.5 py-1 font-medium ${
                  modelTab === "iaas"
                    ? "bg-navy-700 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                IaaS VM
              </button>
              <button
                type="button"
                onClick={() => setModelTab("paas")}
                className={`rounded px-2.5 py-1 font-medium ${
                  modelTab === "paas"
                    ? "bg-navy-700 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                PaaS
              </button>
            </div>
            <Button
              size="sm"
              disabled={estimateLoading}
              onClick={handleStartSimulation}
            >
              <Play className="h-3.5 w-3.5" />
              {isPlaying ? `Hour ${playingHour}:00` : "Run 24h Simulation"}
            </Button>
            <Button variant="secondary" size="sm" onClick={handleReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              Full Day
            </Button>
          </>
        }
      />

      {/* Key Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Over-provisioning Waste"
          value={`${formatNumber(activeSim.summary.overProvisioningWastePct)}%`}
          subtext={`${activeSim.summary.elasticInstanceHours} vs ${activeSim.summary.fixedPeakInstanceHours} inst-hrs/day`}
          accent="navy"
        />
        <StatCard
          label="Money Saved by Scaling"
          value={formatINR(activeSim.summary.monthlySavings)}
          subtext={`${formatINR(activeSim.summary.dailySavings || activeSim.summary.monthlySavings / 30)}/day · ${formatNumber(activeSim.summary.savingsPct)}% lower`}
          accent="green"
        />
        <StatCard
          label="SLA Breach Hours"
          value={activeSim.summary.slaBreachCount}
          subtext={`Caused by ${activeSim.parameters.scaleUpDelayHours}h scale-up delay`}
          accent={activeSim.summary.slaBreachCount > 0 ? "red" : "green"}
          icon={AlertTriangle}
        />
        <StatCard
          label="Scaling Events"
          value={`${activeSim.summary.scaleUpCount} up / ${activeSim.summary.scaleDownCount} down`}
          subtext={`Avg CPU utilisation: ${formatNumber(activeSim.summary.avgCpuUtilizationPct)}%`}
        />
      </div>

      {/* Instances Chart */}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Elastic Instances vs Fixed Peak Provisioning
            </h2>
            <p className="text-xs text-slate-500">
              Formula: ceiling(req/s ÷ ({activeSim.instanceCapacity} ×{" "}
              {activeSim.parameters.targetUtilisationPct}%)) = ceiling(req/s ÷{" "}
              {activeSim.effectiveCapacityPerInstance}), minimum{" "}
              {activeSim.parameters.minInstances}.
            </p>
          </div>
          <Badge variant="slate">Hour {visibleHourly.length} / 24</Badge>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={visibleHourly}
              margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="hourLabel"
                tick={{ fontSize: 11, fill: "#475569" }}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#475569" }}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Line
                type="stepAfter"
                dataKey="fixedPeakInstances"
                name="Fixed Peak Provisioning"
                stroke="#94a3b8"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
              />
              <Line
                type="stepAfter"
                dataKey="neededInstances"
                name="Instances Needed"
                stroke="#1e3a8a"
                strokeWidth={2}
                dot={{ r: 2 }}
              />
              <Line
                type="stepAfter"
                dataKey="servingInstances"
                name="Active Serving (w/ 1h delay)"
                stroke="#16a34a"
                strokeWidth={2}
                dot={{ r: 2.5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* CPU Utilization & Workload Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="text-base font-semibold text-slate-900">
            Hourly Traffic (req/s)
          </h2>
          <p className="mb-3 text-xs text-slate-500">
            Incoming requests per second across the 24-hour cycle.
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={visibleHourly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="hourLabel"
                  tick={{ fontSize: 10, fill: "#475569" }}
                />
                <YAxis tick={{ fontSize: 10, fill: "#475569" }} />
                <Tooltip
                  formatter={(v) => [`${v} req/s`, "Traffic"]}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="rps"
                  stroke="#1e3a8a"
                  fill="#dbe6fe"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-semibold text-slate-900">
            Hourly CPU Utilisation (%)
          </h2>
          <p className="mb-3 text-xs text-slate-500">
            Target threshold is {activeSim.parameters.targetUtilisationPct}% per
            active instance.
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={visibleHourly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="hourLabel"
                  tick={{ fontSize: 10, fill: "#475569" }}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 10, fill: "#475569" }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  formatter={(v) => [`${v}%`, "CPU Utilisation"]}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <ReferenceLine
                  y={activeSim.parameters.targetUtilisationPct}
                  stroke="#dc2626"
                  strokeDasharray="4 4"
                  label={{
                    value: `Target ${activeSim.parameters.targetUtilisationPct}%`,
                    position: "insideTopRight",
                    fill: "#dc2626",
                    fontSize: 10,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="cpuUtilizationPct"
                  stroke="#16a34a"
                  fill="#dcfce7"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* SLA Breach Hours & Scaling Event Log */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card padding="p-0" className="overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              SLA Breach Hours ({activeSim.slaBreachHours.length})
            </h2>
            <p className="text-xs text-slate-500">
              Hours where serving instances were below demand because new
              instances take 1 hour to start serving.
            </p>
          </div>
          {activeSim.slaBreachHours.length === 0 ? (
            <div className="p-5 text-sm text-savings-700">
              No SLA breach hours detected on this traffic curve.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Hour</th>
                    <th className="px-4 py-2.5 text-right">Traffic</th>
                    <th className="px-4 py-2.5 text-right">Serving</th>
                    <th className="px-4 py-2.5 text-right">Needed</th>
                    <th className="px-4 py-2.5 text-right">Deficit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeSim.slaBreachHours.map((b) => (
                    <tr key={b.hour} className="bg-red-50/40">
                      <td className="px-4 py-2.5 font-medium text-red-700">
                        {b.hourLabel}
                      </td>
                      <td className="px-4 py-2.5 text-right">{b.rps} req/s</td>
                      <td className="px-4 py-2.5 text-right">
                        {b.servingInstances}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold">
                        {b.neededInstances}
                      </td>
                      <td className="px-4 py-2.5 text-right font-medium text-red-700">
                        {b.deficitRps} req/s
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card padding="p-0" className="overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              Scaling Events Log ({activeSim.scalingEvents.length})
            </h2>
            <p className="text-xs text-slate-500">
              Every scale-up (with effective hour) and scale-down transition.
            </p>
          </div>
          {activeSim.scalingEvents.length === 0 ? (
            <div className="p-5 text-sm text-slate-500">
              Flat workload — no scaling transitions occurred.
            </div>
          ) : (
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
              {activeSim.scalingEvents.map((ev, idx) => (
                <div
                  key={`${ev.hour}-${idx}`}
                  className="flex items-start justify-between gap-3 px-5 py-3 text-xs"
                >
                  <div className="flex items-start gap-2.5">
                    {ev.type === "scale_up" ? (
                      <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    ) : (
                      <ArrowDownRight className="mt-0.5 h-4 w-4 shrink-0 text-savings-600" />
                    )}
                    <div>
                      <div className="font-medium text-slate-900">
                        {ev.hourLabel} —{" "}
                        {ev.type === "scale_up" ? "Scale Up" : "Scale Down"}:{" "}
                        {ev.from} → {ev.to} instance(s)
                      </div>
                      <div className="mt-0.5 text-slate-500">{ev.reason}</div>
                    </div>
                  </div>
                  <Badge
                    variant={ev.type === "scale_up" ? "amber" : "green"}
                    className="shrink-0"
                  >
                    Live {ev.effectiveHourLabel}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
