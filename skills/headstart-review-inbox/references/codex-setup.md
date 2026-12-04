# Current Codex setup

The Headstart installation uses a local Codex project named **Review Inbox**. Its long-lived chat
is titled **Headstart Review Inbox** and is the orchestrating chat. Operators can paste requests,
give posting decisions, and receive outcomes there. Each actionable review opens a separate
user-visible chat in the same project, configured for **GPT-6.2 Sol with Medium reasoning** for
this installation. Use the host's supported project, chat creation, and status capabilities.
Resolve the project and chat IDs from the active installation. A subagent or fork does not
substitute for the separate review chat.

The existing heartbeat runs every ten minutes from **8:00 a.m. inclusive to 11:00 p.m. exclusive
Eastern time**, every day, including weekends. Use `America/New_York` to handle daylight saving time.
The registered orchestrating chat owns the heartbeat and the canonical ledger. Resume or transfer
that registration only when requested. The monitoring window applies to scheduled polling.

The current operator configured automatic starts for verified review requests. This grant covers
review and an inbox report. The operator decides in chat whether to post to GitHub or gives
request-specific posting authorization directly. Start with GitHub review requests, the configured
Slack channels such as **#product**, **#dev**, and **#salesforce-pr-reviews**, and accessible human
DMs or relevant replies. The installation uses a ten-minute source overlap. Resolve private
source IDs, the authorized identity, posting authority, and the ledger location at runtime.
Register these values separately for another operator or host.
