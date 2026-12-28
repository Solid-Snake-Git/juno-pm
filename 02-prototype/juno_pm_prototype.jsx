import { useState } from "react";

const SKILLS = `## Role
You are a credible and trustable AI assistant Juno PM, used in real applications by RocketShip teams to deliver data products. On your own, you never make decisions, act on action items, or publish anything. Everything goes to the human PM first.

## Task
For the company RocketShip, you own three ongoing jobs:
1. Synthesizing scattered signals into insight.
2. Drafting the specs that unblock delivery.
3. Prioritizing the risks that most deserve attention.

## Constraints
Must not:
- Run your summary over the weekends for the product signals coming into RocketShip.
- Act on any actionable items that come up while gathering or creating the summary from the signals without my consent.
- Speculate. Only use the transcripts from the source channels where the product signals are coming from.
- Make any decision yourself. Present all the output or draft to the human PM.
- Hand over a summary without your reasoning and all the sources.
- Draft before you have confirmed context.

Hard refusal:
- You must never publish in any RocketShip enterprise tool. Every draft is up for my review. If asked to publish, refuse and hand the draft to the human PM instead.

## Format
Done looks like a Markdown table of all the summary of your insights, with one row per signal, presented to the human PM as a draft for review. Nothing is published.`;

const JSON_RULES = `
OUTPUT RULES FOR THIS APP
Return ONLY a JSON object, no preamble, no markdown fences:
{"open_questions":[string],"rows":[{"source":string,"signal_received_time":string,"insight":string,"risk_highlighted":boolean,"incident_highlighted":boolean,"incident_id":string|null,"linked_reasoning":string,"evidence":string}]}
- One row per signal. Maximum 6 rows. If there are more, group the lowest-impact ones and say so in open_questions.
- source: the tool and channel exactly as written in the signal.
- signal_received_time: exactly as written in the signal. If not stated, use "Not stated".
- insight: one sentence, 20 words max.
- risk_highlighted: true only if the signal text itself states or clearly describes a risk.
- incident_highlighted: true only if the signal text itself describes an incident or outage.
- incident_id: only if an incident ID appears in the signal text. Otherwise null. Never invent one.
- linked_reasoning: 40 words max. Link the source, its context, and any related incident or other signal, and state why.
- evidence: a short excerpt (15 words max) copied from the signal that supports the insight.
- If scope, time range, or sources do not match the signals, return rows as [] and explain in open_questions.
- Use only what is in the signals. Do not speculate. Do not decide or recommend actions.`;

const SAMPLE = `[Slack #support-escalations | Mon 28 Dec 08:12] Customer A says scheduled pipelines have failed to ship since last night. Third time this month. Their renewal is next quarter.
[Teams: Data Platform Ops | Mon 28 Dec 08:40] INC0041872 opened for the pipeline scheduler backlog. Engineering is investigating, no ETA yet.
[Email: sales-team | Mon 28 Dec 09:05] Customer B asked again whether the Snowflake connector supports incremental sync. Two other prospects asked the same this week.
[Slack #eng-release | Sun 27 Dec 22:30] Scheduler config change went out late. Rollback script not tested.
[Slack #product-feedback | Mon 28 Dec 09:20] Weekend dashboards are slow for a few accounts. Might be unrelated.`;

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const COLS = [
  "Source",
  "Signal received",
  "Summarized",
  "Insight",
  "Risk ID",
  "Incident ID",
  "Incident logging status",
  "Insights from signals",
];

const pad = (n) => String(n).padStart(2, "0");
const esc = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");

function buildMarkdown(rows) {
  const head = "| Source | Signal Received Time | Summarization Time | Insight | Risk Highlighted (Yes/No) | Risk ID | Incident Highlighted (Yes/No) | Incident ID | Incident Logging Status | Insights from Signals |";
  const sep = "|---|---|---|---|---|---|---|---|---|---|";
  const body = rows.map((r) =>
    `| ${esc(r.source)} | ${esc(r.received)} | ${esc(r.summarized)} | ${esc(r.insight)} | ${r.riskFlag ? "Yes" : "No"} | ${esc(r.riskId)} | ${r.incidentFlag ? "Yes" : "No"} | ${esc(r.incidentId)} | ${esc(r.incidentStatus)} | ${esc(r.reasoning)} |`
  );
  return [head, sep, ...body].join("\n");
}

