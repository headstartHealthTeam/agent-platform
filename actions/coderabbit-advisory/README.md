# CodeRabbit advisory reviews

This deterministic composite action keeps native CodeRabbit automatic approvals enabled while
dismissing only its formal `CHANGES_REQUESTED` reviews in the four core Headstart repositories.
Findings, comments, bot approvals, human reviews and required CI remain intact. A dismissed review
remains in GitHub's review history with an explicit policy reason. No approval is manufactured.

## Contract and placement

Owner: Headstart Engineering. Derek authorized this advisory policy in HEA-1019; repository
maintainers review adoption and handle failed runs through the GitHub Actions run log.
This shared helper belongs here because four repositories consume the same review policy.
Native GitHub Actions supplies the trigger, short-lived identity, concurrency and run history;
there is no model, managed Codex runner, cloud service, secret or application configuration.

Inputs are the native GitHub event and API records. Outputs are a dismissal count or an explicit
skip/failure. The only write is `pulls.dismissReview`, after verifying bot ID `136622811`, login
`coderabbitai[bot]`, account type `Bot` and current negative review state. Every review page is read.
API failures stop the run. A lost write response is read back before any recovery; no blind replay.
Repeated deliveries are idempotent. Consumer concurrency serializes work per PR.

The action reads PR/review/run metadata and default-branch policy. It does not log review text, fetch
application records, check out PR code, run submitted code or send messages. GitHub retains the
review and workflow audit history under the repository's existing retention policy.

## Adoption

1. Review and merge this shared implementation through the Agent Platform `main` checks.
2. In frontend, backend, admin and Salesforce, keep `reviews.auto_approvals.enabled: true`.
3. Add a read-only `.github/workflows/coderabbit-review-signal.yml` for bot negative review events
   and single-PR manual recovery. Its stable run name is `CodeRabbit review signal #<PR number>`.
   PR merge refs and manually selected refs receive only `contents: read`; no checkout or artifacts.
4. Add `.github/workflows/coderabbit-advisory.yml`, pinned to an immutable reviewed action commit.
   Subscribe only to `workflow_run: completed` for the signal workflow and CodeRabbit-authored
   `issue_comment: created, edited`. Both publisher definitions execute from the default branch.
   The publisher needs job-scoped `contents: read`, `actions: read` and `pull-requests: write`.
   It must never subscribe directly to review events or manual dispatch, which can select PR code.
5. Independently verify the native completed successful run, originating workflow path and actor.
   Parse the run title only as a bounded PR selector; native PR/review records authorize writes.
   Never download signal artifacts or execute PR code. Manual recovery reaches the same trusted
   publisher even when the read-only signal was dispatched from another ref. Verify the publisher
   ref equals the native default branch. Serialize by PR title with `queue: max` and
   `cancel-in-progress: false`; bound the publisher job to three minutes. Comment events retain
   three reads, fifteen seconds apart, including after a successful dismissal.
6. Include the exact standalone marker `# coderabbit-advisory-policy: v1` in the workflow only when
   adopting the policy. The helper reads that file from the native repository default branch before
   any dismissal. This marker is an adoption check, not a substitute for the trusted publisher
   boundary. A proposed workflow or a merge to `dev` alone cannot activate the publisher.

The policy is limited to owner `headstartHealthTeam` and repositories `headstart-health-frontend`,
`headstart-health-backend`, `headstart-health-admin-panel` and `headstart-salesforce`. No other
repository is admitted implicitly. No branch protection or deployment rules are modified.

After normal promotion to each default branch, verify a controlled CodeRabbit negative is dismissed,
its comments remain, and a human negative and bot/human approvals remain untouched. Check the run
summary and native review history separately. Local synthetic tests do not prove hosted adoption.
CodeRabbit can briefly submit a negative before this action dismisses it; if the token is restricted
from dismissing reviews, the run fails visibly and the negative remains. Do not bypass a human gate
to compensate. The recovery dispatch can reconcile a missed event after the cause is resolved.

To stop future dismissals, remove the default-branch marker or disable the consumer workflow.
Past dismissals remain auditable and are not converted back into fabricated reviews.

## Validation

Run `node --test actions/coderabbit-advisory/coderabbit-advisory.test.cjs`.
The existing cross-platform CI runs these synthetic API-only tests before the standard QA command.
They cover human/approval preservation, identity spoofing, full pagination, pre-adoption denial,
immediate review re-read, repeat delivery, delayed fork reviews, native failures, uncertain writes
bounded polling, native signal authority, unmerged-ref denial and trusted manual recovery.
No test uses live reviews or credentials.

Refs [HEA-1019](https://linear.app/headstarthealth/issue/HEA-1019).
