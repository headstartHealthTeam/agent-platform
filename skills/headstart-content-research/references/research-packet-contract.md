# Research Packet Contract

## Packet Identity

Every packet has:

- `packetId`;
- `packetVersion`;
- `createdAt`;
- `opportunityId`;
- exact `opportunitySource` and `sourceRevision`;
- research-provider names and retrieval dates; and
- packet status: `complete`, `partial`, `needs_strategy_reconciliation`, or `blocked`.

Never silently mutate a packet used for drafting. New evidence or a changed opportunity creates a
new version and identifies what changed.

## Required Sections

### 1. Opportunity Snapshot

Preserve the approved audience, pillar, journey stage, reader need, conversion role, seed cluster,
market scope, constraints, and approval evidence. Separate verbatim source fields from researcher
interpretation.

### 2. Existing Headstart Coverage

List relevant current URLs or planned Resources, their page jobs, overlap, internal-link role,
canonical or redirect state, and whether the opportunity should create, refresh, consolidate, or
stop. Identify both destinations the new Resource should link to and current or planned pages that
could link into it.

### 3. Search Opportunity

Include:

- primary query and rationale;
- supporting queries and required subtopics;
- excluded or separate-intent queries with reasons;
- source database, date, and available volume or difficulty metrics;
- current Headstart visibility, distinguishing modeled from observed data; and
- material limitations or missing metrics.

### 4. Result-Set And Competitor Findings

Identify the result set inspected, relevant page types, recurring coverage, content formats,
credible evidence patterns, weak or missing coverage, conversion patterns, and optional descriptive
length observations. Do not reproduce competitor expression or turn frequency into a mandatory
outline.

For family Resources, include a compact audience-language record using
[the audience-language procedure](audience-language.md): source identity, retrieval scope,
paraphrased questions, writer implications, and limitations. Keep this distinct from competitor
findings and authoritative claim evidence. Record unavailable or substituted evidence explicitly.

### 5. Information-Gain Thesis

State the specific contribution Headstart can make, the evidence that supports it, and what would
make the proposed Resource materially more useful than a generic synthesis.

### 6. Evidence And Claim Ledger

For each material claim or direction, record:

| Field              | Meaning                                                                                                              |
| ------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `claimId`          | Stable packet-local identifier                                                                                       |
| `claimOrDirection` | Fact, constraint, or editorial direction supported                                                                   |
| `sourceId`         | Stable source URL or identifier                                                                                      |
| `sourceTitle`      | Human-readable title                                                                                                 |
| `publisherOrOwner` | Source authority                                                                                                     |
| `retrievedAt`      | Retrieval date and time when available                                                                               |
| `locator`          | Section, heading, page, table, or concise anchor                                                                     |
| `sourceRole`       | Primary, authoritative, approved Headstart, first-party performance, competitor observation, or audience observation |
| `sensitivity`      | Clinical, insurance, legal, geographic, availability, outcome, quantitative, or ordinary                             |
| `status`           | Supported, partial, conflicting, stale, missing, or human review required                                            |
| `notes`            | Qualifiers and prohibited interpretations                                                                            |

### 7. Writer Brief

Provide:

- working title and page job;
- audience, likely entry question, and emotional or practical need supported by the opportunity or
  evidence rather than inferred as fact;
- the most useful supported answer direction, its claim IDs, what varies and why, and material
  uncertainty or missing evidence; preserve the approved question rather than substituting a
  generic conversation guide;
- prior-knowledge assumptions, audience-language observations, and explanations needed before
  tasks; apply the tone skill's family accessibility direction rather than making provider
  terminology the default;
- reader outcome;
- decision sequence or journey stage showing when the reader can use each major section;
- recommended semantic H1/H2/H3 structure and required subtopics;
- a reasoned distinction between essential on-page guidance, concise supporting context, and topics
  better handled by an existing linked resource or a proposed separate article; keep any
  qualification needed to prevent a misleading claim on the page itself;
- necessary clinical or industry terms and roles, with the supported relationships or practical
  consequences that make them useful; omit background that does not serve the page job;
- for a process question, the evidence needed to explain the relevant actions, observations, and
  reasons for adjustment, including meaningful family participation where supported. A topic label
  or a general statement that care is individualized may leave the writer unable to answer how it
  works. Mark a missing relationship as an evidence gap instead of inviting a plausible invention;
