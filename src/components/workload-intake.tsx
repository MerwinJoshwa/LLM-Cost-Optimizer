"use client";

import { useState } from "react";
import { Sparkles, CheckCircle2, AlertTriangle, HelpCircle, Trash2 } from "lucide-react";
import type {
  Provider,
  QualityRequirement,
  TaskType,
  Workload,
} from "../types/workload";
import type { WorkloadExtraction } from "../lib/ai/workload-extraction-schema";
import { MODEL_PRICING } from "../data/model-pricing";
import { findModelPricing, getAllProviders } from "../lib/pricing";

type Props = {
  onAddWorkload: (workload: Workload) => void;
};

type EditableField =
  | "name"
  | "provider"
  | "model"
  | "monthlyInputTokens"
  | "monthlyOutputTokens"
  | "requestsPerMonth"
  | "cachingEligible"
  | "batchEligible"
  | "taskType"
  | "qualityRequirement"
  | "cacheableInputShare"
  | "batchEligibleShare";

const fieldLabels: Record<EditableField, string> = {
  name: "Workload name",
  provider: "Provider",
  model: "Model",
  monthlyInputTokens: "Monthly input tokens",
  monthlyOutputTokens: "Monthly output tokens",
  requestsPerMonth: "Monthly requests",
  cachingEligible: "Caching eligibility",
  batchEligible: "Batch eligibility",
  taskType: "Task type",
  qualityRequirement: "Quality requirement",
  cacheableInputShare: "Repeated prefix share",
  batchEligibleShare: "24h batch share",
};

