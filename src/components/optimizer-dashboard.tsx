
"use client";

import { useEffect, useMemo, useState } from "react";
import type { Workload, Provider } from "../types/workload";
import { MODEL_PRICING } from "../data/model-pricing";
import {
  calculateCostBreakdowns,
  calculateTotalMonthlyCost,
} from "../lib/cost-engine";
import { workloadSchema } from "../lib/workload-validation";

const STORAGE_KEY = "meterline-workloads";

const emptyForm = {
  name: "",
  provider: "OpenAI" as Provider,
  model: "gpt-4.1",
  monthlyInputTokens: "1000000",
  monthlyOutputTokens: "500000",
  requestsPerMonth: "10000",
  cachingEligible: false,
  batchEligible: false,
};

export default function OptimizerDashboard() {
  const [workloads, setWorkloads] = useState<Workload[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved) {
        setWorkloads(JSON.parse(saved));
      }
    } catch {
      setError("Could not load saved workloads.");
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workloads));
    }
  }, [workloads, loaded]);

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

  const totalCost = useMemo(() => {
    try {
      return calculateTotalMonthlyCost(workloads);
    } catch {
      return 0;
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

    const workload: Workload = {
      id: editingId ?? crypto.randomUUID(),
      ...result.data,
    };

    if (editingId) {
      setWorkloads((previous) =>
        previous.map((item) =>
          item.id === editingId ? workload : item
        )
      );
    } else {
      setWorkloads((previous) => [...previous, workload]);
    }

    resetForm();
  }

  function handleEdit(workload: Workload) {
    setEditingId(workload.id);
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
    if (!window.confirm("Delete this workload?")) return;

    setWorkloads((previous) =>
      previous.filter((item) => item.id !== id)
    );

    if (editingId === id) resetForm();
  }

  function formatCurrency(value: number) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  }

  return (
    <main className="min-h-screen bg-slate-950 px-5 py-10 text-white">
      <div className="mx-auto max-w-6xl space-y-8">
        <header>
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
            Meterline
          </p>
          <h1 className="mt-2 text-3xl font-bold">
            LLM Cost Optimizer
          </h1>
          <p className="mt-2 text-slate-400">
            Manage workloads and understand your monthly AI spending.
          </p>
        </header>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-slate-400">Monthly spending</p>
            <p className="mt-3 text-3xl font-bold">
              {formatCurrency(totalCost)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-slate-400">Total workloads</p>
            <p className="mt-3 text-3xl font-bold">
              {workloads.length}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-slate-400">Average cost per workload</p>
            <p className="mt-3 text-3xl font-bold">
              {formatCurrency(
                workloads.length ? totalCost / workloads.length : 0
              )}
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="mb-5 text-xl font-semibold">
            {editingId ? "Edit workload" : "Add a workload"}
          </h2>

          <form onSubmit={handleSubmit} className="grid gap-5 sm:grid-cols-2">
            <label className="space-y-2">
              <span className="text-sm text-slate-300">Workload name</span>
              <input
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3"
                placeholder="Customer support assistant"
                value={form.name}
                onChange={(e) => updateForm("name", e.target.value)}
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm text-slate-300">Provider</span>
              <select
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3"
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

            <label className="space-y-2">
              <span className="text-sm text-slate-300">Model</span>
              <select
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3"
                value={form.model}
                onChange={(e) => updateForm("model", e.target.value)}
              >
                {availableModels.map((item) => (
                  <option key={item.model} value={item.model}>
                    {item.model}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-2">
              <span className="text-sm text-slate-300">Monthly input tokens</span>
              <input
                type="number"
                min="1"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3"
                value={form.monthlyInputTokens}
                onChange={(e) =>
                  updateForm("monthlyInputTokens", e.target.value)
                }
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm text-slate-300">Monthly output tokens</span>
              <input
                type="number"
                min="0"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3"
                value={form.monthlyOutputTokens}
                onChange={(e) =>
                  updateForm("monthlyOutputTokens", e.target.value)
                }
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm text-slate-300">Requests per month</span>
              <input
                type="number"
                min="1"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3"
                value={form.requestsPerMonth}
                onChange={(e) =>
                  updateForm("requestsPerMonth", e.target.value)
                }
              />
            </label>

            <div className="flex flex-wrap gap-6 sm:col-span-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.cachingEligible}
                  onChange={(e) =>
                    updateForm("cachingEligible", e.target.checked)
                  }
                />
                Caching eligible
              </label>

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.batchEligible}
                  onChange={(e) =>
                    updateForm("batchEligible", e.target.checked)
                  }
                />
                Batch eligible
              </label>
            </div>

            {error && (
              <p className="text-sm text-red-400 sm:col-span-2">
                {error}
              </p>
            )}

            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-5 py-3 font-semibold hover:bg-blue-500"
              >
                {editingId ? "Save changes" : "Add workload"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-slate-700 px-5 py-3"
                >
                  Cancel editing
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="mb-5 text-xl font-semibold">Your workloads</h2>

          {workloads.length === 0 ? (
            <p className="text-slate-400">
              No workloads yet. Add your first workload above.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="border-b border-slate-700 text-slate-400">
                  <tr>
                    <th className="p-3">Workload</th>
                    <th className="p-3">Provider / Model</th>
                    <th className="p-3">Input cost</th>
                    <th className="p-3">Output cost</th>
                    <th className="p-3">Monthly total</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {breakdowns.map((item) => {
                    const workload = workloads.find(
                      (entry) => entry.id === item.workloadId
                    );

                    if (!workload) return null;

                    return (
                      <tr
                        key={item.workloadId}
                        className="border-b border-slate-800"
                      >
                        <td className="p-3 font-medium">
                          {item.workloadName}
                        </td>
                        <td className="p-3 text-slate-400">
                          {workload.provider}
                          <br />
                          {workload.model}
                        </td>
                        <td className="p-3">
                          {formatCurrency(item.inputCost)}
                        </td>
                        <td className="p-3">
                          {formatCurrency(item.outputCost)}
                        </td>
                        <td className="p-3 font-semibold">
                          {formatCurrency(item.totalCost)}
                        </td>
                        <td className="p-3">
                          <div className="flex gap-3">
                            <button
                              onClick={() => handleEdit(workload)}
                              className="text-blue-400 hover:underline"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(workload.id)}
                              className="text-red-400 hover:underline"
                            >
                              Delete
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

        <p className="text-xs text-slate-500">
          Pricing currently uses development test fixtures. Replace these
          with verified provider pricing before presenting results as real
          estimates.
        </p>
      </div>
    </main>
  );
}