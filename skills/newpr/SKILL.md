---
name: newpr
description: Prepare, open, update, or mark ready a Headstart feature, fix, or hotfix pull request. Use for $newpr, draft PRs, PR packaging, and PR updates with GitHub and Linear linkage. Use the repository's release workflow for shared-branch promotions.
compatibility: Requires Git, an authorized checkout, and authenticated GitHub pull request access for remote operations. Linear access is optional for packaging and required for issue writes.
metadata:
  author: headstart-health
  version: '0.1.0'
---

# Package a Headstart Pull Request

Package the requested changes on the right branch, attach verification and delivery context, and
leave the user with the PR's actual review status. This is an interactive skill. Read the owning
repository's instructions before doing any work.

## Intent and capabilities

- Establish whether the request is for a local proposal, a new ready or draft PR, an update to a
  named existing PR, or a draft-to-ready transition. Inspect and prepare locally for a proposal.
  A draft PR is a remote write. Explicit instructions to open a PR authorize the scoped commit,
  push, and GitHub creation, subject to repository rules. An implementation or preparation request,
  or a mention of this skill on its own, does not grant those writes.
- Confirm authorization for any existing-PR update and the exact branch or PR affected. If the
  request explicitly identifies the PR and action, use that authorization. A ready transition,
  PR creation, or update does not authorize merging, deployment, automated-review cleanup, reviewer
  requests, or a Slack announcement. Follow the separately authorized handoff workflow for those
  review stages. Before any separately authorized reviewer request, that handoff must verify the
  current head, outstanding requests, and complete paginated review history. Existing requests
  and effective approvals on the current head satisfy the corresponding request.
  Apply any quiet window required by the owning handoff workflow.
- Use local Git for branch and diff evidence, authenticated GitHub reads for current PR and check
  state, and the available GitHub or Linear capability for authorized writes. GitHub CLI is an
  alternative for GitHub operations. If GitHub write access is unavailable, provide the local
  candidate and PR body. If Linear is unavailable, continue independent PR work, preserve a
  supplied issue link as unverified, and report which linkage or status changes are pending.

## 1. Identify the candidate and base

1. Confirm the checkout, remote, branch, staged and unstaged changes, existing PR, and intended
   issue or source. Read any existing PR description and relevant review threads before updating.
   Preserve unrelated changes and the existing index. Obtain approval before creating a new
   repository folder, clone, or worktree.
2. Fetch and compare the repository's current integration branch. Use current `origin/dev` where
   the repository integrates through `dev`. Agent Platform feature branches start from and target
   `main`. Use the Salesforce rules below for the Salesforce repository. Choose the base from the
   owning repository's rules and the authorized PR scope.
3. Reuse the intended feature branch when its base and scope are correct. Otherwise use a scoped
   branch from the correct remote base, preferably with the Linear ID, such as
   `fix/hea-123-prevent-duplicate-records`. Never use a shared branch as the source of a feature PR,
   force-push, or prefix a new branch with `codex/` without an explicit request. Use the
   repository's dedicated release workflow for shared-branch promotions.

### Salesforce feature and hotfix PRs

