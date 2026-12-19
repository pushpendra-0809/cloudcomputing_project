import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, Copy, Edit3, Printer } from "lucide-react";
import { api } from "../api/client";
import { useCloudWise } from "../context/CloudWiseContext";
import { formatDate, formatINR, formatNumber } from "../utils/formatters";
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  LoadingSpinner,
  PageHeader,
  StatCard,
} from "../components/common/UI";

export default function ScenarioDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { loadScenarioWorkload } = useCloudWise();

  const [scenario, setScenario] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api
      .getScenario(id)
      .then((data) => {
        if (active) setScenario(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleLoadInEditor = async () => {
    if (!scenario) return;
    await loadScenarioWorkload(scenario.workload, scenario.result);
    navigate("/advisor");
  };

  if (loading) return <LoadingSpinner label="Loading shared scenario..." />;
  if (error) {
    return (
      <div className="space-y-4">
        <Link
          to="/scenarios"
          className="inline-flex items-center gap-1.5 text-sm text-navy-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Saved Scenarios
        </Link>
        <ErrorBanner title="Scenario Unavailable" message={error} />
      </div>
    );
  }
  if (!scenario) return null;

  const { recommendation, costs, simulation } = scenario.result;

  return (
    <div className="space-y-6">
      <div className="no-print">
        <Link
          to="/scenarios"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Saved Scenarios
        </Link>
      </div>

      <PageHeader
        title={scenario.name}
        description={
          scenario.description ||
          `Saved ${formatDate(scenario.createdAt)} · Shareable ID: ${scenario.id}`
        }
        actions={
          <div className="no-print flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={handleCopyLink}>
              {copied ? (
                <Check className="h-3.5 w-3.5 text-savings-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? "Link Copied" : "Copy Share URL"}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              Export PDF
            </Button>
            <Button size="sm" onClick={handleLoadInEditor}>
              <Edit3 className="h-3.5 w-3.5" />
              Load in Advisor
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Service / Deployment"
          value={`${recommendation.serviceModel.recommended} · ${recommendation.deploymentModel.recommended}`}
          accent="navy"
        />
        <StatCard
          label="Lowest Monthly Cost"
          value={formatINR(costs.cheapestOptionTotal)}
          subtext={costs.cheapestOptionName}
          accent="green"
        />
        <StatCard
          label="Over-provisioning Waste"
          value={`${formatNumber(simulation.summary.overProvisioningWastePct)}%`}
          subtext={`Saves ${formatINR(simulation.summary.monthlySavings)}/mo`}
        />
        <StatCard
          label="SLA Breach Hours"
          value={simulation.summary.slaBreachCount}
          accent={simulation.summary.slaBreachCount > 0 ? "red" : "green"}
        />
      </div>

      <Card padding="p-0" className="overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Cost Comparison Snapshot
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-medium uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Option</th>
                <th className="px-5 py-3 text-right">Compute</th>
                <th className="px-5 py-3 text-right">Storage</th>
                <th className="px-5 py-3 text-right">Transfer</th>
                <th className="px-5 py-3 text-right">Total / Mo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {costs.options.map((opt) => (
                <tr key={opt.id}>
                  <td className="px-5 py-3 font-medium text-slate-900">
                    {opt.name}{" "}
                    {opt.id === costs.cheapestOptionId && (
                      <Badge variant="green" className="ml-1">
                        Best
                      </Badge>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {formatINR(opt.compute)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {formatINR(opt.storage)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {formatINR(opt.transfer)}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold">
                    {formatINR(opt.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <h2 className="text-base font-semibold text-slate-900">
          Recommendation Reasoning
        </h2>
        <div className="mt-3 grid gap-4 md:grid-cols-2 text-sm">
          <div>
            <p className="font-medium text-navy-700">
              Service Model: {recommendation.serviceModel.recommended} (Rule{" "}
              {recommendation.serviceModel.ruleId})
            </p>
            <ul className="mt-1.5 space-y-1 text-slate-600">
              {recommendation.serviceModel.reasons.map((r, i) => (
                <li key={i}>• {r}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-medium text-navy-700">
              Deployment Model: {recommendation.deploymentModel.recommended} (Rule{" "}
              {recommendation.deploymentModel.ruleId})
            </p>
            <ul className="mt-1.5 space-y-1 text-slate-600">
              {recommendation.deploymentModel.reasons.map((r, i) => (
                <li key={i}>• {r}</li>
              ))}
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
}
