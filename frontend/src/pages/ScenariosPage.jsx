import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, RefreshCw, Trash2 } from "lucide-react";
import { api } from "../api/client";
import { formatDate, formatINR } from "../utils/formatters";
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  LoadingSpinner,
  PageHeader,
} from "../components/common/UI";

export default function ScenariosPage() {
  const [scenarios, setScenarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.listScenarios();
      setScenarios(data.scenarios || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete saved scenario "${name}"?`)) return;
    setDeletingId(id);
    try {
      await api.deleteScenario(id);
      setScenarios((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Saved Scenarios"
        description="Persisted in your free-tier cloud Postgres database (Neon / Supabase). Every scenario has a shareable URL."
        actions={
          <Button variant="secondary" size="sm" onClick={load}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        }
      />

      {error && (
        <ErrorBanner
          title="Could not load saved scenarios"
          message={error}
          onRetry={load}
        />
      )}

      {loading ? (
        <LoadingSpinner label="Fetching scenarios from cloud database..." />
      ) : scenarios.length === 0 && !error ? (
        <Card className="text-center py-12">
          <p className="text-sm font-medium text-slate-800">
            No saved scenarios yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Configure a workload on the Service Advisor page and click{" "}
            <strong>Save Scenario</strong> to create a shareable link.
          </p>
          <div className="mt-4">
            <Link to="/advisor">
              <Button size="sm">Go to Service Advisor</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {scenarios.map((s) => (
            <Card key={s.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {s.name}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      {formatDate(s.createdAt)} · ID:{" "}
                      <span className="font-mono">{s.id}</span>
                    </p>
                  </div>
                  <Badge variant="navy">{s.summary?.serviceModel || "—"}</Badge>
                </div>
                {s.description && (
                  <p className="mt-2 text-xs text-slate-600">{s.description}</p>
                )}

                <dl className="mt-3 grid grid-cols-2 gap-2 rounded-md border border-slate-100 bg-slate-50 p-3 text-xs">
                  <div>
                    <dt className="text-slate-500">Deployment</dt>
                    <dd className="font-medium text-slate-900">
                      {s.summary?.deploymentModel || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Lowest / mo</dt>
                    <dd className="font-semibold text-savings-700">
                      {formatINR(s.summary?.cheapestOptionTotal)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Peak Traffic</dt>
                    <dd className="font-medium text-slate-900">
                      {s.summary?.peakRps ?? "—"} req/s
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">SLA Breaches</dt>
                    <dd className="font-medium text-slate-900">
                      {s.summary?.slaBreachCount ?? 0} hr(s)
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <Link to={`/scenario/${s.id}`}>
                  <Button variant="secondary" size="sm">
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open Link
                  </Button>
                </Link>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={deletingId === s.id}
                  onClick={() => handleDelete(s.id, s.name)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