- practical examples, questions, or preparation details mapped to the stage where they are useful;
- claims to include, qualify, exclude, or escalate;
- natural keyword and terminology guidance;
- outbound internal links with exact target route, destination page job, proposed placement and
  anchor direction, reader rationale, target state, and validation result;
- inbound internal-link opportunities with source route, source page job, insertion context,
  proposed anchor direction, reader rationale, source state, and validation result;
- primary CTA and conversion context;
- proposed slug and content type;
- imagery or visual-asset brief with purpose, placement, subject, exclusions, aspect and focal-point
  needs, authorized asset class, and whether candidate generation or selection is still required;
- accessibility considerations; and
- success measures supplied by the approved opportunity.

For family topics, test what the question means in context before choosing the outline. Where
interpretations compete, use the approved opportunity, audience evidence and relevant reviewed
guidance to explain the choice in the existing brief. Separate the search phrase from the
writer's interpretation. State what brought the reader here, what they need to decide and how
the proposed answer helps. Keep uncertain assumptions visible. A straightforward definition can
stand on its own.

For example, a parent weighing a recommendation against conflicting accounts needs to understand
why support might be offered, where concerns come from and how to judge fit. A family reporting a
specific safety problem needs prompt, verified guidance. A shared keyword does not justify merging
these into one outline. Prioritize what affects this reader's decision, explain what belongs in
brief context or elsewhere and keep material risks visible. If choosing between interpretations
would change the approved purpose, return `needs_strategy_reconciliation` before drafting.

The outline is a reasoned brief, not a rigid competitor-derived template. Do not mark every
adjacent search question or research note as required coverage. Identify real alternate paths and
where they matter without requiring a parallel checklist or an unexplained extra step. Record
unresolved scope decisions before handing the packet to the writer. A separate-resource proposal
is not an approved assignment, and an unavailable resource is not a live link.

Evidence must support the relationships the brief asks the writer to explain, not just definitions
of their component terms. For a proposed range, interval, care pathway, or numerical example,
record the source type, applicable population or payer scope, exceptions, and prohibited
interpretations in the existing claim ledger. Preserve disagreement between research findings and
professional guidance for qualified review. Do not turn either into a universal dose, deadline,
coverage promise, or permanent writing rule. A concrete answer may remain qualitative when the
evidence does not support a number.

For consequential claims, check the source passage against the proposed wording. In the ledger,
distinguish what individuals report, what a study measured, what happened historically, what a
standard requires and what a particular practice demonstrably does. Preserve different autistic
perspectives without inferring frequency. Check population, intervention, comparison, outcomes,
date and limitations as applicable. Pooled results without subgroup data cannot establish
a rate for one approach. Document evidence for specific changes in practice before describing
how care evolved. Recheck even reviewer-supplied claims of superiority or professional consensus.

When explaining care, seek evidence for what the child communicates or already does, how adults
or surroundings may change, and how the team learns whether the result is useful outside a
session. Separate the broader uses of an approach, an individual assessment, service access and
plan eligibility when those questions overlap. Record only the distinctions the reader needs.

Choose examples and the closing action for the reader's decision and approved conversion role.
Do not repeat a completed preparation task as the conclusion or force a care-search pitch into an
article about ongoing or ending care. Return a real conflict with the approved brief for resolution
rather than silently changing its conversion role.

### 8. Open Questions And Limitations

List unresolved evidence, strategy conflicts, reviewer questions, unavailable capabilities, stale
sources, and downstream decisions. State whether each blocks drafting or can remain an explicit
review item. Give each item a stable `itemId`, concise `summary`, `blocking` boolean, and
`requiredReviewerRole`. The reviewer role must be `clinical`, `insurance_operations`,
`legal_compliance`, `brand`, `website_product`, or `null`; it is an enforceable application code,
not a free-text job title or assignee name. Use `null` when attestation by one of those qualified
roles cannot resolve the item.

## Writer Handoff

The writer receives the frozen packet, not the researcher's full browsing history. Preserve packet,
opportunity, source, and claim IDs so later verification can distinguish source failure, drafting
failure, strategy change, and human override.
