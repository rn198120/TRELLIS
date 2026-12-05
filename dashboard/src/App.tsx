import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  CheckSquare,
  Cpu,
  GitBranch,
  GraduationCap,
  Layers,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Presentation,
  Radio,
  RotateCcw,
  Sun,
  Wrench,
  X,
} from 'lucide-react';
import { api } from './api';
import { TabChannel } from './components/TabChannel';
import { TabEncoder } from './components/TabEncoder';
import { TabLearn } from './components/TabLearn';
import { TabOverview } from './components/TabOverview';
import { TabPerformance } from './components/TabPerformance';
import { TabValidation } from './components/TabValidation';
import { TabViterbi } from './components/TabViterbi';
import type {
  BerSimulationData,
  DemoScenario,
  NoiseMode,
  SimulationResult,
  SystemInfo,
  TabId,
  ThemeMode,
  ValidationReport,
  ViewMode,
} from './types';

const NAV_ITEMS: { id: TabId; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'overview', label: 'System Overview', icon: Activity },
  { id: 'encoder', label: 'Encoder Visualizer', icon: Cpu },
  { id: 'channel', label: 'Channel & Noise', icon: Radio },
  { id: 'viterbi', label: 'Viterbi Trellis', icon: GitBranch },
  { id: 'performance', label: 'Performance Analysis', icon: BarChart3 },
  { id: 'validation', label: 'Validation & Testing', icon: CheckSquare },
  { id: 'learn', label: 'Learn the Project', icon: BookOpen },
];

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [viewMode, setViewMode] = useState<ViewMode>('learning');
  const [presentationMode, setPresentationMode] = useState(false);

  // Core simulation state
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [sim, setSim] = useState<SimulationResult | null>(null);
  const [berData, setBerData] = useState<BerSimulationData | null>(null);
  const [matlabBerData, setMatlabBerData] = useState<BerSimulationData | null>(null);
  const [scenarios, setScenarios] = useState<DemoScenario[]>([]);
  const [activeScenarioIdx, setActiveScenarioIdx] = useState<number>(0);
  const [validationReport, setValidationReport] = useState<ValidationReport | null>(null);

  // Interactive simulation parameters
  const [bitsInput, setBitsInput] = useState('1011');
  const [numRandomBits, setNumRandomBits] = useState(8);
  const [ebN0Db, setEbN0Db] = useState(4.0);
  const [noiseMode, setNoiseMode] = useState<NoiseMode>('manual');
  const [manualErrorIndices, setManualErrorIndices] = useState<number[]>([2]);
  const [seed, setSeed] = useState(42);

  const [loadingSim, setLoadingSim] = useState(false);
  const [loadingBer, setLoadingBer] = useState(false);
  const [loadingVal, setLoadingVal] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const [sys, initialSim, ber, scenRes, val] = await Promise.all([
          api.systemInfo(),
          api.simulate({
            bits: '1011',
            num_bits: 4,
            eb_n0_db: 6.0,
            noise_mode: 'manual',
            manual_error_indices: [2],
            seed: 42,
          }),
          api.getBerResults(),
          api.getScenarios(),
          api.getValidation(),
        ]);
        setSystemInfo(sys);
        setSim(initialSim);
        setBerData(ber);
        setScenarios(scenRes.scenarios);
        setValidationReport(val);
        api.getMatlabBerResults().then(setMatlabBerData).catch(() => {});
      } catch (err) {
        setApiError(
          err instanceof Error ? err.message : 'Unable to connect to TRELLIS FastAPI backend.'
        );
      }
    };
    void bootstrap();
  }, []);

  const handleRunSimulation = async (overrideBits?: string) => {
    try {
      setLoadingSim(true);
      setApiError(null);
      const targetBits = (overrideBits ?? bitsInput).trim();
      const res = await api.simulate({
        bits: targetBits.length > 0 ? targetBits : null,
        num_bits: numRandomBits,
        eb_n0_db: ebN0Db,
        noise_mode: noiseMode,
        manual_error_indices: noiseMode === 'manual' ? manualErrorIndices : [],
        seed,
      });
      setSim(res);
      setBitsInput(res.sequences.original_string);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Simulation failed.');
    } finally {
      setLoadingSim(false);
    }
  };

  const handleRunChannel = async (overrides?: {
    ebN0?: number;
    noiseMode?: NoiseMode;
    manualIdx?: number[];
  }) => {
    const nextEb = overrides?.ebN0 ?? ebN0Db;
    const nextMode = overrides?.noiseMode ?? noiseMode;
    const nextManual = overrides?.manualIdx ?? manualErrorIndices;
    if (overrides?.ebN0 !== undefined) setEbN0Db(overrides.ebN0);
    if (overrides?.noiseMode !== undefined) setNoiseMode(overrides.noiseMode);
    if (overrides?.manualIdx !== undefined) setManualErrorIndices(overrides.manualIdx);

    try {
      setLoadingSim(true);
      setApiError(null);
      // Use random bits of length `numRandomBits` when channel slider changed bit count
      const useExplicit =
        bitsInput.trim().length === numRandomBits ? bitsInput.trim() : null;
      const res = await api.simulate({
        bits: useExplicit,
        num_bits: numRandomBits,
        eb_n0_db: nextEb,
        noise_mode: nextMode,
        manual_error_indices: nextManual,
        seed,
      });
      setSim(res);
      setBitsInput(res.sequences.original_string);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Channel simulation failed.');
    } finally {
      setLoadingSim(false);
    }
  };

  const handleToggleManualError = (idx: number) => {
    const exists = manualErrorIndices.includes(idx);
    const updated = exists
      ? manualErrorIndices.filter((i) => i !== idx)
      : [...manualErrorIndices, idx].sort((a, b) => a - b);
    setManualErrorIndices(updated);
    void handleRunChannel({ manualIdx: updated });
  };

  const applyScenario = (idx: number) => {
    const sc = scenarios[idx];
    if (!sc) return;
    setActiveScenarioIdx(idx);
    if (sc.number === 5) {
      if (sc.ber_data) setBerData(sc.ber_data);
      setActiveTab('performance');
      return;
    }
    if (sc.simulation) {
      setSim(sc.simulation);
      setBitsInput(sc.simulation.sequences.original_string);
      setEbN0Db(sc.simulation.parameters.eb_n0_db);
      setNoiseMode(sc.simulation.parameters.noise_mode);
      setManualErrorIndices(sc.simulation.parameters.manual_error_indices);
      setSeed(sc.simulation.parameters.seed);
      setActiveTab('viterbi');
    }
  };

  const handleResetDemo = () => {
    applyScenario(1); // Scenario 2 (1011 with 1 bit error) is the signature live demo
  };

  const currentScenario = scenarios[activeScenarioIdx] ?? null;

  return (
    <div
      className={`flex h-screen w-full overflow-hidden bg-[var(--bg-main)] text-[var(--text-primary)] ${
        presentationMode ? 'presentation-scale' : ''
      }`}
    >
      {/* Collapsible Left Navigation Sidebar (hidden in Presentation Mode) */}
      {!presentationMode && (
        <aside
          className={`flex shrink-0 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)] transition-all duration-200 ${
            sidebarCollapsed ? 'w-16' : 'w-60'
          }`}
        >
          <div>
            {/* Brand Mark */}
            <div className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-3.5">
              {!sidebarCollapsed && (
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded border border-[var(--accent-primary)] bg-[rgba(56,189,248,0.12)]">
                    <Layers className="h-4 w-4 text-[var(--accent-primary)]" />
                  </div>
                  <div>
                    <div className="text-sm font-bold tracking-tight">TRELLIS</div>
                    <div className="text-[10px] text-[var(--text-muted)]">R=1/2, K=3 Lab</div>
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                className="rounded p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                aria-label="Toggle sidebar"
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>
            </div>

            {/* Navigation Links */}
            <nav className="space-y-1 p-2.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    title={item.label}
                    className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'border border-[rgba(56,189,248,0.35)] bg-[rgba(56,189,248,0.12)] text-[var(--accent-primary)]'
                        : 'border border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Academic Footer */}
          {!sidebarCollapsed && (
            <div className="border-t border-[var(--border-subtle)] p-3 text-[11px] text-[var(--text-muted)]">
              <div className="font-semibold text-[var(--text-secondary)]">RVCE Bengaluru · ECE-C</div>
              <div className="mt-1 space-y-0.5 font-mono-tech text-[10px]">
                <div>Rohan J Cherian · 1RV24EC169</div>
                <div>Nesara · 1RV24EC133</div>
                <div>Saketh · 1RV24EC181</div>
              </div>
            </div>
          )}
        </aside>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Compact Header */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4">
          <div className="flex min-w-0 items-center gap-3">
            <h1 className="truncate text-sm font-semibold text-[var(--text-primary)]">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </h1>
            <span className="hidden rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono-tech text-[11px] text-[var(--text-secondary)] sm:inline-block">
              Rate 1/2 · K=3 · (7,5)₈ · BPSK
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Engine Status Indicator */}
            <span className="hidden items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] md:inline-flex">
              <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
              Engine Ready
            </span>

            {/* Learning vs Engineering Mode */}
            <div className="flex rounded-md border border-[var(--border-subtle)] bg-[var(--bg-main)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('learning')}
                className={`inline-flex items-center gap-1 rounded px-2 py-1 ${
                  viewMode === 'learning'
                    ? 'bg-[var(--bg-elevated)] font-semibold text-[var(--accent-primary)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Learning</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('engineering')}
                className={`inline-flex items-center gap-1 rounded px-2 py-1 ${
                  viewMode === 'engineering'
                    ? 'bg-[var(--bg-elevated)] font-semibold text-[var(--accent-secondary)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <Wrench className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Engineering</span>
              </button>
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Presentation Mode Toggle */}
            <button
              type="button"
              onClick={() => {
                const next = !presentationMode;
                setPresentationMode(next);
                if (next && scenarios.length > 0) {
                  applyScenario(activeScenarioIdx);
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                presentationMode
                  ? 'bg-[var(--error)] text-white'
                  : 'border border-[var(--accent-primary)] bg-[rgba(56,189,248,0.12)] text-[var(--accent-primary)] hover:bg-[rgba(56,189,248,0.2)]'
              }`}
            >
              {presentationMode ? <X className="h-3.5 w-3.5" /> : <Presentation className="h-3.5 w-3.5" />}
              <span>{presentationMode ? 'Exit Present' : 'Present'}</span>
            </button>
          </div>
        </header>

        {/* Presentation Demonstration Bar */}
        {presentationMode && (
          <div className="border-b border-[var(--accent-primary)] bg-[rgba(56,189,248,0.08)] px-4 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {scenarios.map((sc, idx) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => applyScenario(idx)}
                    className={`rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
                      idx === activeScenarioIdx
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[#09090B] font-semibold'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {sc.number}. {sc.short_label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activeScenarioIdx <= 0}
                  onClick={() => applyScenario(activeScenarioIdx - 1)}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1 text-xs disabled:opacity-40"
                >
                  ← Prev Scenario
                </button>
                <button
                  type="button"
                  disabled={activeScenarioIdx >= scenarios.length - 1}
                  onClick={() => applyScenario(activeScenarioIdx + 1)}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1 text-xs disabled:opacity-40"
                >
                  Next Scenario →
                </button>
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="h-3 w-3" /> Reset Demo
                </button>
              </div>
            </div>

            {currentScenario && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span>
                  <strong className="text-[var(--accent-primary)]">{currentScenario.title}:</strong>{' '}
                  {currentScenario.objective}
                </span>
                <span className="text-[var(--success)]">{currentScenario.takeaway}</span>
              </div>
            )}
          </div>
        )}

        {/* Error Alert if Backend Unreachable */}
        {apiError && (
          <div className="border-b border-[var(--error)] bg-[rgba(248,113,113,0.12)] px-4 py-2 text-xs text-[var(--error)]">
            {apiError}
          </div>
        )}

        {/* Main Scrollable Viewport */}
        <main className="flex-1 overflow-y-auto p-4 md:p-5">
          {activeTab === 'overview' && (
            <TabOverview
              sim={sim}
              systemInfo={systemInfo}
              viewMode={viewMode}
              loading={loadingSim}
              bitsInput={bitsInput}
              ebN0Db={ebN0Db}
              noiseMode={noiseMode}
              seed={seed}
              onChangeBits={setBitsInput}
              onChangeEbN0={setEbN0Db}
              onChangeNoiseMode={setNoiseMode}
              onChangeSeed={setSeed}
              onRunSimulation={handleRunSimulation}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'encoder' && (
            <TabEncoder
              initialEncode={sim?.encoder ?? null}
              viewMode={viewMode}
              onEncodeBits={(bits) => api.encode(bits, true)}
            />
          )}

          {activeTab === 'channel' && (
            <TabChannel
              sim={sim}
              theme={theme}
              viewMode={viewMode}
              loading={loadingSim}
              ebN0Db={ebN0Db}
              numBits={numRandomBits}
              seed={seed}
              noiseMode={noiseMode}
              manualErrorIndices={manualErrorIndices}
              onChangeEbN0={setEbN0Db}
              onChangeNumBits={setNumRandomBits}
              onChangeSeed={setSeed}
              onChangeNoiseMode={setNoiseMode}
              onToggleManualError={handleToggleManualError}
              onClearManualErrors={() => {
                setManualErrorIndices([]);
                void handleRunChannel({ manualIdx: [] });
              }}
              onRunChannel={handleRunChannel}
            />
          )}

          {activeTab === 'viterbi' && (
            <TabViterbi
              sim={sim}
              viewMode={viewMode}
              onDecodeCustom={(rx) => api.decode(rx, true)}
            />
          )}

          {activeTab === 'performance' && (
            <TabPerformance
              berData={berData}
              matlabBerData={matlabBerData}
              theme={theme}
              viewMode={viewMode}
              loading={loadingBer}
              onRunCustomBer={async (params) => {
                setLoadingBer(true);
                try {
                  const res = await api.runBerSimulate(params);
                  setBerData(res);
                } finally {
                  setLoadingBer(false);
                }
              }}
              onResetSavedBer={async () => {
                setLoadingBer(true);
                try {
                  const res = await api.getBerResults();
                  setBerData(res);
                } finally {
                  setLoadingBer(false);
                }
              }}
            />
          )}

          {activeTab === 'validation' && (
            <TabValidation
              report={validationReport}
              loading={loadingVal}
              onRefresh={async () => {
                setLoadingVal(true);
                try {
                  const res = await api.getValidation();
                  setValidationReport(res);
                } finally {
                  setLoadingVal(false);
                }
              }}
            />
          )}

          {activeTab === 'learn' && <TabLearn />}
        </main>
      </div>
    </div>
  );
}

export default App;
