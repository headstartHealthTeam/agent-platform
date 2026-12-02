'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { reconcile } = require('./coderabbit-advisory.cjs');

const bot = { id: 136622811, login: 'coderabbitai[bot]', type: 'Bot' };
const human = { id: 42, login: 'synthetic-reviewer', type: 'User' };
const fullName = 'headstartHealthTeam/headstart-health-frontend';
const review = (id, state, user = bot) => ({ id, state, user });

function fixture(reviews = []) {
  const writes = [];
  const reads = [];
  const logs = [];
  const run = {
    repository: { full_name: fullName },
    status: 'completed',
    conclusion: 'success',
    event: 'pull_request_review',
    actor: bot,
    workflow_id: 25,
    display_title: 'CodeRabbit review signal #7',
    pull_requests: [{ number: 7 }],
  };
  const context = {
    repo: { owner: 'headstartHealthTeam', repo: 'headstart-health-frontend' },
    ref: 'refs/heads/main',
    eventName: 'workflow_run',
    payload: { workflow_run: { id: 123 } },
  };
  const rest = {
    actions: {
      getWorkflowRun: async () => ({ data: run }),
      getWorkflow: async () => ({
        data: { path: '.github/workflows/coderabbit-review-signal.yml' },
      }),
    },
    repos: {
      get: async () => ({ data: { default_branch: 'main' } }),
      getContent: async (params) => {
        reads.push(params);
        return {
          data: {
            encoding: 'base64',
            content: Buffer.from('# coderabbit-advisory-policy: v1\n').toString('base64'),
          },
        };
      },
    },
    pulls: {
      get: async () => ({
        data: { state: 'open', base: { repo: { full_name: fullName } } },
      }),
      listReviews: async () => {
        throw new Error('Must use pagination.');
      },
      getReview: async ({ review_id }) => ({
        data: reviews.find((r) => r.id === review_id),
      }),
      dismissReview: async (params) => {
        writes.push(params);
        reviews.find((r) => r.id === params.review_id).state = 'DISMISSED';
      },
    },
  };
  const github = {
    rest,
    paginate: async (endpoint, params) => {
      assert.equal(endpoint, rest.pulls.listReviews);
      assert.equal(params.per_page, 100);
      return structuredClone(reviews);
    },
  };
  let sleeps = 0;
  const args = {
    github,
    context,
    core: { info: (message) => logs.push(message) },
    sleep: async () => {
      sleeps += 1;
    },
  };
  return { args, rest, context, writes, reads, logs, run, sleeps: () => sleeps };
}

test('dismisses only the verified bot negative; preserves human negatives and every approval', async () => {
  const f = fixture([
    review(1, 'CHANGES_REQUESTED'),
    review(2, 'APPROVED'),
    review(3, 'CHANGES_REQUESTED', human),
    review(4, 'APPROVED', human),
    review(5, 'COMMENTED'),
  ]);
  assert.deepEqual(await reconcile(f.args), { dismissed: 1 });
  assert.deepEqual(
    f.writes.map((r) => r.review_id),
    [1]
  );
  assert.equal(f.reads[0].ref, 'main');
});

test('uses every paginated review, including a negative beyond the first hundred', async () => {
  const reviews = Array.from({ length: 101 }, (_, index) => review(index + 1, 'APPROVED', human));
  reviews.push(review(102, 'CHANGES_REQUESTED'));
  const f = fixture(reviews);
  await reconcile(f.args);
  assert.deepEqual(
    f.writes.map((r) => r.review_id),
    [102]
  );
});

test('does not touch impersonators with the wrong identity field', async () => {
  for (const user of [
    { ...bot, id: 42 },
    { ...bot, login: 'another-bot' },
    { ...bot, type: 'User' },
  ]) {
    const f = fixture([review(1, 'CHANGES_REQUESTED', user)]);
    await reconcile(f.args);
    assert.equal(f.writes.length, 0);
  }
});

test('rejects human/spoofed events, non-PR comments and unsupported events before native reads', async () => {
  for (const modify of [
    (f) => {
      f.context.payload.sender = human;
    },
    (f) => {
      f.context.payload.comment.user = human;
    },
    (f) => {
      f.context.eventName = 'push';
    },
    (f) => {
      f.context.eventName = 'issue_comment';
      f.context.payload.comment = { user: bot };
      f.context.payload.issue = { number: 7 };
    },
  ]) {
    const f = fixture([review(1, 'CHANGES_REQUESTED')]);
    f.context.eventName = 'issue_comment';
    f.context.payload = {
      sender: bot,
      comment: { user: bot },
      issue: { number: 7, pull_request: {} },
    };
    modify(f);
    await reconcile(f.args);
    assert.equal(f.reads.length, 0);
    assert.equal(f.writes.length, 0);
  }
});

