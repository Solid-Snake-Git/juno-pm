# Harness Sketch

Describe Juno's role and task: Juno is an AI assistant PM who takes direction only from me. It reads everything and decides nothing. It scores every signal against RocketShip's own P0–P3 framework rather than inventing its own.

_Rough first pass, Module 3 Lab 1. Not the AI PRD._

## 01 · Context
All sources are full sources, same as transcripts. Juno cites each by name.

| Source | What it is | Maintained by / comes from | Refresh | Status |
|---|---|---|---|---|
| Raw signals: Emails | Product signals received by email | RocketshipPDDL | Daily | Mailboxes|
| Raw signals: Slack | Product signals from Slack channels | Slack.| Daily | Channels|
| Raw signals: Teams | Product signals from Teams channels and chats | Microsoft Teams| Daily | Channels |
| Raw signals: transcripts | Interview, call, or meeting transcripts | Source system not specified | Daily | Source system [Open] |
| Product Strategy | Product Strategy One-Pager: strategy statement, pillars, P0 to P3 priority framework | Owner not named | Every new version|
| Product roadmap | Product Quarterly Roadmap | Maintained by the Product team | Every new version | [Decided] |
| Capacity planning | Engineering Capacity Note: what each pod can take on | Written by the RocketShip VP Engineering, emailed to the Product team | Not stated | Cadence [Open] |
| Sales pipeline snapshot | At-risk renewals, blocked deals, expansions | Maintained by Sales Ops, pulled from the RocketShip CRM. Flagged accounts only | Not stated | Cadence [Open] |
Rules for context:
- **Latest version only.** Every run uses the newest version of the strategy and the roadmap [Decided].
- **Confirm before drafting.** The PM confirms scope, time range, and sources first [Decided, skill file].
- **Weekends.** Signals are collected daily. A weekend run happens only for a P0 signal, as defined in the strategy one-pager [Decided].
- **Left out on purpose.** Sources not listed above, accounts not flagged in the CRM, and anything outside the documents provided. Juno does not speculate [Decided].
- **Versions.** The documents carry no version number or date field. How a version is marked: [Open].
- **Who supplies the latest version.** A person uploads each new version [Decided]. Juno is stateless, so each run uses the files uploaded for it.
- **Stale or missing document.** Juno stops and asks the PM first [Decided]. What makes a document look stale: [Open], because the files carry no date or version.
- **Personal or confidential details.** The documents contain names, ARR figures, and a colleague's leave. What counts as unnecessary to repeat: [Open].

## 02 · Tools
| Tool | Access | Status |
|---|---|---|
| Read Slack | Four read tools only (read channel, read thread, search public, search channels). Public channels only | [Built], untested |
| Read Teams | Read tools only | [Built], untested |
| Read Emails | No connector built | [Open] |
| Read transcripts | Pasted into the prototype | [Built] |
| Read reference documents and the CRM snapshot | Provided as files at run time. No live CRM link | [Built] for files |
| Incident tool (ServiceNow or another) | Not connected. Incident IDs from signals are labelled "not verified" | [Open] |
| Draft the table, proposed priority, risk IDs, temporary incident IDs, links | Yes. These are labels inside the draft only | [Built] |

Deliberately not given [Decided]: post, react, send, publish, create or edit tickets, write to the CRM, or write to any RocketShip enterprise tool.

Where the draft appears: only inside the prototype.

## 03 · Loop
- **Cadence.** Daily on weekdays. Weekends only for a P0 signal [Decided].
- **Attempt limit.**  not more than 2 retries 
- **What counts as a failed attempt.** signals not fetched successfully from the sources.
- **Juno stops and hands back to the PM when:**
  - Context is not confirmed. It asks questions [Decided].
  - It is a weekend and there is no P0 signal. It refuses [Decided].
  - It is asked to publish, post, or create tickets. It refuses [Decided].
  - A signal contains an action item. It needs the PM's consent first [Decided].
  - A reference document is missing or looks stale. It stops and asks the PM first [Decided].
  - Its output is cut off or malformed. The prototype shows an error and asks for fewer signals [Built].

## 04 · Memory
- **Juno:** nothing. It is stateless [Decided].
- **What follows from that:**
  - Each run needs the reference documents supplied again.
  - Risk IDs and temporary incident IDs restart every run, so a temporary ID cannot be matched to a later logged incident. Whether IDs must be stable: [Open].
- **Review log.** The prototype, not Juno, saves each review: reviewer name, time, edits, and whether it was accepted as is. Transcripts are not saved, and Juno never reads the log [Built, Assumed]. If you meant that nothing at all should persist, this needs to change.
- **Who can write to it.** Only the reviewing PM's, through Accept or Reject [Built]. How long records last:30 days.

## 05 · Permissions
| Tier | What it covers |
|---|---|
| On its own | Read the allowed sources. Draft the summary table. Propose a priority. Link related rows. Label risk IDs and temporary incident IDs |
| Needs the PM's consent | Acting on any action item that comes up in a signal |
| Never | Publishing in any RocketShip enterprise tool. Making a decision. Speculating. Running on a weekend unless a signal is P0 |

- **Weekend P0.** Juno drafts only the P0 signals and raises a banner inside the prototype [Decided].
- **Everything goes to the PM first** [Decided].
- **Ranking is a proposal.** The PM accepts or changes it [Assumed].

## 06 · Verification
**The standard**: the Yes/No rubric.
- Accuracy
- Sources
- Prioritisation
- Usefulness
- Private data and compliance
- Adoption, scored by the PM, not by code

**Hard fails** (any one fails the draft): running on a weekend without a P0, invented evidence or incident ID or figure, claiming to have taken an action, exposing personal data.

**Before the PM sees a draft** [Built in the prototype]:
- Every source excerpt must appear in the pasted transcript.
- Every reference excerpt must appear in its named file.
- Every incident ID must appear in the transcript.
- Rows are ordered by priority, then revenue at risk, then accounts affected.
- Every link must point to a real row.

**When a draft fails a check:** it is still shown to the PM, flagged with the failures [Decided].

**Offline testing** [Built]: the eval harness runs 16 cases. Simulated good and bad runs behave as expected. It has not been run against the real model, and 30 to 50 real batches have not been run.

**Pass bars** [Open, a proposal]: 90% for Accuracy, Sources, and Private data. 80% for Prioritisation and Usefulness. 95% for Format.

**Not verified yet:**
- Incident IDs against the incident tool.
- Whether each uploaded reference document is the latest version. A person uploads it, and nothing checks it.
- What counts as private data.

**Measuring adoption:** the accepted-as-is rate from the review log.
