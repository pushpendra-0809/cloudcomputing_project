import { useState } from "react";
import { RefreshCw, Save } from "lucide-react";
import {
  APPLICATION_TYPE_OPTIONS,
  BUDGET_OPTIONS,
  EXPERTISE_OPTIONS,
  INFRASTRUCTURE_OPTIONS,
  SECURITY_OPTIONS,
} from "../../utils/formatters";
import { useCloudWise } from "../../context/CloudWiseContext";
import { api } from "../../api/client";
import { Badge, Button, Card, ErrorBanner, SuccessBanner } from "../common/UI";

export default function WorkloadForm({ showSaveScenario = true }) {
  const {
    config,
    workload,
    updateWorkload,
    applyTemplate,
    runEstimate,
    estimateLoading,
  } = useCloudWise();

  const [showTrafficGrid, setShowTrafficGrid] = useState(true);
  const [formError, setFormError] = useState("");
  const [saveOpen, setSaveOpen] = useState(false);
  const [scenarioName, setScenarioName] = useState("");
  const [scenarioDesc, setScenarioDesc] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  if (!workload || !config) return null;

  const peakTraffic = Math.max(...workload.hourlyTraffic);
  const avgTraffic = Math.round(
    workload.hourlyTraffic.reduce((a, b) => a + b, 0) / 24
  );

  const handleHourlyChange = (index, rawValue) => {
    const num = rawValue === "" ? 0 : Number(rawValue);
    if (!Number.isFinite(num) || num < 0) return;
    const next = [...workload.hourlyTraffic];
    next[index] = num;
    updateWorkload({ hourlyTraffic: next });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!workload.users || workload.users < 1) {
      setFormError("Number of users must be at least 1.");
      return;
    }
    if (workload.storageGb < 0 || workload.dataOutGb < 0) {
      setFormError("Storage and data transfer values cannot be negative.");
      return;
    }
    try {
      await runEstimate(workload);
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleSaveScenario = async (e) => {
    e.preventDefault();
    setSaveError("");
    setSaveMessage("");
    if (scenarioName.trim().length < 2) {
      setSaveError("Enter a scenario name (at least 2 characters).");
      return;
    }
    setSaving(true);
    try {
      const saved = await api.saveScenario({
        name: scenarioName.trim(),
        description: scenarioDesc.trim(),
        workload,
      });
      setSaveMessage(
        `Saved "${saved.name}". Shareable link: /scenario/${saved.id}`
      );
      setScenarioName("");
      setScenarioDesc("");
      setSaveOpen(false);
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <div className="mb-4 flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Workload Parameters
          </h2>
          <p className="text-xs text-slate-500">
            Start from a template or edit values below, then analyze via backend API.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {config.templates.map((tpl) => (
            <Button
              key={tpl.id}
              variant="secondary"
              size="sm"
              disabled={estimateLoading}
              onClick={() => applyTemplate(tpl.id)}
              title={tpl.description}
            >
              {tpl.name}
            </Button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Application Type
            </label>
            <select
              value={workload.applicationType}
              onChange={(e) =>
                updateWorkload({ applicationType: e.target.value })
              }
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-navy-600 focus:outline-none focus:ring-1 focus:ring-navy-600"
            >
              {APPLICATION_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Number of Users
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={workload.users}
              onChange={(e) =>
                updateWorkload({
                  users: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                })
              }
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-navy-600 focus:outline-none focus:ring-1 focus:ring-navy-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Technical Expertise
            </label>
            <select
              value={workload.technicalExpertise}
              onChange={(e) =>
                updateWorkload({ technicalExpertise: e.target.value })
              }
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-navy-600 focus:outline-none focus:ring-1 focus:ring-navy-600"
            >
              {EXPERTISE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Infrastructure Requirements
            </label>
            <select
              value={workload.infrastructureRequirements}
              onChange={(e) =>
                updateWorkload({ infrastructureRequirements: e.target.value })
              }
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-navy-600 focus:outline-none focus:ring-1 focus:ring-navy-600"
            >
              {INFRASTRUCTURE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Budget Profile
            </label>
            <select
              value={workload.budgetLevel}
              onChange={(e) => updateWorkload({ budgetLevel: e.target.value })}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-navy-600 focus:outline-none focus:ring-1 focus:ring-navy-600"
            >
              {BUDGET_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Security & Compliance
            </label>
            <select
              value={workload.securityLevel}
              onChange={(e) => updateWorkload({ securityLevel: e.target.value })}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-navy-600 focus:outline-none focus:ring-1 focus:ring-navy-600"
            >
              {SECURITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Storage (GB / month) — ₹{config.rateCard.storage.monthlyPerGb}/GB
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={workload.storageGb}
              onChange={(e) =>
                updateWorkload({
                  storageGb: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-navy-600 focus:outline-none focus:ring-1 focus:ring-navy-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Data Transfer Out (GB / month) — ₹
              {config.rateCard.dataTransferOut.perGb}/GB
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={workload.dataOutGb}
              onChange={(e) =>
                updateWorkload({
                  dataOutGb: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-navy-600 focus:outline-none focus:ring-1 focus:ring-navy-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              IaaS VM Size (for cost comparison)
            </label>
            <select
              value={workload.vmSize}
              onChange={(e) => updateWorkload({ vmSize: e.target.value })}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-navy-600 focus:outline-none focus:ring-1 focus:ring-navy-600"
            >
              {Object.values(config.rateCard.iaas).map((vm) => (
                <option key={vm.id} value={vm.id}>
                  {vm.name} ({vm.specs}) — ₹{vm.hourlyRate}/hr · {vm.capacityRps}{" "}
                  req/s
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Control & Residency Checkboxes */}
        <div className="grid gap-3 rounded-md border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-3">
          <label className="flex cursor-pointer items-start gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={workload.osLevelControl}
              onChange={(e) =>
                updateWorkload({ osLevelControl: e.target.checked })
              }
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-navy-700 focus:ring-navy-600"
            />
            <span>
              <span className="font-medium text-slate-900">
                OS-level control needed
              </span>
              <span className="block text-xs text-slate-500">
                Root access, custom kernel or drivers
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={workload.dataOnCampus}
              onChange={(e) =>
                updateWorkload({ dataOnCampus: e.target.checked })
              }
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-navy-700 focus:ring-navy-600"
            />
            <span>
              <span className="font-medium text-slate-900">
                Data must stay on campus
              </span>
              <span className="block text-xs text-slate-500">
                Leads to Private or Hybrid deployment
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={workload.communityShared}
              onChange={(e) =>
                updateWorkload({ communityShared: e.target.checked })
              }
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-navy-700 focus:ring-navy-600"
            />
            <span>
              <span className="font-medium text-slate-900">
                Shared across institutions
              </span>
              <span className="block text-xs text-slate-500">
                Consortium workload (Community Cloud)
              </span>
            </span>
          </label>
        </div>

        {/* 24-Hour Traffic Curve */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-700">
                24-Hour Traffic Curve (req/s)
              </span>
              <Badge variant="navy">Peak: {peakTraffic} req/s</Badge>
              <Badge variant="slate">Avg: {avgTraffic} req/s</Badge>
            </div>
            <button
              type="button"
              onClick={() => setShowTrafficGrid((prev) => !prev)}
              className="text-xs font-medium text-navy-700 hover:underline"
            >
              {showTrafficGrid ? "Hide hourly inputs" : "Edit 24 hourly values"}
            </button>
          </div>

          {showTrafficGrid && (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12">
              {workload.hourlyTraffic.map((val, hour) => (
                <div key={hour}>
                  <label className="mb-0.5 block text-[10px] font-medium text-slate-500">
                    {String(hour).padStart(2, "0")}:00
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={val}
                    onChange={(e) => handleHourlyChange(hour, e.target.value)}
                    className="w-full rounded border border-slate-300 px-1.5 py-1 text-xs text-slate-900 focus:border-navy-600 focus:outline-none focus:ring-1 focus:ring-navy-600"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {formError && <ErrorBanner title="Invalid Input" message={formError} />}
        {saveMessage && <SuccessBanner message={saveMessage} />}
        {saveError && (
          <ErrorBanner title="Could not save scenario" message={saveError} />
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button type="submit" disabled={estimateLoading}>
            <RefreshCw
              className={`h-4 w-4 ${estimateLoading ? "animate-spin" : ""}`}
            />
            {estimateLoading ? "Calculating..." : "Analyze Workload"}
          </Button>

          {showSaveScenario && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setSaveOpen((prev) => !prev)}
            >
              <Save className="h-4 w-4" />
              Save Scenario
            </Button>
          )}
        </div>
      </form>

      {saveOpen && (
        <form
          onSubmit={handleSaveScenario}
          className="mt-4 space-y-3 rounded-md border border-slate-200 bg-slate-50 p-4"
        >
          <div className="text-sm font-medium text-slate-900">
            Save scenario to cloud database
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Scenario name (e.g., ABES ERP Peak Day)"
              value={scenarioName}
              onChange={(e) => setScenarioName(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-navy-600 focus:outline-none"
            />
            <input
              type="text"
              placeholder="Optional description"
              value={scenarioDesc}
              onChange={(e) => setScenarioDesc(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-navy-600 focus:outline-none"
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? "Saving..." : "Confirm Save"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setSaveOpen(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
