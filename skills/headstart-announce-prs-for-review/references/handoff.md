# Review handoff setup and message format

## Supply routing for the run

Use the approved routing from the active request or a private team profile that the operator is
authorized to read. Supply all of the following:

| Input                                         | What to verify                                                                                                                                            |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub PR author                              | The candidate PRs belong to `headstartHealthTeam` and were opened by the configured author.                                                               |
| Reviewer GitHub logins                        | The individual roster approved for this handoff. GitHub and Slack identities are independent.                                                             |
| Slack workspace, channel, and expected author | Resolve stable channel and user IDs. Verify that the channel is approved for sharing the PRs and that the posting capability acts as the expected author. |
| Candidate PRs                                 | Use task evidence or explicit URLs. Verify the PR links and Linear ownership.                                                                             |

For the original author-specific workflow, pass its existing reviewer roster and Slack routing
through the active request or an approved private profile. The public skill is portable across
authors. Ask for missing routing when it cannot be established. A destination name alone may be
ambiguous across workspaces.

Example with synthetic inputs: “Run headstart-announce-prs-for-review as a dry run for Sample
Health's PRs 41 and 42. Use the approved routing profile for this task.” A pipeline should pass
the targeted PR set, explicit handoff authorization, verified routing, and any readiness
conditions or previous Slack permalink. The pipeline owns its earlier stages.

## Format the announcement

Label the standard Headstart repositories `Backend #N`, `Frontend #N`, `Admin #N`, and
`Website #N` for `headstart-health-backend`, `headstart-health-frontend`,
`headstart-health-admin-panel`, and `headstart-health-website` respectively. Use
`<repository-name> #N` for other repositories. Link each PR and its verified Linear issues using
the posting surface's supported link syntax. A PR that explicitly declares `No Linear issue`
gets its own item with only the PR link. This example uses Slack's native `mrkdwn` link
syntax. If a connector expects standard Markdown or an operator is using the Slack editor,
use that interface's link format and verify the labels, destinations, and order before sending.

```text
Ready for review, in review order

1. <https://linear.example.org/issue/HEA-91001|HEA-91001> / <https://github.example.org/sample-health/headstart-health-backend/pull/41|Backend #41> — adds the report filter used by the portal.
2. <https://linear.example.org/issue/HEA-91002|HEA-91002> / <https://github.example.org/sample-health/headstart-health-frontend/pull/42|Frontend #42> _(shared earlier)_ — lets staff filter reports after the backend change lands.
```

Use bullets and omit “in review order” when there is no ordering constraint. State dependencies
and rollout limits in plain language. Keep draft text and receipts within the authorized task or
handoff, with only links, heads, decisions, and the minimum text needed to verify the outcome.

## Finish a proposal in the owning systems

When a write capability lacks the required protection, the authorized operator can finish the
proposed steps while coordinating a single sender. Recheck current GitHub reviewer state before
requesting anyone. Immediately before posting, verify that each PR is still eligible and its
head and material announcement facts still match the proposal. If a head changed, rerun the
reviewer decisions and verify any needed requests against the new head. Refresh the proposal if
the title, body, ownership, or dependencies changed. Repeat the final check after any refresh
and hold the post if you cannot verify the current facts and reviewer outcomes. Recheck Slack
for a matching review announcement before posting. An exact PR set match must positively invite
review or announce readiness for every PR to qualify for reuse. If a previous write is uncertain,
confirm what happened in the
owning system before taking another action.
