import { BrowserRouter, Route, Routes } from "react-router-dom";
import { CloudWiseProvider, useCloudWise } from "./context/CloudWiseContext";
import AppShell from "./components/layout/AppShell";
import { ErrorBanner, LoadingSpinner } from "./components/common/UI";
import DashboardPage from "./pages/DashboardPage";
import AdvisorPage from "./pages/AdvisorPage";
import CostCalculatorPage from "./pages/CostCalculatorPage";
import SimulatorPage from "./pages/SimulatorPage";
import ScenariosPage from "./pages/ScenariosPage";
import ScenarioDetailPage from "./pages/ScenarioDetailPage";
import CompareScenariosPage from "./pages/CompareScenariosPage";
import HowWeDecidePage from "./pages/HowWeDecidePage";

function AppContent() {
  const { configLoading, configError, estimateError, refreshBootstrap } =
    useCloudWise();

  if (configLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner label="Connecting to CloudWise API..." />
      </div>
    );
  }

  if (configError) {
    return (
      <div className="mx-auto mt-10 max-w-2xl">
        <ErrorBanner
          title="Backend Connection Error"
          message={configError}
          onRetry={refreshBootstrap}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {estimateError && (
        <ErrorBanner title="Calculation Error" message={estimateError} />
      )}
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/advisor" element={<AdvisorPage />} />
        <Route path="/cost-calculator" element={<CostCalculatorPage />} />
        <Route path="/simulator" element={<SimulatorPage />} />
        <Route path="/scenarios" element={<ScenariosPage />} />
        <Route path="/scenario/:id" element={<ScenarioDetailPage />} />
        <Route path="/compare" element={<CompareScenariosPage />} />
        <Route path="/how-we-decide" element={<HowWeDecidePage />} />
        <Route path="*" element={<DashboardPage />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <CloudWiseProvider>
        <AppShell>
          <AppContent />
        </AppShell>
      </CloudWiseProvider>
    </BrowserRouter>
  );
}