Use `headstartHealthTeam/headstart-salesforce`. Read its current
[CI/CD guide](https://github.com/headstartHealthTeam/headstart-salesforce/blob/main/docs/CICD.md),
[GitHub workflows](https://github.com/headstartHealthTeam/headstart-salesforce/tree/main/.github/workflows), and [CI helpers](https://github.com/headstartHealthTeam/headstart-salesforce/tree/main/scripts/ci). Fetch `main`, `dev`, and
`staging`. Resolve any mismatch between the adopted delivery policy and the current pipeline
before relying on the affected gate.

- Start `feature/*` from current `origin/main` and target `dev`. Start `hotfix/*` from current
  `origin/main` and target `main`. Retrieve and stage only scoped components. Compare any legacy
  `salesforce-dev` PR with the current baseline before recreating it in the active repository.
- Before opening or updating a feature PR, verify the operator's approved personal Developer
  sandbox and pass its alias explicitly for hands-on testing and focused Apex tests. The feature
  PR's required check-only validation targets Partial. Use Partial for integration or acceptance
  checks requiring its data, permissions, or OAuth configuration. For hotfix validation, follow
  the current workflow for the `main` target.
- Pin the deployment manifest and matched, relevant, coverage-bearing tests. Use
  `RunSpecifiedTests` for Apex PR validation and deployment in every target org, including
  Production. Add coverage-bearing tests in the PR body with
  `Apex::[MyClassTest,OtherTest]::Apex` when needed. Preserve coverage and unmatched-component
  checks. The separate weekday Staging `RunLocalTests` workflow is informational. Record the
  exact head, base, manifest, test scope, target org, job IDs, results, and coverage limits.
- Document release order, automatic sandbox deployment after authorized merges, and separate
  Production deployment approval. PR packaging does not authorize any of those actions.

## 2. Resolve Linear and source context

- Search the active tracker by explicit issue ID, linked source URL, and then focused scope or
  branch keywords. Reuse the owning issue. If several issues could own the same change, confirm
  ownership before linking. GitHub owns the candidate and check state. Linear owns execution
  state. Link the relevant Notion plan or decision when supplied or established.
- When issue creation is authorized and no owning issue exists, use HEA for new Headstart work,
  including Salesforce. Use an action-led title and the actual delivery owner when known. Preserve
  existing teams and unrelated labels. Verify live team labels and project scope. Select
  `Bug`, `Feature`, or `Improvement` from the work, apply `Salesforce` for Salesforce-dependent
  changes, and use applicable existing repo and surface labels. Describe provider or family portal
  impact where relevant. Keep the existing owning project unless the scope establishes a
  correction, and leave standalone work unprojected if no initiative fits.
- Preserve a supplied Slack source permalink. Apply the ` -triage` title suffix only when the
  issue directly tracks a report from Headstart's dev channel. Slack intake, reactions, and thread
  replies belong to the separately authorized Slack triage workflow.

## 3. Validate and package

1. Run focused local tests and fast checks before pushing. Before expensive validation, refresh the
   relevant base, inspect overlap, and freeze the candidate. Let required exact-head CI cover
   comprehensive suites unless a repo rule, coverage gap, or diagnosis requires a local run.
   Record the tested head and base, runtime or environment, commands and results, and any external
   validation IDs outside the repository. Reuse results only while these inputs still match.
2. Stage explicit scoped files, inspect the staged diff, and follow the repository's commit and
   hook rules. Prefer a cohesive conventional commit where applicable. Check the remote branch
   and open PR again before authorized writes. Reuse the open PR for the same repository, base,
   and branch. When the head, base, or scope changes unexpectedly, stop and reconcile before
   overwriting any concurrent work. After an uncertain write, read back before retrying.
3. Use the repository's PR template. Include a plain-English summary, bulleted release notes,
   impact, completed and pending testing, dependencies, rollout order and remaining gates when
   applicable, and the Linear issue URL and source Notion link or explicit absence. Use the same
   PR for revisions and CI. Consolidate material changes before any required automated-review
   quiet window. Preserve the existing description unless a body update is authorized. Use an
   authorized update comment when appropriate and avoid duplicate comments.
4. When relevant screenshots are available, include candidate-matched, sanitized screenshots
   with short captions and reviewer-accessible URLs. Verify that the images render. Keep
   one-off captures out of the repository and report missing upload capability. Never include
   PHI, credentials, or private production data in PR metadata, screenshots, or evidence.

## 4. Verify the handoff

- Read back the PR URL, head, base, draft status, and required checks. For a ready transition,
  verify the PR is open and that GitHub now shows it as ready. Confirm the existing issue matches
  the PR before writing or updating its backlink. With authorization, set a draft's issue to
  `In Progress` if the work is still in progress, or move an eligible issue to `In Review` after a
  ready PR is verified. Preserve later workflow states and leave release or closure transitions
  to their owning workflow. Verify the saved link and status and any authorized classification
  changes. Keep status updates and backlinks idempotent.
- Lead with the PR's current status and what still needs attention. Distinguish CI, GitHub
  approval, pending review requests, and required checks or reviewers. Verify merge requirements
  before calling the PR ready to merge. Include the PR and Linear links, focused test evidence,
  pending validations, and any authorized write that could not be verified.
