import { useCloudWise } from "../context/CloudWiseContext";
import { formatINR } from "../utils/formatters";
import { Badge, Card, PageHeader } from "../components/common/UI";

export default function HowWeDecidePage() {
  const { config } = useCloudWise();
  if (!config) return null;

  const serviceRules = config.decisionRules.filter(
    (r) => r.category === "service_model"
  );
  const deploymentRules = config.decisionRules.filter(
    (r) => r.category === "deployment_model"
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="How We Decide"
        description="Complete rulebook, system parameters, and ABES Cloud rate card loaded directly from the backend configuration."
      />

      {/* System Parameters + Rate Card */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card padding="p-0" className="overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              System Parameters
            </h2>
            <p className="text-xs text-slate-500">
              Defined in <code>backend/src/config/cloudConfig.js</code>
            </p>
          </div>
          <table className="w-full text-left text-sm">
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="px-5 py-3 text-slate-600">Target utilisation</td>
                <td className="px-5 py-3 text-right font-semibold">
                  {Math.round(config.systemParameters.targetUtilisation * 100)}%
                  per instance
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 text-slate-600">Minimum instances</td>
                <td className="px-5 py-3 text-right font-semibold">
                  {config.systemParameters.minInstances}, at every hour
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 text-slate-600">Scale-up delay</td>
                <td className="px-5 py-3 text-right font-semibold">
                  {config.systemParameters.scaleUpDelayHours} hour
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 text-slate-600">Billing month</td>
                <td className="px-5 py-3 text-right font-semibold">
                  {config.systemParameters.daysPerMonth} days (
                  {config.systemParameters.hoursPerMonth} hours)
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 text-slate-600">Scaling formula</td>
                <td className="px-5 py-3 text-right font-mono text-xs">
                  ceil(rps / (cap × 0.70))
                </td>
              </tr>
            </tbody>
          </table>
        </Card>

        <Card padding="p-0" className="overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              ABES Cloud Rate Card (Fictional)
            </h2>
            <p className="text-xs text-slate-500">
              All costs are simulated; nothing is really charged.
            </p>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Option</th>
                <th className="px-4 py-2.5">Price</th>
                <th className="px-4 py-2.5 text-right">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.values(config.rateCard.iaas).map((vm) => (
                <tr key={vm.id}>
                  <td className="px-4 py-2.5 font-medium">
                    {vm.name} ({vm.specs})
                  </td>
                  <td className="px-4 py-2.5">₹{vm.hourlyRate} / hr</td>
                  <td className="px-4 py-2.5 text-right">
                    {vm.capacityRps} req/s
                  </td>
                </tr>
              ))}
              <tr>
                <td className="px-4 py-2.5 font-medium">Reserved IaaS</td>
                <td className="px-4 py-2.5">
                  {config.rateCard.reservedIaas.discountFraction * 100}% off,
                  720 hrs/mo
                </td>
                <td className="px-4 py-2.5 text-right">Same as on-demand</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium">PaaS app instance</td>
                <td className="px-4 py-2.5">
                  ₹{config.rateCard.paas.hourlyRate} / hr
                </td>
                <td className="px-4 py-2.5 text-right">
                  {config.rateCard.paas.capacityRps} req/s
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium">SaaS subscription</td>
                <td className="px-4 py-2.5">
                  ₹{config.rateCard.saas.monthlyPerUser} / user / mo
                </td>
                <td className="px-4 py-2.5 text-right">Unlimited</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium">On-premise server</td>
                <td className="px-4 py-2.5">
                  {formatINR(config.rateCard.onPremise.oneTimeCost)} /{" "}
                  {config.rateCard.onPremise.amortizationMonths} mo +{" "}
                  {formatINR(config.rateCard.onPremise.monthlyPowerAndUpkeep)}/mo
                </td>
                <td className="px-4 py-2.5 text-right">
                  {config.rateCard.onPremise.capacityRps} req/s
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium">Storage</td>
                <td className="px-4 py-2.5">
                  ₹{config.rateCard.storage.monthlyPerGb} / GB-month
                </td>
                <td className="px-4 py-2.5 text-right">—</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium">Data transfer out</td>
                <td className="px-4 py-2.5">
                  ₹{config.rateCard.dataTransferOut.perGb} / GB
                </td>
                <td className="px-4 py-2.5 text-right">—</td>
              </tr>
            </tbody>
          </table>
        </Card>
      </div>

      {/* Rules Tables */}
      <Card padding="p-0" className="overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Service Model Rules (Evaluated in Priority Order)
          </h2>
        </div>
        <div className="divide-y divide-slate-100">
          {serviceRules.map((rule) => (
            <div key={rule.id} className="p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="navy">{rule.id}</Badge>
                <span className="font-semibold text-slate-900">
                  {rule.title}
                </span>
                <Badge variant="green">→ {rule.outcome}</Badge>
              </div>
              <p className="mt-1.5 font-mono text-xs text-slate-500">
                IF {rule.condition}
              </p>
              <p className="mt-1 text-sm text-slate-600">{rule.explanation}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card padding="p-0" className="overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Deployment Model Rules (Evaluated in Priority Order)
          </h2>
        </div>
        <div className="divide-y divide-slate-100">
          {deploymentRules.map((rule) => (
            <div key={rule.id} className="p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="navy">{rule.id}</Badge>
                <span className="font-semibold text-slate-900">
                  {rule.title}
                </span>
                <Badge variant="green">→ {rule.outcome}</Badge>
              </div>
              <p className="mt-1.5 font-mono text-xs text-slate-500">
                IF {rule.condition}
              </p>
              <p className="mt-1 text-sm text-slate-600">{rule.explanation}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
