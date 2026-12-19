import { Link } from "react-router-dom";
import { AlertCircle, CheckCircle2, Info, ShieldCheck } from "lucide-react";
import { useCloudWise } from "../context/CloudWiseContext";
import WorkloadForm from "../components/advisor/WorkloadForm";
import { Badge, Card, PageHeader } from "../components/common/UI";

function RecommendationCard({ title, data }) {
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {title}
          </p>
          <div className="mt-1 flex items-center gap-2.5">
            <span className="text-2xl font-semibold text-navy-700">
              {data.recommended}
            </span>
            <Badge variant="navy">Rule {data.ruleId}</Badge>
          </div>
        </div>
        <Badge variant="slate">Alt: {data.alternative}</Badge>
      </div>

      <div>
        <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
          <Info className="h-3.5 w-3.5 text-navy-700" />
          Why this was recommended
        </h3>
        <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
          {data.reasons.map((reason, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-navy-700" />
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-md border border-savings-100 bg-savings-50/50 p-3">
          <h4 className="flex items-center gap-1.5 text-xs font-semibold text-savings-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Advantages
          </h4>
          <ul className="mt-2 space-y-1 text-xs text-slate-700">
            {data.advantages.map((adv, idx) => (
              <li key={idx}>• {adv}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-md border border-amber-200 bg-amber-50/50 p-3">
          <h4 className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
            <AlertCircle className="h-3.5 w-3.5" />
            Limitations
          </h4>
          <ul className="mt-2 space-y-1 text-xs text-slate-700">
            {data.limitations.map((lim, idx) => (
              <li key={idx}>• {lim}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
        <span className="font-semibold text-slate-800">
          Alternative ({data.alternative}):
        </span>{" "}
        {data.alternativeSummary}
      </div>
    </Card>
  );
}

export default function AdvisorPage() {
  const { estimate } = useCloudWise();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cloud Service Advisor"
        description="Transparent rule-based recommendation for Service Model (IaaS / PaaS / SaaS) and Deployment Model (Public / Private / Hybrid / Community)."
        actions={
          <Link
            to="/how-we-decide"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-navy-700 hover:underline"
          >
            <ShieldCheck className="h-4 w-4" />
            View all decision rules
          </Link>
        }
      />

      <WorkloadForm showSaveScenario />

      {estimate && (
        <div className="grid gap-6 lg:grid-cols-2">
          <RecommendationCard
            title="Recommended Service Model"
            data={estimate.recommendation.serviceModel}
          />
          <RecommendationCard
            title="Recommended Deployment Model"
            data={estimate.recommendation.deploymentModel}
          />
        </div>
      )}
    </div>
  );
}
