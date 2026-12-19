import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Calculator,
  Cloud,
  TrendingDown,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useCloudWise } from "../context/CloudWiseContext";
import { formatINR, formatNumber } from "../utils/formatters";
import {
  Badge,
  Button,
  Card,
  PageHeader,
  StatCard,
} from "../components/common/UI";

export default function DashboardPage() {
  const { estimate, config } = useCloudWise();
  if (!estimate || !config) return null;

  const { recommendation, costs, simulation } = estimate;

  const chartData = costs.options.map((opt) => ({
    name: opt.category === "IaaS" ? opt.name.replace("IaaS VM ", "VM ") : opt.category,
    Compute: Math.round(opt.compute),
    Storage: Math.round(opt.storage),
    Transfer: Math.round(opt.transfer),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard Overview"
        description="Executive summary of your active workload recommendation, ABES Cloud costs, and 24-hour elasticity."
        actions={
          <>
            <Link to="/advisor">
              <Button variant="secondary" size="sm">
                Edit Workload
              </Button>
            </Link>
            <Link to="/simulator">
              <Button size="sm">
                Open Simulator <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Recommended Service"
          value={recommendation.serviceModel.recommended}
          subtext={`Deployment: ${recommendation.deploymentModel.recommended}`}
          accent="navy"
          icon={Cloud}
        />
        <StatCard
          label="Lowest Monthly Cost"
          value={formatINR(costs.cheapestOptionTotal)}
          subtext={costs.cheapestOptionName}
          accent="green"
          icon={Calculator}
        />
        <StatCard
          label="Scaling Savings / Mo"
          value={formatINR(simulation.summary.monthlySavings)}
          subtext={`${formatNumber(
            simulation.summary.overProvisioningWastePct
          )}% waste avoided vs fixed peak`}
          accent="green"
          icon={TrendingDown}
        />
        <StatCard
          label="SLA Breach Hours"
          value={simulation.summary.slaBreachCount}
          subtext={`Due to ${config.systemParameters.scaleUpDelayHours}h scale-up delay`}
          accent={simulation.summary.slaBreachCount > 0 ? "red" : "green"}
          icon={AlertTriangle}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                30-Day Monthly Cost Breakdown (ABES Cloud)
              </h2>
              <p className="text-xs text-slate-500">
                Compute, storage, and data transfer shown separately in INR (₹)
              </p>
            </div>
            <Link
              to="/cost-calculator"
              className="text-xs font-medium text-navy-700 hover:underline"
            >
              View full breakdown
            </Link>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 12, left: 0, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#475569" }}
                  axisLine={{ stroke: "#cbd5e1" }}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#475569" }}
                  tickFormatter={(v) => `₹${v >= 1000 ? `${v / 1000}k` : v}`}
                  axisLine={{ stroke: "#cbd5e1" }}
                />
                <Tooltip
                  formatter={(value) => formatINR(value)}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "6px" }} />
                <Bar dataKey="Compute" stackId="a" fill="#1e3a8a" />
                <Bar dataKey="Storage" stackId="a" fill="#64748b" />
                <Bar dataKey="Transfer" stackId="a" fill="#16a34a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                System Parameters
              </h2>
              <Badge variant="navy">Problem #{config.meta.problem}</Badge>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Official CloudWise values enforced across every calculation.
            </p>

            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-600">Target utilisation</dt>
                <dd className="font-semibold text-slate-900">
                  {Math.round(config.systemParameters.targetUtilisation * 100)}%
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-600">Minimum instances</dt>
                <dd className="font-semibold text-slate-900">
                  {config.systemParameters.minInstances} / hour
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-600">Scale-up delay</dt>
                <dd className="font-semibold text-slate-900">
                  {config.systemParameters.scaleUpDelayHours} hour
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-600">Peak-to-average ratio</dt>
                <dd className="font-semibold text-slate-900">
                  {recommendation.trafficMetrics.peakToAvgRatio}×
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-600">Roll Number</dt>
                <dd className="font-mono text-xs font-semibold text-slate-900">
                  {config.meta.rollNo}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <Link to="/how-we-decide">
              <Button variant="secondary" size="sm" className="w-full">
                Read Decision Rules
              </Button>
            </Link>
            <Link to="/compare">
              <Button variant="ghost" size="sm" className="w-full">
                <Activity className="h-3.5 w-3.5" />
                Compare Saved Scenarios
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
