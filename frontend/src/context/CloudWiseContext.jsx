import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api } from "../api/client";

const CloudWiseContext = createContext(null);

export function CloudWiseProvider({ children }) {
  const [config, setConfig] = useState(null);
  const [health, setHealth] = useState(null);
  const [workload, setWorkload] = useState(null);
  const [estimate, setEstimate] = useState(null);
  const [configLoading, setConfigLoading] = useState(true);
  const [estimateLoading, setEstimateLoading] = useState(false);
  const [configError, setConfigError] = useState("");
  const [estimateError, setEstimateError] = useState("");

  const runEstimate = useCallback(async (targetWorkload) => {
    setEstimateLoading(true);
    setEstimateError("");
    try {
      const data = await api.estimate(targetWorkload);
      setEstimate(data);
      return data;
    } catch (err) {
      setEstimateError(err.message);
      throw err;
    } finally {
      setEstimateLoading(false);
    }
  }, []);

  const loadBootstrap = useCallback(async () => {
    setConfigLoading(true);
    setConfigError("");
    try {
      const [cfg, hlth] = await Promise.all([
        api.getConfig(),
        api
          .getHealth()
          .catch(() => api.getHealth().catch(() => null)),
      ]);
      setConfig(cfg);
      setHealth(hlth);

      const defaultTemplate = cfg.templates?.[0];
      if (defaultTemplate) {
        const initialWorkload = {
          ...defaultTemplate.defaults,
          hourlyTraffic: [...defaultTemplate.hourlyTraffic],
        };
        setWorkload(initialWorkload);
        try {
          const data = await api.estimate(initialWorkload);
          setEstimate(data);
        } catch (err) {
          setEstimateError(err.message);
        }
      }
    } catch (err) {
      setConfigError(err.message);
    } finally {
      setConfigLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const updateWorkload = useCallback((patch) => {
    setWorkload((prev) => ({
      ...prev,
      ...patch,
    }));
  }, []);

  const applyTemplate = useCallback(
    async (templateId) => {
      const tpl = config?.templates?.find((t) => t.id === templateId);
      if (!tpl) return;
      const next = {
        ...tpl.defaults,
        hourlyTraffic: [...tpl.hourlyTraffic],
      };
      setWorkload(next);
      await runEstimate(next);
    },
    [config, runEstimate]
  );

  const loadScenarioWorkload = useCallback(
    async (scenarioWorkload, scenarioResult = null) => {
      setWorkload(scenarioWorkload);
      if (scenarioResult) {
        setEstimate(scenarioResult);
        setEstimateError("");
      } else {
        await runEstimate(scenarioWorkload);
      }
    },
    [runEstimate]
  );

  const value = {
    config,
    health,
    workload,
    estimate,
    configLoading,
    estimateLoading,
    configError,
    estimateError,
    setWorkload,
    updateWorkload,
    applyTemplate,
    runEstimate,
    loadScenarioWorkload,
    refreshBootstrap: loadBootstrap,
  };

  return (
    <CloudWiseContext.Provider value={value}>
      {children}
    </CloudWiseContext.Provider>
  );
}

export function useCloudWise() {
  const ctx = useContext(CloudWiseContext);
  if (!ctx) {
    throw new Error("useCloudWise must be used inside CloudWiseProvider");
  }
  return ctx;
}