test('does not grant proposed workflows authority before default-branch adoption', async () => {
  for (const getContent of [
    async () => {
      throw Object.assign(new Error('Missing'), { status: 404 });
    },
    async () => ({
      data: {
        encoding: 'base64',
        content: Buffer.from('name: proposed only').toString('base64'),
      },
    }),
    async () => ({ data: [] }),
  ]) {
    const f = fixture([review(1, 'CHANGES_REQUESTED')]);
    f.rest.repos.getContent = getContent;
    await reconcile(f.args);
    assert.equal(f.writes.length, 0);
  }
});

test('rejects a different owner/repository, closed PR and foreign base', async () => {
  for (const modify of [
    (f) => {
      f.context.repo.owner = 'other';
    },
    (f) => {
      f.context.repo.repo = 'unapproved-repository';
    },
    (f) => {
      f.rest.pulls.get = async () => ({ data: { state: 'closed' } });
    },
    (f) => {
      f.rest.pulls.get = async () => ({
        data: {
          state: 'open',
          base: { repo: { full_name: 'other/repository' } },
        },
      });
    },
  ]) {
    const f = fixture([review(1, 'CHANGES_REQUESTED')]);
    modify(f);
    await reconcile(f.args);
    assert.equal(f.writes.length, 0);
  }
});

test('re-reads the review before writing and preserves a changed approval', async () => {
  const f = fixture([review(1, 'CHANGES_REQUESTED')]);
  f.rest.pulls.getReview = async () => ({ data: review(1, 'APPROVED') });
  await reconcile(f.args);
  assert.equal(f.writes.length, 0);
});

test('repeat delivery is idempotent', async () => {
  const f = fixture([review(1, 'CHANGES_REQUESTED')]);
  await reconcile(f.args);
  await reconcile(f.args);
  assert.equal(f.writes.length, 1);
});

test('fails visibly on unavailable native authority without cached writes', async () => {
  const f = fixture([review(1, 'CHANGES_REQUESTED')]);
  f.rest.repos.getContent = async () => {
    throw new Error('Unavailable');
  };
  await assert.rejects(reconcile(f.args), /Unavailable/);
  assert.equal(f.writes.length, 0);
});

test('does not replay a failed or uncertain dismissal', async () => {
  const f = fixture([review(1, 'CHANGES_REQUESTED')]);
  let calls = 0;
  f.rest.pulls.dismissReview = async () => {
    calls += 1;
    throw new Error('Denied');
  };
  await assert.rejects(reconcile(f.args), /Denied/);
  assert.equal(calls, 1);
});

test('reads back an already committed dismissal after a lost response', async () => {
  const reviews = [review(1, 'CHANGES_REQUESTED')];
  const f = fixture(reviews);
  f.rest.pulls.dismissReview = async (params) => {
    f.writes.push(params);
    reviews[0].state = 'DISMISSED';
    throw new Error('Response lost');
  };
  assert.deepEqual(await reconcile(f.args), { dismissed: 1 });
  assert.equal(f.writes.length, 1);
});

test('protected bot-comment path handles a delayed fork review without PR-head execution', async () => {
  const reviews = [];
  const f = fixture(reviews);
  f.context.eventName = 'issue_comment';
  f.context.payload = {
    sender: bot,
    comment: { user: bot },
    issue: { number: 7, pull_request: {} },
  };
  f.args.sleep = async () => {
    if (!reviews.length) reviews.push(review(1, 'CHANGES_REQUESTED'));
  };
  assert.deepEqual(await reconcile(f.args), { dismissed: 1 });
  assert.equal(f.writes.length, 1);
});

test('continues after dismissing an older negative to reconcile a newly published review', async () => {
  const reviews = [review(1, 'CHANGES_REQUESTED')];
  const f = fixture(reviews);
  f.context.eventName = 'issue_comment';
  f.context.payload = {
    sender: bot,
    comment: { user: bot },
    issue: { number: 7, pull_request: {} },
  };
  let sleeps = 0;
  f.args.sleep = async () => {
    sleeps += 1;
    if (sleeps === 1) reviews.push(review(2, 'CHANGES_REQUESTED'));
  };
  assert.deepEqual(await reconcile(f.args), { dismissed: 2 });
  assert.deepEqual(
    f.writes.map((r) => r.review_id),
    [1, 2]
  );
  assert.equal(sleeps, 2);
  assert.ok(reviews.every((r) => r.state === 'DISMISSED'));
});

