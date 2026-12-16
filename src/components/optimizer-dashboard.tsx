"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, Pencil, Database, Sparkles, SlidersHorizontal } from "lucide-react";
import type { Workload, Provider } from "../types/workload";
import { MODEL_PRICING } from "../data/model-pricing";
import { calculateCostBreakdowns } from "../lib/cost-engine";
import { optimizePortfolio } from "../lib/optimization/engine";
import { workloadSchema } from "../lib/workload-validation";
import {
  SAMPLE_PRESET_WORKLOADS,
  loadStoredSessionId,
  loadStoredWorkloads,
  saveStoredSessionId,
  saveStoredWorkloads,
} from "../lib/workloads-storage";
import { formatExactNumber, formatUsd, formatUsdPerRequest } from "../lib/format";
import WorkloadIntake from "./workload-intake";
import StrategyWorkbench from "./optimization/strategy-workbench";

const emptyForm = {
  name: "",
  provider: "OpenAI" as Provider,
  model: "gpt-4.1",
  monthlyInputTokens: "2000000",
  monthlyOutputTokens: "500000",
  requestsPerMonth: "20000",
  cachingEligible: false,
  batchEligible: false,
};

export default function OptimizerDashboard() {
  const [workloads, setWorkloads] = useState<Workload[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [dbPersisted, setDbPersisted] = useState<boolean>(false);
  const [intakeMode, setIntakeMode] = useState<"ai" | "manual">("ai");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    const existingSession = loadStoredSessionId();

    Promise.resolve().then(() => {
      if (!active) return;
      const stored = loadStoredWorkloads();
      setWorkloads(stored);
      setSessionId(existingSession);
      setLoaded(true);

      if (stored.length === 0 && existingSession) {
        fetch(`/api/sessions/${existingSession}`)
          .then((res) => (res.ok ? res.json() : null))
          .then((json) => {
            if (active && json?.data?.workloads?.length) {
              setWorkloads(json.data.workloads);
              setDbPersisted(true);
            }
          })
          .catch(() => undefined);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    saveStoredWorkloads(workloads);

    if (workloads.length === 0) {
      return;
    }

    const controller = new AbortController();
    fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, workloads }),
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.sessionId) {
          setSessionId(json.sessionId);
          saveStoredSessionId(json.sessionId);
        }
        setDbPersisted(Boolean(json?.persisted));
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, [workloads, loaded, sessionId]);

  const availableModels = useMemo(
    () => MODEL_PRICING.filter((item) => item.provider === form.provider),
    [form.provider]
  );

  const breakdowns = useMemo(() => {
    try {
      return calculateCostBreakdowns(workloads);
    } catch {
      return [];
    }
  }, [workloads]);

  const optimization = useMemo(() => {
    try {
      return optimizePortfolio(workloads);
    } catch {
      return null;
    }
  }, [workloads]);

  function updateForm(field: string, value: string | boolean) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function handleProviderChange(provider: Provider) {
    const firstModel = MODEL_PRICING.find(
      (item) => item.provider === provider
    );

    setForm((previous) => ({
      ...previous,
      provider,
      model: firstModel?.model ?? "",
    }));
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setError("");
  }

  function handleAddFromIntake(workload: Workload) {
    setWorkloads((previous) => [...previous, workload]);
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventName: "workload_analysis_completed",
        sessionId,
      }),
    }).catch(() => undefined);
  }

  function handleUpdateWorkload(id: string, patch: Partial<Workload>) {
    setWorkloads((previous) =>
      previous.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const result = workloadSchema.safeParse({
      name: form.name,
      provider: form.provider,
      model: form.model,
      monthlyInputTokens: Number(form.monthlyInputTokens),
      monthlyOutputTokens: Number(form.monthlyOutputTokens),
      requestsPerMonth: Number(form.requestsPerMonth),
      cachingEligible: form.cachingEligible,
      batchEligible: form.batchEligible,
    });

    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Invalid workload.");
      return;
    }

    const existing = editingId
      ? workloads.find((w) => w.id === editingId)
      : undefined;

    const workload: Workload = {
      ...existing,
      id: editingId ?? crypto.randomUUID(),
      ...result.data,
      source: "manual",
    };

    if (editingId) {
      setWorkloads((previous) =>
        previous.map((item) => (item.id === editingId ? workload : item))
      );
    } else {
      setWorkloads((previous) => [...previous, workload]);
    }

    resetForm();
  }

  function handleEdit(workload: Workload) {
    setEditingId(workload.id);
    setIntakeMode("manual");
    setForm({
      name: workload.name,
      provider: workload.provider,
      model: workload.model,
      monthlyInputTokens: String(workload.monthlyInputTokens),
      monthlyOutputTokens: String(workload.monthlyOutputTokens),
      requestsPerMonth: String(workload.requestsPerMonth),
      cachingEligible: workload.cachingEligible,
      batchEligible: workload.batchEligible,
    });

    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleDelete(id: string) {
    setWorkloads((previous) => previous.filter((item) => item.id !== id));
    if (editingId === id) resetForm();
  }

  function handleLoadSampleWorkloads() {
    setWorkloads(
      SAMPLE_PRESET_WORKLOADS.map((w) => ({
        ...w,
        id: crypto.randomUUID(),
      }))
    );
  }

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e4e1d8] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0f5c6e]">
            Workload Intake & Optimization
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#14171a] sm:text-3xl">
            Analyze Your LLM Spending
          </h1>
          <p className="mt-1 text-sm text-[#464e56]">
            No account required. Describe a workload in plain English or enter
            parameters manually to run deterministic FinOps optimization.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className="inline-flex items-center gap-1.5 rounded-md border border-[#e4e1d8] bg-white px-3 py-1.5 text-xs text-[#464e56]"
            title="Persistence status"
          >
            <Database className="h-3.5 w-3.5 text-[#0f5c6e]" />
            {dbPersisted && workloads.length > 0
              ? "Synced to PostgreSQL"
              : "Browser session active"}
          </span>

          {workloads.length === 0 && (
            <button
              type="button"
              onClick={handleLoadSampleWorkloads}
              className="rounded-md border border-[#cfcbc0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#14171a] hover:bg-[#f3f1ec]"
            >
              Load example workloads (demo data)
            </button>
          )}
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="space-y-4">
        <div
          role="tablist"
          aria-label="Workload entry mode"
          className="inline-flex rounded-md border border-[#cfcbc0] bg-[#f3f1ec] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={intakeMode === "ai"}
            onClick={() => setIntakeMode("ai")}
            className={`inline-flex items-center gap-1.5 rounded px-3.5 py-1.5 text-sm font-medium transition-colors ${
              intakeMode === "ai"
                ? "bg-white text-[#14171a] shadow-xs"
                : "text-[#464e56] hover:text-[#14171a]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#0f5c6e]" />
            AI-assisted extraction
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={intakeMode === "manual"}
            onClick={() => setIntakeMode("manual")}
            className={`inline-flex items-center gap-1.5 rounded px-3.5 py-1.5 text-sm font-medium transition-colors ${
              intakeMode === "manual"
                ? "bg-white text-[#14171a] shadow-xs"
                : "text-[#464e56] hover:text-[#14171a]"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#0f5c6e]" />
            {editingId ? "Edit workload" : "Manual entry"}
          </button>
        </div>

        {intakeMode === "ai" ? (
          <WorkloadIntake onAddWorkload={handleAddFromIntake} />
        ) : (
          <section className="rounded-lg border border-[#e4e1d8] bg-white p-5">
            <h2 className="mb-4 text-lg font-semibold text-[#14171a]">
              {editingId ? "Edit workload" : "Manual Workload Entry"}
            </h2>

            <form
              onSubmit={handleSubmit}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              <label className="space-y-1.5">
                <span className="block text-xs font-medium text-[#14171a]">
                  Workload name
                </span>
                <input
                  className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-2 text-sm text-[#14171a]"
                  placeholder="Customer support assistant"
                  value={form.name}
                  onChange={(e) => updateForm("name", e.target.value)}
                />
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-medium text-[#14171a]">
                  Provider
                </span>
                <select
                  className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-2 text-sm text-[#14171a]"
                  value={form.provider}
                  onChange={(e) =>
                    handleProviderChange(e.target.value as Provider)
                  }
                >
                  <option value="OpenAI">OpenAI</option>
                  <option value="Anthropic">Anthropic</option>
                  <option value="Google">Google</option>
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-medium text-[#14171a]">
                  Model (verified pricing)
                </span>
                <select
                  className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-2 text-sm text-[#14171a]"
                  value={form.model}
                  onChange={(e) => updateForm("model", e.target.value)}
                >
                  {availableModels.map((item) => (
                    <option key={item.model} value={item.model}>
                      {item.displayName ?? item.model} ($
                      {item.inputPricePerMillion}/M in, $
                      {item.outputPricePerMillion}/M out)
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-medium text-[#14171a]">
                  Monthly input tokens
                </span>
                <input
                  type="number"
                  min="1"
                  className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-2 text-sm tabular-nums text-[#14171a]"
                  value={form.monthlyInputTokens}
                  onChange={(e) =>
                    updateForm("monthlyInputTokens", e.target.value)
                  }
                />
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-medium text-[#14171a]">
                  Monthly output tokens
                </span>
                <input
                  type="number"
                  min="0"
                  className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-2 text-sm tabular-nums text-[#14171a]"
                  value={form.monthlyOutputTokens}
                  onChange={(e) =>
                    updateForm("monthlyOutputTokens", e.target.value)
                  }
                />
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-medium text-[#14171a]">
                  Requests per month
                </span>
                <input
                  type="number"
                  min="1"
                  className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-2 text-sm tabular-nums text-[#14171a]"
                  value={form.requestsPerMonth}
                  onChange={(e) =>
                    updateForm("requestsPerMonth", e.target.value)
                  }
                />
              </label>

              <div className="flex flex-wrap items-center gap-6 sm:col-span-2 lg:col-span-3">
                <label className="flex items-center gap-2 text-sm text-[#14171a]">
                  <input
                    type="checkbox"
                    checked={form.cachingEligible}
                    onChange={(e) =>
                      updateForm("cachingEligible", e.target.checked)
                    }
                    className="h-4 w-4 accent-[#0f5c6e]"
                  />
                  Caching eligible (repeats system prompt or document prefix)
                </label>

                <label className="flex items-center gap-2 text-sm text-[#14171a]">
                  <input
                    type="checkbox"
                    checked={form.batchEligible}
                    onChange={(e) =>
                      updateForm("batchEligible", e.target.checked)
                    }
                    className="h-4 w-4 accent-[#0f5c6e]"
                  />
                  Batch eligible (tolerates up to 24h async turnaround)
                </label>
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-sm text-red-700 sm:col-span-2 lg:col-span-3"
                >
                  {error}
                </p>
              )}

              <div className="flex flex-wrap gap-3 sm:col-span-2 lg:col-span-3">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#0f5c6e] px-4 py-2 text-sm font-medium text-white hover:bg-[#0b4755]"
                >
                  <Plus className="h-4 w-4" />
                  {editingId ? "Save changes" : "Add workload"}
                </button>

                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-md border border-[#cfcbc0] bg-white px-4 py-2 text-sm font-medium text-[#14171a] hover:bg-[#f3f1ec]"
                  >
                    Cancel editing
                  </button>
                )}
              </div>
            </form>
          </section>
        )}
      </div>

      {/* Registered Workloads Table */}
      <section className="rounded-lg border border-[#e4e1d8] bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-[#14171a]">
              Registered Workloads ({workloads.length})
            </h2>
            <p className="text-xs text-[#656e78]">
              Deterministic baseline cost computed from verified provider token
              pricing
            </p>
          </div>
          {workloads.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setWorkloads([]);
                resetForm();
              }}
              className="text-xs font-medium text-[#656e78] hover:text-red-700"
            >
              Clear all workloads
            </button>
          )}
        </div>

        {workloads.length === 0 ? (
          <div className="rounded-md border border-dashed border-[#cfcbc0] bg-[#faf9f6] p-8 text-center">
            <p className="text-sm font-medium text-[#14171a]">
              No workloads registered yet
            </p>
            <p className="mt-1 text-xs text-[#656e78]">
              Describe your AI usage above, switch to Manual Entry, or load
              example SaaS workloads to inspect the optimization engine.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#e4e1d8] text-xs text-[#656e78]">
                  <th className="py-2.5 pr-3 font-medium">Workload</th>
                  <th className="py-2.5 px-3 font-medium">Provider / Model</th>
                  <th className="py-2.5 px-3 font-medium text-right">
                    Tokens (In / Out)
                  </th>
                  <th className="py-2.5 px-3 font-medium text-right">
                    Input Cost
                  </th>
                  <th className="py-2.5 px-3 font-medium text-right">
                    Output Cost
                  </th>
                  <th className="py-2.5 px-3 font-medium text-right">
                    Avg / Req
                  </th>
                  <th className="py-2.5 px-3 font-medium text-right">
                    Baseline / Mo
                  </th>
                  <th className="py-2.5 pl-3 font-medium text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f3f1ec] tabular-nums">
                {breakdowns.map((item) => {
                  const workload = workloads.find(
                    (entry) => entry.id === item.workloadId
                  );
                  if (!workload) return null;

                  return (
                    <tr key={item.workloadId} className="hover:bg-[#faf9f6]">
                      <td className="py-3 pr-3 font-medium text-[#14171a]">
                        <div>{item.workloadName}</div>
                        <div className="mt-0.5 flex flex-wrap gap-1.5 text-[11px] font-normal text-[#656e78]">
                          {workload.cachingEligible && (
                            <span className="rounded bg-[#f3f1ec] px-1.5 py-0.5">
                              Cacheable
                            </span>
                          )}
                          {workload.batchEligible && (
                            <span className="rounded bg-[#f3f1ec] px-1.5 py-0.5">
                              Batchable
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-[#464e56]">
                        <div>{workload.provider}</div>
                        <div className="font-mono text-xs text-[#656e78]">
                          {workload.model}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right text-xs text-[#464e56]">
                        <div>{formatExactNumber(workload.monthlyInputTokens)}</div>
                        <div>{formatExactNumber(workload.monthlyOutputTokens)}</div>
                      </td>
                      <td className="py-3 px-3 text-right text-[#464e56]">
                        {formatUsd(item.inputCost)}
                      </td>
                      <td className="py-3 px-3 text-right text-[#464e56]">
                        {formatUsd(item.outputCost)}
                      </td>
                      <td className="py-3 px-3 text-right text-xs text-[#656e78]">
                        {formatUsdPerRequest(item.averageCostPerRequest)}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-[#14171a]">
                        {formatUsd(item.totalCost)}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleEdit(workload)}
                            aria-label={`Edit ${workload.name}`}
                            className="rounded p-1.5 text-[#464e56] hover:bg-[#f3f1ec] hover:text-[#0f5c6e]"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(workload.id)}
                            aria-label={`Delete ${workload.name}`}
                            className="rounded p-1.5 text-[#464e56] hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Deterministic Optimization Workbench */}
      {optimization && (
        <StrategyWorkbench
          workloads={workloads}
          optimization={optimization}
          sessionId={sessionId}
          onUpdateWorkload={handleUpdateWorkload}
        />
      )}
    </main>
  );
}
