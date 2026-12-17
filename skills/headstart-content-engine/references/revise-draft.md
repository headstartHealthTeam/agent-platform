# Revise Draft From Human Feedback

## Inputs

Require:

- exact `draftId` and immutable `draftRevision`;
- the `packetId` and `packetVersion` used to create it;
- structured feedback with author, time, location, and requested outcome when available;
- any direct human edits already made to the draft; and
- confirmation that the revision has not been superseded.

Do not revise an inferred latest draft. If revision identity or feedback target is ambiguous, stop.

## Feedback Coverage

Inspect ordinary comments, tracked suggestions and their replies, relevant direct edits, and
enough history to distinguish current direction from accepted, rejected, withdrawn, or superseded
items. Record the source revision, author, time, location, review state, and retrieval coverage
where available. An empty comments response is not proof that no feedback exists: a capability may
omit suggestion replies or another review surface. Use an authorized read-only fallback or report
the precise gap; unresolved coverage blocks claims of complete reconciliation.

Keep replacement text separate from its rationale. An inline export may concatenate deleted and
inserted text; compare the original and proposed views without accepting or rejecting suggestions.
Later explicit direction may supersede an earlier edit to the same passage. Rejection of a phrase
does not establish approval or rejection of every principle in its comment. Preserve provenance
instead of resurrecting withdrawn wording or converting one removed example into a universal ban.

Record review completion separately from the application of suggested edits. A statement such as
`ready with these edits` can authorize the reviewed text with those edits incorporated when the
reviewer and scope are clear. Carry that conditional decision into the handoff and verify faithful
incorporation. Do not request the same review again by default. Identify any material departure or
unresolved conflict that needs a new decision. Article approval does not itself create an
application approval record or grant publishing authority.

If a reviewer supplies a replacement draft and separate writing guidance, establish which version
they intend as the editorial baseline. Read it in full, including its own later suggestions.
Trace earlier feedback to that version and retain still-applicable constraints without merging
superseded alternatives into it. When a suggestion edits an earlier insertion, exclude text
also marked for deletion from the proposed view. Check ambiguous overlaps against the native
review surface before proceeding. A preferred example or a message that review is complete
does not by itself establish approval of an exact revision.

## Feedback Classification

Classify every item before editing:

- **factual or evidence:** changes a claim, qualifier, citation, date, or source;
- **strategy or scope:** changes audience, page job, pillar, intent, conversion role, or format;
- **voice or clarity:** changes expression without changing supported meaning;
- **structure:** changes order, headings, depth, examples, or reader flow;
- **search:** changes query emphasis, metadata, internal links, or subtopic coverage;
- **visual or asset:** changes image direction, alt text, layout guidance, or asset requirements;
- **application field:** changes taxonomy, contributor, CTA, relation, schedule, or another CMS
  value; or
- **conflicting or unclear:** cannot be applied safely as written.

## Reusable Learning Gate

Classify the scope of every feedback item separately from its editorial type:

- **draft-only:** a direct replacement without rationale, an isolated preference, a topic-specific
  fact or example, or a correction that does not establish a broader behavior;
- **reusable candidate:** feedback that explicitly names what failed, explains why it failed, and
  states the principle or outcome future work should follow; or a repeated failure pattern supported
  by more than one reviewed draft; or
- **needs interpretation:** feedback whose intended scope, authority, or generality is unclear.

Apply draft-only feedback to the new revision without turning it into a global instruction. Test a
reusable candidate against the existing skill boundary and other approved guidance. Route it to the
narrowest canonical owner: evidence and brief inputs to research, audience-facing expression to
tone and voice, sequencing and handoff behavior to this workflow, and visual behavior to the design
skill. Do not generalize a reviewer-provided factual claim into writing guidance.

Change a shared skill only when the active task authorizes that repository write. Every accepted
reusable change must include or strengthen a behavior evaluation, preserve cross-agent portability,
and identify the feedback evidence that motivated it. Installed skill copies are refreshed from the
canonical repository change; they are never edited as a second source of truth.