test('bounds comment polling when no negative review appears', async () => {
  const f = fixture([review(1, 'APPROVED')]);
  f.context.eventName = 'issue_comment';
  f.context.payload = {
    sender: bot,
    comment: { user: bot },
    issue: { number: 7, pull_request: {} },
  };
  await reconcile(f.args);
  assert.equal(f.sleeps(), 2);
  assert.equal(f.writes.length, 0);
});

test('direct review events never publish even from the default ref', async () => {
  const f = fixture([review(1, 'CHANGES_REQUESTED')]);
  f.context.eventName = 'pull_request_review';
  f.context.payload = {
    sender: bot,
    review: { user: bot, state: 'changes_requested' },
    pull_request: { number: 7 },
  };
  await reconcile(f.args);
  assert.equal(f.reads.length, 0);
  assert.equal(f.writes.length, 0);
});

test('manual reconciliation requires one explicit positive PR number', async () => {
  for (const value of ['-1', '0', '1.5', '', 'oops', '9007199254740992']) {
    const f = fixture([review(1, 'CHANGES_REQUESTED')]);
    f.run.event = 'workflow_dispatch';
    f.run.actor = human;
    f.run.display_title = `CodeRabbit review signal #${value}`;
    await reconcile(f.args);
    assert.equal(f.writes.length, 0);
  }
  const f = fixture([review(1, 'CHANGES_REQUESTED')]);
  f.run.event = 'workflow_dispatch';
  f.run.actor = human;
  assert.deepEqual(await reconcile(f.args), { dismissed: 1 });
});

test('direct manual dispatch cannot grant publisher authority on any selected ref', async () => {
  for (const ref of ['refs/heads/main', 'refs/heads/feature/unmerged']) {
    const f = fixture([review(1, 'CHANGES_REQUESTED')]);
    f.context.ref = ref;
    f.context.eventName = 'workflow_dispatch';
    f.context.payload = { inputs: { pull_request: '7' } };
    await reconcile(f.args);
    assert.equal(f.writes.length, 0);
    assert.equal(f.reads.length, 0);
  }
});

test('publisher refuses PR merge refs and non-default branches despite an adopted marker', async () => {
  for (const ref of ['refs/pull/7/merge', 'refs/heads/feature/unmerged']) {
    const f = fixture([review(1, 'CHANGES_REQUESTED')]);
    f.context.ref = ref;
    await reconcile(f.args);
    assert.equal(f.writes.length, 0);
    assert.equal(f.reads.length, 0);
  }
});

test('native workflow identity, actor, status and PR association govern signal eligibility', async () => {
  for (const modify of [
    (f) => {
      f.run.repository.full_name = 'other/repository';
    },
    (f) => {
      f.run.status = 'in_progress';
    },
    (f) => {
      f.run.conclusion = 'failure';
    },
    (f) => {
      f.run.event = 'push';
    },
    (f) => {
      f.run.actor = human;
    },
    (f) => {
      f.run.pull_requests = [{ number: 8 }];
    },
    (f) => {
      f.rest.actions.getWorkflow = async () => ({
        data: { path: '.github/workflows/untrusted.yml' },
      });
    },
    (f) => {
      f.context.payload.workflow_run.id = '123';
    },
  ]) {
    const f = fixture([review(1, 'CHANGES_REQUESTED')]);
    modify(f);
    await reconcile(f.args);
    assert.equal(f.writes.length, 0);
  }
});

test('manual recovery targets a PR through native signal metadata and preserves human decisions', async () => {
  const f = fixture([
    review(1, 'CHANGES_REQUESTED'),
    review(2, 'CHANGES_REQUESTED', human),
    review(3, 'APPROVED'),
  ]);
  f.run.event = 'workflow_dispatch';
  f.run.actor = human;
  f.run.pull_requests = [];
  f.context.payload.workflow_run.display_title = 'CodeRabbit review signal #999';
  assert.deepEqual(await reconcile(f.args), { dismissed: 1 });
  assert.deepEqual(
    f.writes.map((r) => [r.pull_number, r.review_id]),
    [[7, 1]]
  );
});

test('missing native signal authority fails without cached writes', async () => {
  const f = fixture([review(1, 'CHANGES_REQUESTED')]);
  f.rest.actions.getWorkflowRun = async () => {
    throw new Error('Native signal unavailable');
  };
  await assert.rejects(reconcile(f.args), /Native signal unavailable/);
  assert.equal(f.writes.length, 0);
});