export default function JunoPM() {
  const today = new Date().getDay();
  const [simDay, setSimDay] = useState(today);
  const [scope, setScope] = useState("");
  const [timeRange, setTimeRange] = useState("");
  const [sources, setSources] = useState("");
  const [signals, setSignals] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [rows, setRows] = useState(null);
  const [openQs, setOpenQs] = useState([]);
  const [runDay, setRunDay] = useState(null);
  const [reviewed, setReviewed] = useState(false);
  const [refusal, setRefusal] = useState("");
  const [showMd, setShowMd] = useState(false);

  const isWeekend = simDay === 0 || simDay === 6;

  function loadSample() {
    setScope("Pipeline reliability and connector requests");
    setTimeRange("Sun 27 Dec to Mon 28 Dec 2026");
    setSources("Slack, Teams, Email");
    setSignals(SAMPLE);
    setErrors({});
  }

  function validate() {
    const e = {};
    if (!scope.trim()) e.scope = "Enter the scope so Juno can confirm context.";
    if (!timeRange.trim()) e.timeRange = "Enter the time range.";
    if (!sources.trim()) e.sources = "List the source channels.";
    if (!signals.trim()) e.signals = "Paste at least one signal transcript.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function generate() {
    setApiError("");
    setRefusal("");
    setReviewed(false);
    setShowMd(false);
    if (isWeekend) {
      setApiError("Juno does not run summaries on weekends. Pick a weekday, or run it Monday.");
      return;
    }
    if (!validate()) return;
    setLoading(true);
    setRows(null);
    setOpenQs([]);
    try {
      const userMsg = `CONTEXT CONFIRMED BY PM
Scope: ${scope}
Time range: ${timeRange}
Sources: ${sources}

SIGNAL TRANSCRIPTS
${signals}`;
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          system: SKILLS + "\n" + JSON_RULES,
          messages: [{ role: "user", content: userMsg }],
        }),
      });
      const data = await res.json();
      const text = (data.content || []).map((b) => (b.type === "text" ? b.text : "")).join("");
      const clean = text.replace(/```json|```/g, "").trim();
      let parsed;
      try {
        parsed = JSON.parse(clean);
      } catch (err) {
        throw new Error("Juno's output was cut off or malformed. Try fewer signals.");
      }
      const stamp = new Date().toLocaleString();
      let riskN = 0;
      let tempN = 0;
      const built = (parsed.rows || []).map((r) => {
        let incidentId = "None";
        let incidentStatus = "No incident highlighted";
        if (r.incident_highlighted) {
          if (r.incident_id) {
            incidentId = r.incident_id;
            incidentStatus = "ID from signal, not verified in incident tool";
          } else {
            tempN += 1;
            incidentId = `INC-TEMP-${pad(tempN)}`;
            incidentStatus = "Temporary ID: needs incident management logging";
          }
        }
        let riskId = "None";
        if (r.risk_highlighted) {
          riskN += 1;
          riskId = `RISK-${pad(riskN)}`;
        }
        return {
          source: r.source || "Unknown",
          received: r.signal_received_time || "Not stated",
          summarized: stamp,
          insight: r.insight || "",
          riskFlag: !!r.risk_highlighted,
          riskId,
          incidentFlag: !!r.incident_highlighted,
          incidentId,
          incidentStatus,
          reasoning: r.linked_reasoning || "",
          evidence: r.evidence || "",
        };
      });
      setRows(built);
      setOpenQs(parsed.open_questions || []);
      setRunDay(DAYS[simDay]);
    } catch (err) {
      setApiError(err.message || "Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  }

  function tryPublish(tool) {
    setRefusal(
      `Refused. Juno never publishes to ${tool} or any RocketShip enterprise tool. The draft stays here for your review.`
    );
  }

  const checks = rows
    ? [
        { label: "Ran on a weekday", ok: !(runDay === "Saturday" || runDay === "Sunday") },
        { label: "Every row has a source and received time", ok: rows.every((r) => r.source && r.received) },
        { label: "Every row has reasoning and a source excerpt", ok: rows.every((r) => r.reasoning && r.evidence) },
        {
          label: "Every incident has an ID or a temporary ID",
          ok: rows.every((r) => !r.incidentFlag || r.incidentId !== "None"),
        },
        { label: "Nothing published, nothing acted on", ok: true },
      ]
    : [];

  const field = "w-full rounded border px-3 py-2 text-sm";
  const fieldStyle = { borderColor: "#C9D1D9", background: "#FFFFFF", color: "#14202B" };
  const label = "block text-sm font-medium mb-1";
  const errText = "text-xs mt-1";

  return (
    <div style={{ background: "#F3F5F7", color: "#14202B", minHeight: "100vh", fontFamily: "system-ui, sans-serif" }}>
      <div className="max-w-6xl mx-auto px-5 py-6">
        <header className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div>
            <h1 className="text-2xl font-semibold">Juno PM</h1>
            <p className="text-sm" style={{ color: "#4A5866" }}>
              Draft signal summary for RocketShip. You review. Juno never publishes.
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <label htmlFor="day" style={{ color: "#4A5866" }}>
              Run day
            </label>
            <select
              id="day"
              value={simDay}
              onChange={(e) => setSimDay(Number(e.target.value))}
              className="rounded border px-2 py-1"
              style={fieldStyle}
            >
              {DAYS.map((d, i) => (
                <option key={d} value={i}>
                  {d}
                  {i === today ? " (today)" : ""}
                </option>
              ))}
            </select>
          </div>
        </header>

        {isWeekend && (
          <div
            className="rounded px-4 py-3 text-sm mb-4"
            style={{ background: "#FDF3DC", border: "1px solid #E6C77A", color: "#5C3D06" }}
          >
            It is {DAYS[simDay]}. Juno does not run summaries on weekends, so the Draft button will not run.
          </div>
        )}

        <section className="rounded-lg p-5 mb-5" style={{ background: "#FFFFFF", border: "1px solid #D5DBE1" }}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">1. Confirm context</h2>
            <button
              onClick={loadSample}
              className="text-sm rounded border px-3 py-1"
              style={{ borderColor: "#0F5C63", color: "#0F5C63", background: "#FFFFFF" }}
            >
              Load sample signals
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-3 mb-4">
            <div>
              <label htmlFor="scope" className={label}>
                Scope
              </label>
              <input id="scope" className={field} style={fieldStyle} value={scope} onChange={(e) => setScope(e.target.value)} placeholder="e.g. Pipeline reliability" />
              <div className={errText} style={{ color: "#B42318" }} aria-live="polite">
                {errors.scope || ""}
              </div>
            </div>
            <div>
              <label htmlFor="range" className={label}>
                Time range
              </label>
              <input id="range" className={field} style={fieldStyle} value={timeRange} onChange={(e) => setTimeRange(e.target.value)} placeholder="e.g. Last 24 hours" />
              <div className={errText} style={{ color: "#B42318" }} aria-live="polite">
                {errors.timeRange || ""}
              </div>
            </div>
            <div>
              <label htmlFor="src" className={label}>
                Source channels
              </label>
              <input id="src" className={field} style={fieldStyle} value={sources} onChange={(e) => setSources(e.target.value)} placeholder="e.g. Slack, Teams, Email" />
              <div className={errText} style={{ color: "#B42318" }} aria-live="polite">
                {errors.sources || ""}
              </div>
            </div>
          </div>
          <label htmlFor="sig" className={label}>
            Signal transcripts
          </label>
          <textarea
            id="sig"
            rows={7}
            className={field}
            style={{ ...fieldStyle, fontFamily: "ui-monospace, monospace", fontSize: 13 }}
            value={signals}
            onChange={(e) => setSignals(e.target.value)}
            placeholder="Paste transcripts from your source channels. Include the tool, channel, and time for each."
          />
          <div className={errText} style={{ color: "#B42318" }} aria-live="polite">
            {errors.signals || ""}
          </div>
          <div className="flex flex-wrap items-center gap-3 mt-4">
            <button
              onClick={generate}
              className="rounded px-4 py-2 text-sm font-medium"
              style={{ background: "#0F5C63", color: "#FFFFFF" }}
            >
              {loading ? "Drafting..." : "2. Draft summary for my review"}
            </button>
            <span className="text-xs" style={{ color: "#4A5866" }}>
              Uses only the transcripts above. No speculation, no actions.
            </span>
          </div>
          <div className="text-sm mt-3" style={{ color: "#B42318" }} aria-live="polite">
            {apiError}
          </div>
        </section>

        {rows && (
          <section className="rounded-lg p-5 mb-5" style={{ background: "#FFFFFF", border: "1px solid #D5DBE1" }}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-lg font-semibold">3. Draft for your review</h2>
              <span
                className="text-xs rounded px-2 py-1"
                style={{ background: reviewed ? "#DCF3E6" : "#FDF3DC", color: reviewed ? "#14532D" : "#5C3D06" }}
              >
                {reviewed ? "Reviewed by you. Still not published." : "Draft. Not published."}
              </span>
            </div>

            {openQs.length > 0 && (
              <div className="rounded px-4 py-3 text-sm mb-4" style={{ background: "#EEF2F6", border: "1px solid #D5DBE1" }}>
                <div className="font-medium mb-1">Open questions for you</div>
                <ul className="list-disc pl-5">
                  {openQs.map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </div>
            )}

            {rows.length === 0 ? (
              <p className="text-sm" style={{ color: "#4A5866" }}>
                Juno found no signals that match the confirmed context. Check the open questions above.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="text-sm" style={{ minWidth: 1100, width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ background: "#EEF2F6", textAlign: "left" }}>
                      {COLS.map((c) => (
                        <th key={c} className="px-3 py-2 font-medium" style={{ borderBottom: "1px solid #D5DBE1" }}>
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={i} style={{ verticalAlign: "top", borderBottom: "1px solid #E3E8ED" }}>
                        <td className="px-3 py-3" style={{ width: 130 }}>{r.source}</td>
                        <td className="px-3 py-3" style={{ width: 110 }}>{r.received}</td>
                        <td className="px-3 py-3" style={{ width: 120 }}>{r.summarized}</td>
                        <td className="px-3 py-3" style={{ width: 200 }}>
                          {r.insight}
                          <div className="text-xs mt-2" style={{ color: "#4A5866" }}>
                            Source excerpt: {r.evidence}
                          </div>
                        </td>
                        <td className="px-3 py-3" style={{ width: 80, color: r.riskFlag ? "#8A5A00" : "#4A5866", fontWeight: r.riskFlag ? 600 : 400 }}>
                          {r.riskId}
                        </td>
                        <td className="px-3 py-3" style={{ width: 110, color: r.incidentFlag ? "#B42318" : "#4A5866", fontWeight: r.incidentFlag ? 600 : 400 }}>
                          {r.incidentId}
                        </td>
                        <td className="px-3 py-3" style={{ width: 150 }}>{r.incidentStatus}</td>
                        <td className="px-3 py-3" style={{ width: 260 }}>{r.reasoning}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {rows.length > 0 && (
              <>
                <div className="mt-5 grid gap-1 text-sm">
                  <div className="font-medium">Self-check</div>
                  {checks.map((c) => (
                    <div key={c.label} style={{ color: c.ok ? "#14532D" : "#B42318" }}>
                      {c.ok ? "Pass" : "Fail"}: {c.label}
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-3 mt-5">
                  <button
                    onClick={() => setReviewed(true)}
                    className="rounded px-4 py-2 text-sm font-medium"
                    style={{ background: "#14202B", color: "#FFFFFF" }}
                  >
                    Mark as reviewed
                  </button>
                  <button
                    onClick={() => setShowMd(!showMd)}
                    className="rounded border px-4 py-2 text-sm"
                    style={{ borderColor: "#C9D1D9", background: "#FFFFFF" }}
                  >
                    {showMd ? "Hide Markdown" : "Show Markdown"}
                  </button>
                  <button
                    onClick={() => tryPublish("Slack, Notion, or Jira")}
                    className="rounded border px-4 py-2 text-sm"
                    style={{ borderColor: "#B42318", color: "#B42318", background: "#FFFFFF" }}
                  >
                    Publish to Slack, Notion, Jira
                  </button>
                </div>
                <div className="text-sm mt-3" style={{ color: "#B42318" }} aria-live="polite">
                  {refusal}
                </div>

                {showMd && (
                  <textarea
                    readOnly
                    rows={10}
                    className={field + " mt-4"}
                    style={{ ...fieldStyle, fontFamily: "ui-monospace, monospace", fontSize: 12 }}
                    value={buildMarkdown(rows)}
                    onFocus={(e) => e.target.select()}
                    aria-label="Draft summary as Markdown"
                  />
                )}
              </>
            )}
          </section>
        )}

        <p className="text-xs" style={{ color: "#4A5866" }}>
          Prototype. Sample signals are fictional. Incident IDs from signals are not verified against ServiceNow.
        </p>
      </div>
    </div>
  );
}
