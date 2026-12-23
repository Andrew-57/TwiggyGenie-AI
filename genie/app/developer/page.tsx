"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { DashboardShell } from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import {
  AnimatedNumber,
  EASE_OUT,
  LivePulseDot,
  ProgressBar,
  StaggerGrid,
  StaggerItem,
} from "@/components/MotionPrimitives";

export default function DeveloperDashboardPage() {
  const [overview, setOverview] = useState<any>(null);
  const [sysHealth, setSysHealth] = useState<any>(null);
  const [evalData, setEvalData] = useState<any>(null);
  const [traces, setTraces] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [toolFilter, setToolFilter] = useState("");
  const [error, setError] = useState("");

  const loadTraces = (status = statusFilter, tool = toolFilter) => {
    const params = new URLSearchParams({ limit: "50" });
    if (status) params.set("status_filter", status);
    if (tool) params.set("tool_name", tool);
    apiFetch<{ traces: any[] }>(`/api/developer/traces?${params.toString()}`)
      .then((tr) => setTraces(tr.traces || []))
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    apiFetch("/api/developer/overview").then(setOverview).catch((e) => setError(e.message));
    apiFetch("/api/developer/health").then(setSysHealth).catch((e) => setError(e.message));
    apiFetch("/api/developer/evals").then(setEvalData).catch(() => {});
    loadTraces("", "");
  }, []);

  useEffect(() => {
    loadTraces(statusFilter, toolFilter);
  }, [statusFilter, toolFilter]);

  const toneFor = (st?: string) => (st === "healthy" ? "success" : st === "error" || st === "unreachable" ? "error" : "warning");

  return (
    <DashboardShell title="Developer AI Operations" subtitle="MCP tool execution traces, system health, and telemetry">
      <div className="space-y-8 max-w-6xl">
        {error && (
          <div role="alert" className="p-3 bg-error/10 border border-error/30 text-error rounded-xl text-xs font-semibold">
            {error}
          </div>
        )}

        {overview && (
          <StaggerGrid className="grid grid-cols-2 md:grid-cols-4 gap-4" stagger={0.06}>
            <StaggerItem>
              <div className="card-elevate bg-white border border-border rounded-2xl p-4 h-full">
                <div className="text-xs text-secondary-text">API / DB / MCP</div>
                {sysHealth ? (
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono font-bold uppercase text-primary">
                    <span className="inline-flex items-center gap-1.5">
                      <LivePulseDot tone={toneFor(sysHealth.api)} size="sm" />
                      {sysHealth.api}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <LivePulseDot tone={toneFor(sysHealth.database)} size="sm" />
                      {sysHealth.database}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <LivePulseDot tone={toneFor(sysHealth.mcp_server)} size="sm" />
                      {sysHealth.mcp_server}
                    </span>
                  </div>
                ) : (
                  <div className="text-sm font-mono font-bold text-primary mt-1.5 uppercase">{overview.api_status}</div>
                )}
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="card-elevate bg-white border border-border rounded-2xl p-4 h-full">
                <div className="text-xs text-secondary-text">MCP Tools</div>
                <div className="text-xl font-display font-bold text-primary-text mt-1">
                  <AnimatedNumber value={overview.mcp_tools_count} suffix=" / 8" />
                </div>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="card-elevate bg-white border border-border rounded-2xl p-4 h-full">
                <div className="text-xs text-secondary-text">Total Tool Calls</div>
                <div className="text-xl font-display font-bold text-primary-text mt-1">
                  <AnimatedNumber value={overview.total_tool_calls} />
                </div>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="card-elevate bg-white border border-border rounded-2xl p-4 h-full">
                <div className="text-xs text-secondary-text">Blocked / Error Calls</div>
                <div className="text-xl font-display font-bold text-error mt-1">
                  <AnimatedNumber value={overview.error_tool_calls} />
                </div>
              </div>
            </StaggerItem>
          </StaggerGrid>
        )}

        <StaggerGrid className="grid grid-cols-1 lg:grid-cols-2 gap-6" stagger={0.08}>
          <StaggerItem>
            <div className="card-elevate h-full bg-white border border-border rounded-2xl p-5 space-y-2 text-xs">
              <h2 className="font-display font-bold text-base">LLM Configuration Status</h2>
              <div className="font-mono space-y-1.5 text-secondary-text">
                <div>
                  Configured Model:{" "}
                  <span className="text-primary-text font-semibold">{overview?.configured_model || "—"}</span>
                </div>
                <div>
                  Mode: <span className="text-primary-text font-semibold">{overview?.llm_mode || "—"}</span>
                </div>
                <div>
                  OpenRouter Key Present:{" "}
                  <span className="text-primary-text font-semibold">
                    {sysHealth ? String(sysHealth.llm_configured) : "—"}
                  </span>
                </div>
              </div>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="card-elevate h-full bg-white border border-border rounded-2xl p-5 space-y-3 text-xs overflow-hidden">
              <h2 className="font-display font-bold text-base">Latest Evaluation Snapshot</h2>
              {evalData?.available && evalData.report ? (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex justify-between font-mono text-[11px] text-secondary-text">
                      <span>Task Success Rate</span>
                      <span className="text-primary font-bold">
                        <AnimatedNumber value={evalData.report.task_success_rate_pct} decimals={1} suffix="%" />
                      </span>
                    </div>
                    <ProgressBar pct={evalData.report.task_success_rate_pct} />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 font-mono">
                    <div className="bg-background border border-border rounded-xl p-2.5">
                      <div className="text-[10px] text-secondary-text">40 Intents</div>
                      <div className="text-sm font-bold text-primary">
                        {evalData.report.passed}/{evalData.report.total_intents} ({evalData.report.task_success_rate_pct}%)
                      </div>
                    </div>
                    <div className="bg-background border border-border rounded-xl p-2.5">
                      <div className="text-[10px] text-secondary-text">Violations</div>
                      <div className="text-sm font-bold text-primary-text">
                        <AnimatedNumber value={evalData.report.constraint_violations} />
                      </div>
                    </div>
                    <div className="bg-background border border-border rounded-xl p-2.5">
                      <div className="text-[10px] text-secondary-text">Vacuous</div>
                      <div className="text-sm font-bold text-accent-text">
                        <AnimatedNumber value={evalData.report.vacuous_count ?? 0} />
                      </div>
                    </div>
                    <div className="bg-background border border-border rounded-xl p-2.5">
                      <div className="text-[10px] text-secondary-text">Avg Tool Calls</div>
                      <div className="text-sm font-bold text-primary-text">
                        <AnimatedNumber value={evalData.report.avg_tool_calls} decimals={2} />
                      </div>
                    </div>
                    <div className="bg-background border border-border rounded-xl p-2.5">
                      <div className="text-[10px] text-secondary-text">Avg Latency</div>
                      <div className="text-sm font-bold text-primary-text">
                        <AnimatedNumber value={evalData.report.avg_latency_ms} decimals={1} suffix=" ms" />
                      </div>
                    </div>
                    <div className="bg-background border border-border rounded-xl p-2.5">
                      <div className="text-[10px] text-secondary-text">Extended Suite</div>
                      <div className="text-sm font-bold text-primary">
                        {evalData.report.extended_suite
                          ? `${evalData.report.extended_suite.passed}/${evalData.report.extended_suite.total}`
                          : "—"}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono text-[11px] text-secondary-text truncate">
                    Mode: <span className="text-primary-text font-semibold">{evalData.report.mode}</span> · Tokens:{" "}
                    <span className="text-primary-text font-semibold">{evalData.report.total_tokens ?? "n/a"}</span> · Cost:{" "}
                    <span className="text-primary-text font-semibold">
                      {evalData.report.estimated_cost_usd === null || evalData.report.estimated_cost_usd === undefined
                        ? "n/a"
                        : `$${evalData.report.estimated_cost_usd}`}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="text-secondary-text">
                  No saved evaluation JSON found in <span className="font-mono">evals/reports/latest.json</span>.
                </div>
              )}
            </div>
          </StaggerItem>
        </StaggerGrid>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16, duration: 0.34, ease: EASE_OUT }}
          className="bg-white border border-border rounded-2xl p-5 space-y-4 shadow-sm shadow-primary/5"
        >
          <div className="flex flex-wrap justify-between items-center gap-3">
            <h2 className="font-display font-bold text-base">Recent MCP & Agent Tool Traces</h2>
            <div className="flex gap-2">
              <select
                aria-label="Filter traces by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-background border border-border rounded-lg text-xs"
              >
                <option value="">All Statuses</option>
                <option value="ok">ok</option>
                <option value="error">error</option>
              </select>
              <select
                aria-label="Filter traces by tool"
                value={toolFilter}
                onChange={(e) => setToolFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-background border border-border rounded-lg text-xs"
              >
                <option value="">All Tools</option>
                {[
                  "search_restaurants",
                  "get_menu",
                  "add_to_cart",
                  "view_cart",
                  "preview_order",
                  "place_order",
                  "track_order",
                  "cancel_order",
                  "safety_guard",
                  "openrouter_llm",
                  "unknown_tool",
                ].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-border text-secondary-text">
                  <th className="py-2 pr-3">Trace ID</th>
                  <th className="py-2 pr-3">Tool</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Latency</th>
                  <th className="py-2">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-mono">
                {traces.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-secondary-text font-sans">
                      No tool traces match the selected filter.
                    </td>
                  </tr>
                ) : (
                  traces.map((t) => (
                    <tr key={t.id} className="hover:bg-background/70 transition-colors">
                      <td className="py-2.5 pr-3">{t.id}</td>
                      <td className="py-2.5 pr-3 font-semibold text-primary">{t.tool_name}</td>
                      <td className="py-2.5 pr-3">
                        <span className={t.status === "ok" ? "text-primary" : "text-error"}>{t.status}</span>
                      </td>
                      <td className="py-2.5 pr-3">{t.latency_ms} ms</td>
                      <td className="py-2.5 max-w-md truncate">{t.summary}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>
    </DashboardShell>
  );
}