export default function WorkloadIntake({ onAddWorkload }: Props) {
  const [description, setDescription] = useState("");
  const [items, setItems] = useState<WorkloadExtraction[]>([]);
  const [editedMap, setEditedMap] = useState<Record<number, Set<EditableField>>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState<string>("");

  const providers = getAllProviders();

  function updateItemField<K extends EditableField>(
    index: number,
    field: K,
    value: WorkloadExtraction[K]
  ) {
    setItems((current) =>
      current.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    );
    setEditedMap((prev) => {
      const next = new Set(prev[index] ?? []);
      next.add(field);
      return { ...prev, [index]: next };
    });
  }

  async function analyzeWorkload() {
    if (!description.trim()) {
      setError("Describe your AI workload first.");
      return;
    }

    setLoading(true);
    setError("");
    setItems([]);
    setEditedMap({});

    const key = idempotencyKey || crypto.randomUUID();
    setIdempotencyKey(key);

    try {
      fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventName: "workload_analysis_started" }),
      }).catch(() => undefined);

      const response = await fetch("/api/extract-workload", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-idempotency-key": key,
        },
        body: JSON.stringify({ description, idempotencyKey: key }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Workload extraction failed.");
      }

      const extractedList: WorkloadExtraction[] = Array.isArray(result.workloads)
        ? result.workloads
        : result.data
          ? [result.data]
          : [];

      setItems(extractedList);
      setIdempotencyKey("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Extraction failed. Use Manual Entry below as fallback."
      );
    } finally {
      setLoading(false);
    }
  }

  function addAllExtracted() {
    if (items.length === 0) return;

    const validated: Workload[] = [];

    for (let i = 0; i < items.length; i++) {
      const data = items[i];
      const name = data.name?.trim();
      const provider = data.provider;
      const model = data.model?.trim();

      if (
        !name ||
        !provider ||
        !model ||
        data.monthlyInputTokens === null ||
        data.monthlyInputTokens <= 0 ||
        data.monthlyOutputTokens === null ||
        data.monthlyOutputTokens < 0 ||
        data.requestsPerMonth === null ||
        data.requestsPerMonth <= 0 ||
        data.cachingEligible === null ||
        data.batchEligible === null
      ) {
        setError(
          `Complete all required fields on Workload Line #${i + 1} (input tokens > 0, requests > 0) before adding.`
        );
        return;
      }

      const verifiedPricing = findModelPricing(provider as Provider, model);
      if (!verifiedPricing) {
        setError(
          `Verified pricing is unavailable for "${provider} / ${model}" on Line #${i + 1}. Choose a supported model.`
        );
        return;
      }

      const editedCount = editedMap[i]?.size ?? 0;

      validated.push({
        id: crypto.randomUUID(),
        name,
        provider,
        model: verifiedPricing.model,
        monthlyInputTokens: data.monthlyInputTokens,
        monthlyOutputTokens: data.monthlyOutputTokens,
        requestsPerMonth: data.requestsPerMonth,
        cachingEligible: data.cachingEligible,
        batchEligible: data.batchEligible,
        taskType: (data.taskType ?? "chat") as TaskType,
        qualityRequirement: (data.qualityRequirement ??
          "good_enough") as QualityRequirement,
        cacheableInputShare: data.cacheableInputShare ?? undefined,
        batchEligibleShare: data.batchEligibleShare ?? undefined,
        source: editedCount > 0 ? "ai-edited" : "ai-extracted",
      });
    }

    for (const w of validated) {
      onAddWorkload(w);
    }

    setDescription("");
    setItems([]);
    setEditedMap({});
    setError("");
  }

  function renderFieldStatus(
    index: number,
    data: WorkloadExtraction,
    field: EditableField
  ) {
    if (editedMap[index]?.has(field)) {
      return (
        <span className="inline-flex items-center gap-1 rounded bg-[#e7f3f5] px-1.5 py-0.5 text-[11px] font-medium text-[#0f5c6e]">
          <CheckCircle2 className="h-3 w-3" />
          Edited
        </span>
      );
    }
    if (data.missingFields.includes(field)) {
      return (
        <span className="inline-flex items-center gap-1 rounded bg-[#f3f1ec] px-1.5 py-0.5 text-[11px] font-medium text-[#464e56]">
          <HelpCircle className="h-3 w-3" />
          Missing
        </span>
      );
    }
    if (data.inferredFields.includes(field)) {
      return (
        <span className="inline-flex items-center gap-1 rounded bg-[#fef9e7] px-1.5 py-0.5 text-[11px] font-medium text-[#854d0e]">
          <AlertTriangle className="h-3 w-3" />
          Inferred
        </span>
      );
    }
    return (
      <span className="inline-flex items-center rounded bg-[#ecf8f2] px-1.5 py-0.5 text-[11px] font-medium text-[#145a3a]">
        Extracted
      </span>
    );
  }

  return (
    <section className="space-y-5 rounded-lg border border-[#e4e1d8] bg-white p-5">
      <div>
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#0f5c6e]" />
          <h2 className="text-lg font-semibold text-[#14171a]">
            Plain-English Multi-Workload Intake
          </h2>
        </div>
        <p className="mt-1 text-sm text-[#464e56]">
          Describe one or multiple workloads in your own words. Gemini extracts
          structured parameters for your review before any deterministic cost
          calculation runs.
        </p>
      </div>

      <div className="space-y-3">
        <label
          htmlFor="workload-description"
          className="block text-sm font-medium text-[#14171a]"
        >
          Workload description
        </label>

        <textarea
          id="workload-description"
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
            setIdempotencyKey("");
          }}
          placeholder='Example: "We run a support bot on GPT-4.1, about 40k chats a month (1,500 input and 300 output tokens each) with a long repeated system prompt, and a nightly job that tags 200k tickets on Claude Sonnet."'
          rows={4}
          maxLength={4000}
          className="w-full rounded-md border border-[#cfcbc0] bg-[#faf9f6] p-3 text-sm text-[#14171a] placeholder:text-[#656e78] focus:border-[#0f5c6e] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f5c6e]/20"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs text-[#656e78]">
            <span className="tabular-nums">{description.length}/4,000 chars</span>
            <span>·</span>
            <button
              type="button"
              onClick={() =>
                setDescription(
                  "We run a customer support bot on GPT-4.1 with 40,000 chats a month averaging 1,500 input tokens (70% repeated system prompt) and 400 output tokens, plus a nightly batch job tagging 200,000 support tickets on Claude Sonnet 5.5 averaging 800 input tokens and 150 output tokens."
                )
              }
              className="font-medium text-[#0f5c6e] underline-offset-2 hover:underline"
            >
              Insert multi-line example
            </button>
          </div>

          <button
            type="button"
            onClick={analyzeWorkload}
            disabled={loading || !description.trim()}
            className="rounded-md bg-[#0f5c6e] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0b4755] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Extracting lines..." : "Extract workload lines"}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {items.length > 0 && (
        <div className="space-y-5 border-t border-[#e4e1d8] pt-5">
          <div>
            <h3 className="text-base font-semibold text-[#14171a]">
              Review {items.length} extracted workload line
              {items.length === 1 ? "" : "s"} before calculating
            </h3>
            <p className="mt-0.5 text-xs text-[#464e56]">
              Verify inferred values and complete missing fields before adding to
              the cost engine.
            </p>
          </div>

          {items.map((data, index) => {
            const providerModels = data.provider
              ? MODEL_PRICING.filter((m) => m.provider === data.provider)
              : MODEL_PRICING;

            return (
              <div
                key={index}
                className="space-y-4 rounded-md border border-[#cfcbc0] bg-[#faf9f6] p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-[#0f5c6e]">
                    Extracted Line #{index + 1}
                  </span>
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) => prev.filter((_, i) => i !== index))
                      }
                      className="inline-flex items-center gap-1 text-xs text-[#656e78] hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  )}
                </div>

                {(data.inferredFields.length > 0 ||
                  data.missingFields.length > 0) && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {data.inferredFields.length > 0 && (
                      <div className="rounded border border-[#f3dc96] bg-[#fef9e7] p-2.5 text-xs text-[#854d0e]">
                        <strong>Inferred:</strong>{" "}
                        {data.inferredFields
                          .map((f) => fieldLabels[f as EditableField] ?? f)
                          .join(", ")}
                      </div>
                    )}
                    {data.missingFields.length > 0 && (
                      <div className="rounded border border-[#e4e1d8] bg-white p-2.5 text-xs text-[#464e56]">
                        <strong>Missing:</strong>{" "}
                        {data.missingFields
                          .map((f) => fieldLabels[f as EditableField] ?? f)
                          .join(", ")}
                      </div>
                    )}
                  </div>
                )}

                <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-xs font-medium text-[#14171a]">
                        Workload name
                      </label>
                      {renderFieldStatus(index, data, "name")}
                    </div>
                    <input
                      value={data.name ?? ""}
                      onChange={(e) =>
                        updateItemField(index, "name", e.target.value || null)
                      }
                      className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-1.5 text-sm"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-xs font-medium text-[#14171a]">
                        Provider
                      </label>
                      {renderFieldStatus(index, data, "provider")}
                    </div>
                    <select
                      value={data.provider ?? ""}
                      onChange={(e) => {
                        const nextProvider = (e.target.value ||
                          null) as WorkloadExtraction["provider"];
                        updateItemField(index, "provider", nextProvider);
                        if (nextProvider) {
                          const first = MODEL_PRICING.find(
                            (m) => m.provider === nextProvider
                          );
                          if (first) {
                            updateItemField(index, "model", first.model);
                          }
                        }
                      }}
                      className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-1.5 text-sm"
                    >
                      <option value="">Select provider</option>
                      {providers.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-xs font-medium text-[#14171a]">
                        Model
                      </label>
                      {renderFieldStatus(index, data, "model")}
                    </div>
                    <select
                      value={
                        data.provider && data.model
                          ? (findModelPricing(data.provider, data.model)?.model ??
                            data.model)
                          : (data.model ?? "")
                      }
                      onChange={(e) =>
                        updateItemField(index, "model", e.target.value || null)
                      }
                      className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-1.5 text-sm"
                    >
                      <option value="">Select verified model</option>
                      {providerModels.map((m) => (
                        <option key={`${m.provider}-${m.model}`} value={m.model}>
                          {m.displayName ?? m.model} (${m.inputPricePerMillion}/$
                          {m.outputPricePerMillion})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-xs font-medium text-[#14171a]">
                        Task type
                      </label>
                      {renderFieldStatus(index, data, "taskType")}
                    </div>
                    <select
                      value={data.taskType ?? "chat"}
                      onChange={(e) =>
                        updateItemField(
                          index,
                          "taskType",
                          e.target.value as TaskType
                        )
                      }
                      className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-1.5 text-sm"
                    >
                      <option value="chat">Chat / Support</option>
                      <option value="classification_extraction">
                        Classification / Extraction
                      </option>
                      <option value="summarisation">Summarisation</option>
                      <option value="code_generation">Code generation</option>
                      <option value="rag_qa">RAG / Q&A</option>
                      <option value="agentic_multi_step">
                        Agentic / Multi-step
                      </option>
                    </select>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-xs font-medium text-[#14171a]">
                        Quality requirement
                      </label>
                      {renderFieldStatus(index, data, "qualityRequirement")}
                    </div>
                    <select
                      value={data.qualityRequirement ?? "good_enough"}
                      onChange={(e) =>
                        updateItemField(
                          index,
                          "qualityRequirement",
                          e.target.value as QualityRequirement
                        )
                      }
                      className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-1.5 text-sm"
                    >
                      <option value="must_stay_frontier">
                        Must stay frontier
                      </option>
                      <option value="good_enough">Good enough is fine</option>
                      <option value="cheapest_that_works">
                        Cheapest that works
                      </option>
                    </select>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-xs font-medium text-[#14171a]">
                        Requests / month
                      </label>
                      {renderFieldStatus(index, data, "requestsPerMonth")}
                    </div>
                    <input
                      type="number"
                      min="1"
                      value={data.requestsPerMonth ?? ""}
                      onChange={(e) =>
                        updateItemField(
                          index,
                          "requestsPerMonth",
                          e.target.value === "" ? null : Number(e.target.value)
                        )
                      }
                      className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-1.5 text-sm tabular-nums"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-xs font-medium text-[#14171a]">
                        Monthly input tokens
                      </label>
                      {renderFieldStatus(index, data, "monthlyInputTokens")}
                    </div>
                    <input
                      type="number"
                      min="1"
                      value={data.monthlyInputTokens ?? ""}
                      onChange={(e) =>
                        updateItemField(
                          index,
                          "monthlyInputTokens",
                          e.target.value === "" ? null : Number(e.target.value)
                        )
                      }
                      className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-1.5 text-sm tabular-nums"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-xs font-medium text-[#14171a]">
                        Monthly output tokens
                      </label>
                      {renderFieldStatus(index, data, "monthlyOutputTokens")}
                    </div>
                    <input
                      type="number"
                      min="0"
                      value={data.monthlyOutputTokens ?? ""}
                      onChange={(e) =>
                        updateItemField(
                          index,
                          "monthlyOutputTokens",
                          e.target.value === "" ? null : Number(e.target.value)
                        )
                      }
                      className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-1.5 text-sm tabular-nums"
                    />
                  </div>

                  <div className="flex flex-col justify-end gap-2">
                    <label className="flex items-center gap-2 text-xs text-[#14171a]">
                      <input
                        type="checkbox"
                        checked={Boolean(data.cachingEligible)}
                        onChange={(e) =>
                          updateItemField(
                            index,
                            "cachingEligible",
                            e.target.checked
                          )
                        }
                        className="accent-[#0f5c6e]"
                      />
                      Repeated prefix (caching)
                    </label>
                    <label className="flex items-center gap-2 text-xs text-[#14171a]">
                      <input
                        type="checkbox"
                        checked={Boolean(data.batchEligible)}
                        onChange={(e) =>
                          updateItemField(
                            index,
                            "batchEligible",
                            e.target.checked
                          )
                        }
                        className="accent-[#0f5c6e]"
                      />
                      24h async tolerance (batch)
                    </label>
                  </div>
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={addAllExtracted}
            className="w-full rounded-md bg-[#0f5c6e] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0b4755]"
          >
            Add {items.length} verified workload{items.length === 1 ? "" : "s"}{" "}
            to cost calculator
          </button>
        </div>
      )}
    </section>
  );
}
