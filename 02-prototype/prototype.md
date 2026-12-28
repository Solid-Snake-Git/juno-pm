# Prototype · Juno

> Module 2 · Prototype the Idea Worth Building. The working build that tests your idea, made with your build tool of choice.

## Prototype link

_The public share URL from your build tool. No share URL? A screenshot of the working flow is fine, the prompt is what is assessed._

_____

## What it demonstrates

_The one flow this prototype proves._

Juno can deliver a weekday signals-to-insights draft inside Slack, where you already work. Each row has its source, times, risk or incident ID, and the reasoning. The draft goes to you for review, and nothing is published or acted on without your consent.
_____

## Debrief

- **What worked:** my skills file works as the instructions, so the prototype behaves as I wrote it, not as a generic summarizer.
Several rules are enforced in code, not just requested in the prompt: the weekend block, the required context fields, risk and temporary incident IDs, and the summarization timestamp.
Each row shows a source excerpt, so I can check an insight against the original signal quickly.
The publish refusal is easy to show in a demo.
- **What broke / felt like a toy:** The "Run day" dropdown lets anyone change the day, so the weekend rule can be bypassed. That's fine for a demo but not for real use.
The self-check is partly for show. "Nothing published, nothing acted on" is always true, and nothing confirms the source excerpt really appears in the pasted signal.
Faithfulness depends on the model. Nothing yet catches an invented insight.
The 6-row and 1,000-token limits could cut off a longer batch and trigger an error.
"Mark as reviewed" only changes the screen. It isn't saved and isn't tied to a person or time.
Incident IDs from signals aren't verified, and temporary IDs aren't actually logged anywhere.
Signals are pasted by hand, and nothing is ranked by priority yet.
Only one of the three jobs works.
- **What I'd change next pass:** Add a code check that every source excerpt appears in the pasted transcript, and flag any row where it doesn't.
Enforce the weekend rule from the real date, and keep the day override in a demo-only mode.
Order rows by impact (accounts affected, revenue at risk, P0) and show why.
Link related rows, such as the scheduler incident and the untested rollback, so the connections are visible.
Save reviews with the reviewer's name, time, and edits, so you can measure how often you accept drafts as they are.
Connect Slack and Teams for reading only, then look up incident IDs in ServiceNow to verify them.
Run the Yes/No eval rubric on 30 to 50 real batches and use the results to tighten the skills file.
