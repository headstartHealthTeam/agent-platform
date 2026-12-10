---
name: headstart-announce-prs-for-review
description: Prepare or explicitly run the Headstart author-side review handoff for completed pull requests. Check existing GitHub reviews and requests, link the owning Linear issues, and prepare one deduplicated Slack announcement. Use only when expressly invoked as this skill, including previews, or through an explicitly invoked pipeline that authorizes this handoff.
compatibility: Requires authenticated GitHub PR and paginated review reads, Linear issue reads, and Slack message search and readback. Live writes require authenticated capabilities that enforce the freshness and duplicate protections below.
metadata:
  author: headstart-health
  version: '0.1.0'
---

# Headstart Announce PRs for Review

Hand off completed PRs for review in GitHub and announce the same set in Slack. Start with the
[routing inputs and message examples](references/handoff.md). A person launches and supervises
each run. Process one candidate set sequentially.

## Scope and authority

- The explicit invocation selects the workflow. A preview, dry run, or request to prepare a
  draft produces a plan and message in chat. A direct invocation that does not explicitly
  authorize both requesting reviewers and posting to the named destination also produces a
  preview. An explicitly invoked pipeline may supply that authority and its own readiness
  checks. PR creation, approval, or CI success alone grants no handoff permission.
- Live mode permits only requesting the configured individual reviewers on eligible PRs and
  posting one top-level message to the configured Slack channel under the authorized identity.
  Preserve review history and all other PR, Slack, and Linear state.
- Prefer the host's authenticated GitHub, Linear, and Slack capabilities. An official GitHub
  CLI or API may fill read gaps, including paginated review history. Use an authorized provider
  that can prove read completeness, actor identity, and the required write guarantees.
  Authentication and tool availability do not supply authorization.

## Preflight the complete set

1. Collect PRs created or materially updated on the author's behalf during the active task.
   Branch content, title, or body changes qualify. PRs merely inspected, reviewed, or cited as
   dependencies do not. An explicit PR or set from the user may identify the intended work
   when chat history is unavailable. Exclude drafts, closed PRs, PRs outside
   `headstartHealthTeam`, and PRs from a different author. Deduplicate by repository and PR
   number. Return exclusions and ask for the intended URLs if no eligible PR can be established.
2. Read current GitHub metadata for each candidate. Record its canonical URL, author, state,
   draft flag, title and body, head SHA, base and head branches, current requested reviewers,
   and complete submitted review history. Read every page with review ID, reviewer, state,
   commit SHA, and chronology. Incomplete or contradictory evidence blocks the live run.
3. Resolve each candidate's Linear ownership from its current PR body, using the documented
   forms below. A standalone `No Linear issue` explicitly declares that there is no owning
   issue and takes precedence over HEA identifiers in the title or branch. If the body also
   contains a `Fixes HEA-…` directive, stop for clarification.
   Otherwise, standalone `Fixes HEA-123` and `Fixes HEA-123 - Issue title` lines declare
   ownership. Several valid `Fixes` lines declare joint ownership. With neither declaration,
   use a single HEA identifier in the title, then the head branch. Conflicting title and
   branch IDs, multiple plausible IDs, or a malformed ownership directive require clarification.
   Ignore `Refs`, incidental prose, and dependency references as ownership signals. Verify
   each declared or inferred issue and its canonical URL in Linear. Missing or conflicting
   ownership blocks the entire live run.
4. Evaluate each configured reviewer independently using the rules below. Establish explicit
   review dependencies from the task, PR metadata, or a base branch matching a candidate's
   head branch in the same repository. Verify the order and stop live execution on a cycle
   or unresolved conflict. Preserve task order where dependencies leave a choice. Keep
   a dependency outside the set as a note on the affected item.
5. Draft the announcement, check Slack for duplicates, and establish that both remaining live
   operations have the safeguards below before making the first write. Report each included
   PR and its missing reviewers and confirm the Slack destination in chat before proceeding.
   This skill adds no CI gate. Only state validation or approval claims supported by current
   evidence. Preserve any readiness gate imposed by the invoking workflow.

## Decide who needs a review request

- Skip anyone currently requested. Skip anyone with an effective `APPROVED` review on the
  current head SHA unless the active user expressly requests that specific reviewer again
  for that exact PR. A rerun, PR text edit, base advance, or another reviewer's pending
  decision does not grant that exception.
