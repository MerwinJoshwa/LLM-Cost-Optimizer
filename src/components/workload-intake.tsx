"use client";

import { useState } from "react";
import { Sparkles, CheckCircle2, AlertTriangle, HelpCircle } from "lucide-react";
import type { Provider, Workload } from "../types/workload";
import type { WorkloadExtraction } from "../lib/ai/workload-extraction-schema";
import { MODEL_PRICING } from "../data/model-pricing";
import { findModelPricing } from "../lib/pricing";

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
  | "batchEligible";

const fieldLabels: Record<EditableField, string> = {
  name: "Workload name",
  provider: "Provider",
  model: "Model",
  monthlyInputTokens: "Monthly input tokens",
  monthlyOutputTokens: "Monthly output tokens",
  requestsPerMonth: "Monthly requests",
  cachingEligible: "Caching eligibility",
  batchEligible: "Batch eligibility",
};

export default function WorkloadIntake({ onAddWorkload }: Props) {
  const [description, setDescription] = useState("");
  const [data, setData] = useState<WorkloadExtraction | null>(null);
  const [editedFields, setEditedFields] = useState<Set<EditableField>>(
    new Set()
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState<string>("");

  const providerModels = data?.provider
    ? MODEL_PRICING.filter((m) => m.provider === data.provider)
    : MODEL_PRICING;

  function updateField<K extends EditableField>(
    field: K,
    value: WorkloadExtraction[K]
  ) {
    setData((current) =>
      current ? { ...current, [field]: value } : current
    );
    setEditedFields((prev) => {
      const next = new Set(prev);
      next.add(field);
      return next;
    });
  }

  async function analyzeWorkload() {
    if (!description.trim()) {
      setError("Describe your AI workload first.");
      return;
    }

    setLoading(true);
    setError("");
    setData(null);
    setEditedFields(new Set());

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

      setData(result.data);
      setIdempotencyKey("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Extraction failed. You can enter workload values manually."
      );
    } finally {
      setLoading(false);
    }
  }

  function addWorkload() {
    if (!data) return;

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
        "Complete all required fields (input tokens > 0, requests > 0) before adding this workload."
      );
      return;
    }

    const verifiedPricing = findModelPricing(provider as Provider, model);
    if (!verifiedPricing) {
      setError(
        `Verified pricing is unavailable for "${provider} / ${model}". Choose a supported model from the dropdown.`
      );
      return;
    }

    const workload: Workload = {
      id: crypto.randomUUID(),
      name,
      provider,
      model: verifiedPricing.model,
      monthlyInputTokens: data.monthlyInputTokens,
      monthlyOutputTokens: data.monthlyOutputTokens,
      requestsPerMonth: data.requestsPerMonth,
      cachingEligible: data.cachingEligible,
      batchEligible: data.batchEligible,
      source: editedFields.size > 0 ? "ai-edited" : "ai-extracted",
    };

    onAddWorkload(workload);

    setDescription("");
    setData(null);
    setEditedFields(new Set());
    setError("");
  }

  function renderFieldStatus(field: EditableField) {
    if (editedFields.has(field)) {
      return (
        <span className="inline-flex items-center gap-1 rounded bg-[#e7f3f5] px-1.5 py-0.5 text-[11px] font-medium text-[#0f5c6e]">
          <CheckCircle2 className="h-3 w-3" />
          User edited
        </span>
      );
    }
    if (data?.missingFields.includes(field)) {
      return (
        <span className="inline-flex items-center gap-1 rounded bg-[#f3f1ec] px-1.5 py-0.5 text-[11px] font-medium text-[#464e56]">
          <HelpCircle className="h-3 w-3" />
          Missing — enter value
        </span>
      );
    }
    if (data?.inferredFields.includes(field)) {
      return (
        <span className="inline-flex items-center gap-1 rounded bg-[#fef9e7] px-1.5 py-0.5 text-[11px] font-medium text-[#854d0e]">
          <AlertTriangle className="h-3 w-3" />
          AI inferred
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
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#0f5c6e]" />
            <h2 className="text-lg font-semibold text-[#14171a]">
              AI-Assisted Workload Extraction
            </h2>
          </div>
          <p className="mt-1 text-sm text-[#464e56]">
            Describe your LLM workload in plain English. Gemini extracts
            structured fields only — all costs and savings are calculated
            deterministically in TypeScript.
          </p>
        </div>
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
          placeholder='Example: "We use GPT-4.1 for customer support. We process 40 million input tokens and 10 million output tokens every month across 20,000 requests. System prompts are static so caching applies, but responses must be real-time."'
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
                  "We use GPT-4.1 for customer support. We process approximately 2 million input tokens and 500,000 output tokens every month, with 20,000 requests."
                )
              }
              className="font-medium text-[#0f5c6e] underline-offset-2 hover:underline"
            >
              Insert example prompt
            </button>
          </div>

          <button
            type="button"
            onClick={analyzeWorkload}
            disabled={loading || !description.trim()}
            className="rounded-md bg-[#0f5c6e] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0b4755] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Extracting fields..." : "Extract workload"}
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

      {data && (
        <div className="space-y-5 border-t border-[#e4e1d8] pt-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#14171a]">
                Review & edit extracted fields
              </h3>
              <p className="mt-0.5 text-xs text-[#464e56]">
                Verify AI-inferred values and complete any missing fields before
                running cost optimization.
              </p>
            </div>
          </div>

          {(data.inferredFields.length > 0 || data.missingFields.length > 0) && (
            <div className="grid gap-2 sm:grid-cols-2">
              {data.inferredFields.length > 0 && (
                <div className="rounded-md border border-[#f3dc96] bg-[#fef9e7] p-3 text-xs text-[#854d0e]">
                  <strong>AI inferred:</strong>{" "}
                  {data.inferredFields
                    .map((f) => fieldLabels[f as EditableField] ?? f)
                    .join(", ")}
                </div>
              )}
              {data.missingFields.length > 0 && (
                <div className="rounded-md border border-[#e4e1d8] bg-[#f3f1ec] p-3 text-xs text-[#464e56]">
                  <strong>Missing (requires manual input):</strong>{" "}
                  {data.missingFields
                    .map((f) => fieldLabels[f as EditableField] ?? f)
                    .join(", ")}
                </div>
              )}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="extract-name"
                  className="text-xs font-medium text-[#14171a]"
                >
                  Workload name
                </label>
                {renderFieldStatus("name")}
              </div>
              <input
                id="extract-name"
                value={data.name ?? ""}
                onChange={(e) => updateField("name", e.target.value || null)}
                className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-2 text-sm text-[#14171a]"
                placeholder="Customer support assistant"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="extract-provider"
                  className="text-xs font-medium text-[#14171a]"
                >
                  Provider
                </label>
                {renderFieldStatus("provider")}
              </div>
              <select
                id="extract-provider"
                value={data.provider ?? ""}
                onChange={(e) => {
                  const nextProvider = (e.target.value || null) as WorkloadExtraction["provider"];
                  updateField("provider", nextProvider);
                  if (nextProvider) {
                    const first = MODEL_PRICING.find(
                      (m) => m.provider === nextProvider
                    );
                    if (first) {
                      updateField("model", first.model);
                    }
                  }
                }}
                className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-2 text-sm text-[#14171a]"
              >
                <option value="">Select provider</option>
                <option value="OpenAI">OpenAI</option>
                <option value="Anthropic">Anthropic</option>
                <option value="Google">Google</option>
              </select>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="extract-model"
                  className="text-xs font-medium text-[#14171a]"
                >
                  Model (verified catalog)
                </label>
                {renderFieldStatus("model")}
              </div>
              <select
                id="extract-model"
                value={
                  data.provider && data.model
                    ? (findModelPricing(data.provider, data.model)?.model ??
                      data.model)
                    : (data.model ?? "")
                }
                onChange={(e) => updateField("model", e.target.value || null)}
                className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-2 text-sm text-[#14171a]"
              >
                <option value="">Select verified model</option>
                {providerModels.map((m) => (
                  <option key={`${m.provider}-${m.model}`} value={m.model}>
                    {m.displayName ?? m.model} (${m.inputPricePerMillion}/M in, $
                    {m.outputPricePerMillion}/M out)
                  </option>
                ))}
                {data.model &&
                  !providerModels.some(
                    (m) => m.model.toLowerCase() === data.model?.toLowerCase()
                  ) && (
                    <option value={data.model}>
                      {data.model} (unverified — select supported model)
                    </option>
                  )}
              </select>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="extract-requests"
                  className="text-xs font-medium text-[#14171a]"
                >
                  Monthly requests
                </label>
                {renderFieldStatus("requestsPerMonth")}
              </div>
              <input
                id="extract-requests"
                type="number"
                min="1"
                value={data.requestsPerMonth ?? ""}
                onChange={(e) =>
                  updateField(
                    "requestsPerMonth",
                    e.target.value === "" ? null : Number(e.target.value)
                  )
                }
                className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-2 text-sm tabular-nums text-[#14171a]"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="extract-input-tokens"
                  className="text-xs font-medium text-[#14171a]"
                >
                  Monthly input tokens
                </label>
                {renderFieldStatus("monthlyInputTokens")}
              </div>
              <input
                id="extract-input-tokens"
                type="number"
                min="1"
                value={data.monthlyInputTokens ?? ""}
                onChange={(e) =>
                  updateField(
                    "monthlyInputTokens",
                    e.target.value === "" ? null : Number(e.target.value)
                  )
                }
                className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-2 text-sm tabular-nums text-[#14171a]"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="extract-output-tokens"
                  className="text-xs font-medium text-[#14171a]"
                >
                  Monthly output tokens
                </label>
                {renderFieldStatus("monthlyOutputTokens")}
              </div>
              <input
                id="extract-output-tokens"
                type="number"
                min="0"
                value={data.monthlyOutputTokens ?? ""}
                onChange={(e) =>
                  updateField(
                    "monthlyOutputTokens",
                    e.target.value === "" ? null : Number(e.target.value)
                  )
                }
                className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-2 text-sm tabular-nums text-[#14171a]"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="extract-caching"
                  className="text-xs font-medium text-[#14171a]"
                >
                  Caching eligibility
                </label>
                {renderFieldStatus("cachingEligible")}
              </div>
              <select
                id="extract-caching"
                value={
                  data.cachingEligible === null
                    ? ""
                    : String(data.cachingEligible)
                }
                onChange={(e) =>
                  updateField(
                    "cachingEligible",
                    e.target.value === "" ? null : e.target.value === "true"
                  )
                }
                className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-2 text-sm text-[#14171a]"
              >
                <option value="">Choose manually</option>
                <option value="true">Yes — repeats system prompt/prefix</option>
                <option value="false">No — unique prompts</option>
              </select>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="extract-batch"
                  className="text-xs font-medium text-[#14171a]"
                >
                  Batch eligibility
                </label>
                {renderFieldStatus("batchEligible")}
              </div>
              <select
                id="extract-batch"
                value={
                  data.batchEligible === null ? "" : String(data.batchEligible)
                }
                onChange={(e) =>
                  updateField(
                    "batchEligible",
                    e.target.value === "" ? null : e.target.value === "true"
                  )
                }
                className="w-full rounded-md border border-[#cfcbc0] bg-white px-3 py-2 text-sm text-[#14171a]"
              >
                <option value="">Choose manually</option>
                <option value="true">Yes — tolerates up to 24h async</option>
                <option value="false">No — requires real-time response</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={addWorkload}
            className="w-full rounded-md bg-[#0f5c6e] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0b4755]"
          >
            Add verified workload to analysis
          </button>
        </div>
      )}
    </section>
  );
}
