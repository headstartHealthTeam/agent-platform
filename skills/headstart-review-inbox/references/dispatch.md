# Dispatch and verdicts

## Reserve and hand off

Verify current PR state, head and base, pending reviewers, and submitted review history with complete
pagination. Respect the request's hold, skip, or operator choice. An effective approval on the
current head satisfies that review. Reuse the same assignment for reminders and cross-posts.
For a coordinated set, preserve dependency order and include already reviewed companion PRs
with their exact-head receipts. Assign only the unresolved scope for a new verdict. A withdrawal
cancels the affected pending work and takes priority over earlier authorization.

Reserve one dispatch token under the canonical ledger lock. Record the request identities, actual
operator instruction, posting scope, exact PR heads and bases, and pinned review skill revision.
Include the coordinator link, ledger location, verified source links, scoped PRs, known dependencies,
and receipt expectations in the review chat handoff. Record the returned chat and host IDs.
If launch status is uncertain, reconcile the reservation and any returned client ID before retrying.
The review chat handles follow-ups on its assignment and routes unrelated requests to the coordinator.

## Make or reconcile a decision

- Automatic start or **Review with me first** authorizes evidence gathering and an inbox
  recommendation. **Review and post** authorizes a verdict within the named scope. **Approve if
  clean** authorizes approval. Carry forward the actual choice and its scope. Silence, timeouts,
  broad reminders, and choices on other PRs grant no posting authority.
- On a first review, consolidate material blockers with their trigger, impact, and closing evidence.
  On a re-review, check prior blockers and their fixes on the current heads, then inspect changed
  paths. Before posting any materially new blocker, give the operator the practical impact and
  evidence and obtain their decision. Hold the affected verdict while they decide. After two
  changes-requested rounds on the PR or coordinated set, route further blocking cases through
  a walkthrough with the operator and author or an explicit operator decision. Count one
  coordinated verdict as one round. A clean review can conclude normally.
- Before each verdict write, re-read the exact head, base, PR state, required checks, and complete
  submitted review history. Recheck affected evidence if the candidate changed. Preserve later
  dismissals and superseding decisions. If the operator approved directly in GitHub in the meantime,
  reconcile that review ID and close the pending decision when the current head and effective
  approval match. An aggregate GitHub **Approved** label alone does not prove the current commit
  received that review.
- Only open, non-draft PRs are eligible for a verdict. If a PR is closed, merged, or draft, leave
  the verdict unposted and record the observed state for the coordinator to reconcile. Leave it
  unposted if the current state or draft status cannot be verified.
- Use the [shared ledger lock](monitor.md#one-owner-and-one-ledger) for the final authorization
  check and GitHub submission. Under that lock, refresh the GitHub checks above and then re-read
  the canonical ledger. Match the active reservation and assigned review chat to the PR. Verify
  that the latest operator decision still
  authorizes that worker to post the intended verdict within the current posting scope. Honor later
  holds, withdrawals, reassignments, and superseding choices even when the GitHub head is unchanged.
  If you cannot verify authorization or hold the shared lock through the submission attempt, leave
  the verdict unposted and tell the coordinator what is missing.
- In the same locked step, record the submission attempt before sending a bounded GitHub request
  on the verified head. Generate a fresh random attempt ID and include it in the review body as a
  Markdown comment. Use only that opaque ID in the marker. Send only one request for the attempt.
  Record its outcome before releasing the lock and verify confirmed posts in GitHub. Treat a
  timed-out request or an attempt with no recorded outcome as uncertain. A hold recorded first
  blocks submission. A hold received while the request is in flight applies to future attempts.
  Reconcile the outcome and tell the operator what GitHub confirms.
- For an uncertain submission, match the unique attempt marker in the submitted review on the
  expected PR, head, reviewer, and verdict. Record the matched GitHub review ID and close the
  attempt. An older review or a review without the marker cannot confirm that attempt. Retry only
  when GitHub confirms that the earlier request ended without creating a review, then use a new
  attempt ID. A history read with no matching review is inconclusive. If the outcome is unknown or
  the available tools cannot preserve or read the marker, keep the attempt pending and tell the
  coordinator what remains unverified. Repeat the GitHub checks and the locked authorization step
  after any pause or handback, before a permitted retry, and before each write for a coordinated set.
- A pending review request is distinct from a required approval. Before any separately authorized
  reviewer-request write, verify the current head, requests, and paginated submitted history for
  each reviewer. Skip anyone already requested or effectively approved on the current head.
  A base advance or CI rerun alone does not reopen their review.

## Report and track the outcome

Give the coordinator a compact receipt with the request and worker IDs, pinned skill revision,
reviewed heads and bases, findings, actual checks and limits, verdict or recommendation, and
remaining actions and owners. For a posted verdict, include the verified GitHub review link and
review ID. The coordinator reports the recommendation and subsequent posted verdict separately and
records each delivery once. Keep approval, merge, deployment, activation, and live acceptance
distinct. Report release order and dependencies that still hold up rollout even when the PR
passed review. Report skipped or advisory checks only when relevant to the result.

Where the operator has explicitly authorized Slack tracking, reuse their existing reactions.
Add eyes on the verified original request once authorized review has started. A Slack checkmark
requires verified current approvals for every PR named in that message. Record the source message,
actor, and readback. Track the original reply when it contains the request. External messages,
historical backfills, and other reactions are outside this tracking grant.