- Determine the effective decision from the submitted history in order. A later comment-only
  review does not revoke an approval. Evaluate later dismissals and review decisions explicitly,
  using the current GitHub state and chronology. Never resurrect a dismissed decision or infer
  approval from an older head. Preserve the existing state if the effective decision is unclear.
- For a reviewer whose active changes request still awaits an author response on the same
  candidate, report the outstanding decision instead of asking them to review the same work again.
  A changed head may justify re-review if the user authorized the handoff. Report each reviewer
  as requested, skipped with reason, proposed, or blocked. Review requests are not approvals.
- Immediately before every reviewer-request write, including retries, reread the head, current
  requests, and every review page. Recompute the decision for each reviewer. Re-run affected
  preflight steps if the head, eligibility, or material announcement facts changed.

## Check Slack and render the handoff

- If the task or a prior receipt contains an announcement permalink, read the original message
  directly regardless of age. If it fails to verify an exact match, or no permalink exists,
  search the configured channel for each canonical PR URL from the configured author over the
  previous 14 days. Remove the time bound for a resumed or retried run whose prior write may be
  older, or whose timing is unknown. If duplicate evidence remains incomplete, hold live writes.
- Page through results and verify author, channel, top-level status, and the full set of PR
  links in each matched message. Compare by repository and PR number regardless of link label
  or order. For an exact duplicate, the post must contain the exact PR set and positively ask
  for review or announce readiness for every PR in it. Apply this rule to a saved permalink too.
  A status update, a hold, or a message without clear readiness for a PR does not count for that
  PR. For overlaps without an exact match, mark only PRs with a verified prior review announcement
  as `_(shared earlier)_`. A reply, another author's post, or a search snippet alone cannot establish
  an exact duplicate.
- Group PRs by identical owning Linear issue sets. Give each PR with an explicit `No Linear issue`
  declaration its own item without a Linear link. Use the repository-specific link labels in the
  reference. If grouping would hide a prerequisite, split affected items and keep review order
  clear. Use numbered items when review order matters. Give each item one sentence on the change
  and any material dependency or limit. Use only team-appropriate information. Omit PHI, secrets,
  reviewer mentions, and broad notifications.

## Apply or hand off

For a preview, show the included and excluded PRs, heads, per-reviewer decisions, duplicate
status, destination, and exact proposed text. Include any existing permalink. Keep the preview
in chat even if a tool can create a remote draft.

For a live run, use a GitHub operation that protects the reviewer decision against stale or
concurrent changes, scoped to PR, head, reviewer, and current review state. Require Slack posting
to enforce duplicate safety atomically for the workspace, channel, author, and sorted canonical PR
set. The announcement is an append. A lookup followed by a blind send, a local receipt, or
permission to post does not enforce concurrency safety. If either needed operation lacks its
guarantee, deliver the complete proposal for the authorized person to finish in GitHub and Slack.
An already completed operation requires only verified readback.

When the required protections are available:

1. Apply only the still-needed review requests. Verify each result in GitHub. If any request
   fails or remains ambiguous, keep successful requests in place and hold the Slack post.
2. Immediately before posting, recheck each PR's eligibility, head, and material announcement
   facts. Include its title, body, Linear ownership, and review dependencies. Refresh affected
   preflight and re-render the announcement if any of those facts changed, even on an unchanged
   head. Hold the post if eligibility or ownership cannot be established. If a head changed,
   rerun the reviewer decisions and step 1 for that PR on its current head. Repeat the final
   check after a refresh. Hold the post and report the blocker if the facts keep changing or
   the current-head reviewer outcomes cannot be verified. Report those outcomes against the
   final verified heads. Refresh Slack duplicate evidence immediately before posting. Reuse a
   verified exact announcement, or send one top-level announcement under the verified identity
   without a thread target. Read it back and capture its permalink.
3. If a response is lost, verify the owning system before recovery. On Slack rate limits, honor
   its retry guidance and repeat preflight before retrying. If the post fails after review
   requests succeeded, report the partial result and keep the requests. If a write cannot be
   verified, report it as uncertain and do not replay it blindly.

Return the PR links, current heads, reviewer outcomes, Slack permalink or exact proposed message,
and any blocked or uncertain action. State which writes were verified.
