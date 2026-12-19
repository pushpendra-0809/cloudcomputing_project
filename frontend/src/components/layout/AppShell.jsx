import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  Activity,
  BookOpen,
  Calculator,
  Cloud,
  Columns2,
  FolderKanban,
  LayoutDashboard,
  Menu,
  X,
} from "lucide-react";
import { useCloudWise } from "../../context/CloudWiseContext";

const NAV_ITEMS = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/advisor", label: "Service Advisor", icon: Cloud },
  { to: "/cost-calculator", label: "Cost Calculator", icon: Calculator },
  { to: "/simulator", label: "Auto-scaling Simulator", icon: Activity },
  { to: "/scenarios", label: "Saved Scenarios", icon: FolderKanban },
  { to: "/compare", label: "Compare Scenarios", icon: Columns2 },
  { to: "/how-we-decide", label: "How We Decide", icon: BookOpen },
];

export default function AppShell({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { health } = useCloudWise();

  const renderNavLinks = () => (
    <nav className="flex flex-col gap-1 px-3 py-4">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              isActive
                ? "bg-navy-50 text-navy-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`
          }
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-navy-700 text-white">
            <Cloud className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-semibold leading-tight text-slate-900">
              CloudWise
            </div>
            <div className="text-[11px] text-slate-500">
              ABES Cloud Advisor
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">{renderNavLinks()}</div>

        <div className="border-t border-slate-200 p-4">
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-700">API Status</span>
              <span
                className={`inline-flex items-center gap-1 font-medium ${
                  health?.status === "ok"
                    ? "text-savings-700"
                    : "text-amber-700"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    health?.status === "ok" ? "bg-savings-600" : "bg-amber-500"
                  }`}
                />
                {health?.status === "ok" ? "Online" : "Checking"}
              </span>
            </div>
            <div className="mt-2 space-y-0.5 text-[11px] text-slate-500">
              <div>Roll No: {health?.roll_no || "2500320100881"}</div>
              <div>Problem: #{health?.problem || 2} (CloudWise)</div>
              <div>
                DB:{" "}
                <span className="font-medium text-slate-700">
                  {health?.database === "connected"
                    ? "Connected"
                    : health?.database === "not_configured"
                    ? "URL needed"
                    : health?.database || "Unknown"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 flex w-64 flex-col border-r border-slate-200 bg-white">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-navy-700 text-white">
                  <Cloud className="h-4 w-4" />
                </div>
                <span className="text-sm font-semibold text-slate-900">
                  CloudWise
                </span>
              </div>
              <button
                onClick={() => setMobileOpen(false)}
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderNavLinks()}</div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
          <button
            onClick={() => setMobileOpen(true)}
            className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-semibold text-slate-900">
            CloudWise
          </span>
          <span
            title={health?.status === "ok" ? "API Online" : "Checking API"}
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
              health?.status === "ok"
                ? "border-savings-100 bg-savings-50 text-savings-700"
                : "border-amber-200 bg-amber-50 text-amber-700"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                health?.status === "ok" ? "bg-savings-600" : "bg-amber-500"
              }`}
            />
            {health?.status === "ok" ? "Live" : "..."}
          </span>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
