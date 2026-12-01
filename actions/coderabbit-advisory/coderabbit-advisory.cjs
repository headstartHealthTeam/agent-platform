'use strict';

const BOT_ID = 136622811;
const BOT_LOGIN = 'coderabbitai[bot]';
const POLICY_MARKER = '# coderabbit-advisory-policy: v1';
const REPOSITORIES = new Set([
  'headstart-health-frontend',
  'headstart-health-backend',
  'headstart-health-admin-panel',
  'headstart-salesforce',
]);

function isCodeRabbit(user) {
  return user?.id === BOT_ID && user.login === BOT_LOGIN && user.type === 'Bot';
}

/** API-only review reconciliation. Never checks out or executes pull-request code. */
async function reconcile({
  github,
  context,
  core,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
}) {
  const { owner, repo } = context.repo;
  const { payload, eventName } = context;
  const skip = (reason) => {
    core.info(reason);
    return { dismissed: 0, skipped: reason };
  };
  if (owner !== 'headstartHealthTeam' || !REPOSITORIES.has(repo))
    return skip('Repository is outside this policy.');

  let number;
  if (eventName === 'pull_request_review') {
    if (
      !isCodeRabbit(payload.sender) ||
      !isCodeRabbit(payload.review?.user) ||
      payload.review.state?.toLowerCase() !== 'changes_requested'
    )
      return skip('Not a CodeRabbit change request.');
    // Fork/Dependabot review events cannot use write credentials. The protected-default
    // issue_comment path handles those PRs without executing their code.
    if (payload.pull_request?.head?.repo?.full_name !== `${owner}/${repo}`)
      return skip('Use protected comment reconciliation for fork reviews.');
    number = payload.pull_request.number;
  } else if (eventName === 'issue_comment') {
    if (
      !payload.issue?.pull_request ||
      !isCodeRabbit(payload.sender) ||
      !isCodeRabbit(payload.comment?.user)
    )
      return skip('Not a CodeRabbit PR comment.');
    number = payload.issue.number;
  } else if (eventName === 'workflow_dispatch') {
    number = Number(payload.inputs?.pull_request);
  } else return skip('Unsupported event.');
  if (!Number.isSafeInteger(number) || number < 1) return skip('Invalid PR number.');

  // A proposed PR workflow must not grant itself dismissal authority. Adoption is
  // read from the native default branch, independently of the event's PR contents.
  const { data: repository } = await github.rest.repos.get({ owner, repo });
  let policy;
  try {
    policy = (
      await github.rest.repos.getContent({
        owner,
        repo,
        path: '.github/workflows/coderabbit-advisory.yml',
        ref: repository.default_branch,
      })
    ).data;
  } catch (error) {
    if (error.status === 404) return skip('Policy has not reached the default branch.');
    throw error;
  }
  if (
    Array.isArray(policy) ||
    policy.encoding !== 'base64' ||
    !Buffer.from(policy.content, 'base64').toString('utf8').split(/\r?\n/).includes(POLICY_MARKER)
  ) {
    return skip('Default branch has not adopted this policy.');
  }
  const params = { owner, repo, pull_number: number };
  let dismissed = 0;
  const attempts = eventName === 'issue_comment' ? 3 : 1;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    if (attempt > 0) await sleep(15000);
    const { data: pr } = await github.rest.pulls.get(params);
    if (pr.state !== 'open' || pr.base?.repo?.full_name !== `${owner}/${repo}`)
      return skip('PR is closed or belongs to another repository.');
    const reviews = await github.paginate(github.rest.pulls.listReviews, {
      ...params,
      per_page: 100,
    });
    for (const review of reviews) {
      if (!isCodeRabbit(review.user) || review.state !== 'CHANGES_REQUESTED') continue;
      // Re-read immediately before the only write, including on repeat deliveries.
      const reviewParams = { ...params, review_id: review.id };
      const { data: current } = await github.rest.pulls.getReview(reviewParams);
      if (!isCodeRabbit(current.user) || current.state !== 'CHANGES_REQUESTED') continue;
      try {
        await github.rest.pulls.dismissReview({
          ...reviewParams,
          message:
            'CodeRabbit is advisory under the approved repository policy. Findings remain available; human reviews, approvals and required CI are unchanged.',
          event: 'DISMISS',
        });
      } catch (error) {
        // A lost response may follow a committed dismissal. Read before any retry;
        // if still negative, fail visibly rather than replaying an uncertain write.
        const { data: observed } = await github.rest.pulls.getReview(reviewParams);
        if (!isCodeRabbit(observed.user) || observed.state !== 'DISMISSED') throw error;
      }
      dismissed += 1;
    }
    if (dismissed > 0) break;
  }
  core.info(
    `Dismissed ${dismissed} CodeRabbit change-request review(s). No approvals or human reviews were changed.`
  );
  return { dismissed };
}

module.exports = { reconcile };