## Procedure

1. Preserve direct human edits as authoritative unless the feedback explicitly requests changing
   them or they create a documented evidence or safety conflict.
2. Build a feedback ledger that records editorial classification, learning scope, affected draft
   fields, owning skill or workflow when reusable, and disposition. Preserve a direct edit separately
   from any comment that explains it.
3. Resolve voice and clarity changes with `write-headstart-tone-and-voice` while preserving facts.
4. Resolve visual guidance with `design-headstart-public-website` without inventing asset approval.
   If the exact candidate changes, reinspect the new asset and rewrite or reaffirm alt text from the
   new image and its context. Do not carry forward alt text from a superseded candidate.
5. For factual changes, verify the existing packet support. If support is absent or stale, invoke
   `headstart-content-research` for a bounded update and create a new packet version before editing.
6. For strategy changes, stop and request an updated approved opportunity unless the authorized
   reviewer has supplied that decision through the owning workflow.
7. Read the entire draft for the issue behind each correction. If the feedback changes the premise,
   reconcile the outline and emphasis before editing individual sentences. Recheck the transitions
   and concrete meaning after structural repair, including what the body explains without headings.
   Respect the authorized scope. Flag wider issues outside a limited edit and preserve unaffected
   prose, links and human decisions. Do not rewrite untouched sections to make them sound more
   uniform.
   Revalidate every changed title tag, meta description, heading, canonical route, internal-link
   field, image field, and reviewer-artifact representation.
   Check unchanged fields for stale framing too. A revised opening can leave an excerpt, search
   description, CTA or review question promising the old article.
   Also read across the changed paragraph's boundaries: a moved definition can leave an acronym
   unexplained earlier, a new fact can need updated claim support, and a revised heading can leave
   the outline or handoff stale. Reconcile those dependent fields with the exact revised text.
8. Record each feedback item as applied, partially applied, declined, blocked, or needs decision,
   with the exact changed fields, learning disposition, and reason.
9. When authorized, apply accepted reusable candidates to their canonical skills and evaluations,
   validate and publish those changes through the owning repository, and refresh installed copies
   through the repository's supported distribution workflow. Do not claim the learning is active
   until each required step succeeds.
10. Run verification against the new exact revision. Permit one repair pass, then return unresolved
    failures to the reviewer.
11. Return a new immutable revision bundle and a concise change summary. If an authorized private
    reviewer artifact exists, create or update an exact verified revision and record its identity and
    access state. Do not approve, schedule, publish, notify, upload to the CMS, or overwrite the prior
    revision.

For an authorized Google Docs review export, place each new revision in a clearly labeled new tab
and preserve earlier tabs, direct edits, and comment anchors. Do not overwrite the reviewed text or
resolve comments merely to make the document look complete. Record which feedback the new tab
addresses; comment replies or resolution require separate explicit intent. If the connector cannot
preserve those surfaces, return the revision bundle and explain the export limitation. Google Docs
is an optional review surface, not the owner of application approval or publication state.

Separate a reviewer's confirmation of a reference's identity from approval of the article or every
claim in that reference. Close the resolved identity question with its dated source evidence; do
not repeatedly ask for the same confirmation unless the source changes. Carry forward only the
remaining material questions. Research owns the reference's approved-use scope and source ledger;
the writer continues to use the frozen packet rather than silently importing new source claims.

## Conflict Rules

When feedback conflicts:

- preserve the later application-owned decision when chronology and authority are explicit;
- preserve evidence and safety constraints over stylistic preference;
- distinguish a contextual refinement from a global contradiction; useful direct advice remains
  appropriate outside safety obligations, and an example removed in one context may help another;
- do not choose between two authorized stakeholder directions without a named resolution; and
- return one focused decision request that states the affected content and downstream impact.
