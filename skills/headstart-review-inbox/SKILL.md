---
name: headstart-review-inbox
description: Coordinate an inbox for Headstart pull request reviews. Verify incoming GitHub and Slack requests, start separate review chats, handle posting decisions, and report findings in the coordinating chat. Use for inbox setup, polling, a pasted review handoff, or decisions about assigned reviews.
compatibility: Requires authenticated GitHub and Slack reads, durable shared state, and a host that can start and inspect separate review chats for automatic dispatch.
metadata:
  author: headstart-health
  version: '0.1.0'
  headstart-requires: headstart-pr-review
---

# Headstart Review Inbox

Use one long-lived coordinating chat as the inbox. It owns intake, the review ledger, posting
decisions, and user-facing status. Each distinct authorized request or coordinated PR set gets a
separate review chat in the registered review project. The current [Codex setup](references/codex-setup.md)
describes the **Review Inbox** project and its **Headstart Review Inbox** orchestrating chat.

The required `headstart-pr-review` skill owns code review and evidence gathering in the review
chat. Pin its reviewed source revision for each assignment and reuse its declared dependencies.
If the skill or separate-chat capability is unavailable, keep the request pending and report the
missing dependency. A read-only inbox scan can still run with the sources that are available.

## Handle the current request

1. Handle direct instructions and submitted choices before scheduled scanning. Identify the PRs and
   verify the original request, current GitHub state and head, and existing assignment. For a scheduled
   or one-time scan, follow [monitoring and state](references/monitor.md).
2. Reconcile duplicates, holds, withdrawals, and effective approvals. Preserve pending choices.
   If only part of a coordinated set is new, review the remaining PRs together in dependency order
   and reuse verified outcomes on unchanged companion PRs.
3. Use the registered operator's policy. When automatic starts are authorized, start each verified
   actionable request and report the recommendation in the coordinator. Hold the GitHub verdict
   until the operator gives request-specific posting authorization. A direct instruction to approve
   a clean review authorizes that approval. Honor explicit holds, skips, and requests to leave pending.
4. Reserve the assignment, start the separate review chat, and record its returned identity. Use
   [dispatch and verdicts](references/dispatch.md) for the worker handoff, decision gates, and recovery.
5. Report the chat link when it is available. Read the worker outcome and reconcile it with GitHub
   before reporting a posted verdict. Give the practical finding, next action and owner, and any
   remaining release gate. Keep scheduled updates quiet when there is no meaningful change.

## Authority

The coordinator reads connected sources, maintains authorized inbox state, and dispatches work.
Reviewers gather evidence and check the current inbox decision and GitHub state before posting
each verdict. Review authorization leaves implementation with the author or maintainer.
Reviewer requests, merge, deployment, remote jobs, access or data changes, activation, and external
messages each require their own applicable authority. Use the narrow Slack reaction rules only when
explicitly configured.
