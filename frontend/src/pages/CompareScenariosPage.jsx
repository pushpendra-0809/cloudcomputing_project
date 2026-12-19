import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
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
import { api } from "../api/client";
import { formatINR, formatNumber } from "../utils/formatters";
import {
  Button,
  Card,
  ErrorBanner,
  LoadingSpinner,
  PageHeader,
} from "../components/common/UI";

export default function CompareScenariosPage() {
  const [scenarios, setScenarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [leftId, setLeftId] = useState("");
  const [rightId, setRightId] = useState("");
  const [leftFull, setLeftFull] = useState(null);
  const [rightFull, setRightFull] = useState(null);

  useEffect(() => {
    setLoading(true);
    api
      .listScenarios()
      .then((data) => {
        const list = data.scenarios || [];
        setScenarios(list);
        if (list.length >= 2) {
          setLeftId(list[0].id);
          setRightId(list[1].id);
        } else if (list.length === 1) {
          setLeftId(list[0].id);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!leftId) {
      setLeftFull(null);
      return;
    }
    api.getScenario(leftId).then(setLeftFull).catch(() => setLeftFull(null));
  }, [leftId]);

  useEffect(() => {
    if (!rightId) {
      setRightFull(null);
      return;
    }
    api.getScenario(rightId).then(setRightFull).catch(() => setRightFull(null));
  }, [rightId]);

  if (loading) return <LoadingSpinner label="Loading saved scenarios..." />;

  const chartData =
    leftFull && rightFull
      ? leftFull.result.costs.options.map((opt, idx) => ({
          name: opt.category === "IaaS" ? opt.name.replace("IaaS VM ", "VM ") : opt.category,
          [leftFull.name]: Math.round(opt.total),
          [rightFull.name]: Math.round(
            rightFull.result.costs.options[idx]?.total || 0
          ),
        }))
      : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Compare Scenarios"
        description="Side-by-side comparison of any two saved scenarios from your cloud database."
      />

      {error && <ErrorBanner title="Database Error" message={error} />}

      {scenarios.length < 2 && !error ? (
        <Card className="py-12 text-center">
          <p className="text-sm font-medium text-slate-800">
            Save at least 2 scenarios to compare side by side
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Currently found {scenarios.length} saved scenario(s).
          </p>
          <div className="mt-4">
            <Link to="/advisor">
              <Button size="sm">Create Scenario in Advisor</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <>
          <Card>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Scenario A
                </label>
                <select
                  value={leftId}
                  onChange={(e) => setLeftId(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-navy-600 focus:outline-none"
                >
                  {scenarios.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.id})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Scenario B
                </label>
                <select
                  value={rightId}
                  onChange={(e) => setRightId(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-navy-600 focus:outline-none"
                >
                  {scenarios.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.id})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </Card>

          {leftFull && rightFull && (
            <>
              <Card padding="p-0" className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-3">Metric</th>
                        <th className="px-5 py-3">{leftFull.name}</th>
                        <th className="px-5 py-3">{rightFull.name}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="px-5 py-3 text-slate-600">Service Model</td>
                        <td className="px-5 py-3 font-medium text-navy-700">
                          {leftFull.result.recommendation.serviceModel.recommended}
                        </td>
                        <td className="px-5 py-3 font-medium text-navy-700">
                          {rightFull.result.recommendation.serviceModel.recommended}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3 text-slate-600">Deployment Model</td>
                        <td className="px-5 py-3 font-medium">
                          {leftFull.result.recommendation.deploymentModel.recommended}
                        </td>
                        <td className="px-5 py-3 font-medium">
                          {rightFull.result.recommendation.deploymentModel.recommended}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3 text-slate-600">Users / Storage / Egress</td>
                        <td className="px-5 py-3">
                          {leftFull.workload.users} / {leftFull.workload.storageGb} GB /{" "}
                          {leftFull.workload.dataOutGb} GB
                        </td>
                        <td className="px-5 py-3">
                          {rightFull.workload.users} / {rightFull.workload.storageGb} GB /{" "}
                          {rightFull.workload.dataOutGb} GB
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3 text-slate-600">Peak Traffic</td>
                        <td className="px-5 py-3">
                          {leftFull.result.recommendation.trafficMetrics.peakRps} req/s
                        </td>
                        <td className="px-5 py-3">
                          {rightFull.result.recommendation.trafficMetrics.peakRps} req/s
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3 text-slate-600">Lowest Monthly Cost</td>
                        <td className="px-5 py-3 font-semibold text-savings-700">
                          {formatINR(leftFull.result.costs.cheapestOptionTotal)} (
                          {leftFull.result.costs.cheapestOptionName})
                        </td>
                        <td className="px-5 py-3 font-semibold text-savings-700">
                          {formatINR(rightFull.result.costs.cheapestOptionTotal)} (
                          {rightFull.result.costs.cheapestOptionName})
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3 text-slate-600">Over-provisioning Waste</td>
                        <td className="px-5 py-3">
                          {formatNumber(
                            leftFull.result.simulation.summary
                              .overProvisioningWastePct
                          )}
                          %
                        </td>
                        <td className="px-5 py-3">
                          {formatNumber(
                            rightFull.result.simulation.summary
                              .overProvisioningWastePct
                          )}
                          %
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3 text-slate-600">SLA Breach Hours</td>
                        <td className="px-5 py-3">
                          {leftFull.result.simulation.summary.slaBreachCount}
                        </td>
                        <td className="px-5 py-3">
                          {rightFull.result.simulation.summary.slaBreachCount}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </Card>

              <Card>
                <h2 className="mb-3 text-base font-semibold text-slate-900">
                  Monthly Cost Comparison by Option
                </h2>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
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
                        formatter={(v) => formatINR(v)}
                        contentStyle={{
                          borderRadius: "8px",
                          border: "1px solid #e2e8f0",
                          fontSize: "12px",
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "6px" }} />
                      <Bar dataKey={leftFull.name} fill="#1e3a8a" radius={[4, 4, 0, 0]} />
                      <Bar dataKey={rightFull.name} fill="#16a34a" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
}
