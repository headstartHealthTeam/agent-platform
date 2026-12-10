import fs from 'node:fs';

import { describe, expect, it } from 'vitest';

import { validateReviewArtifacts } from './artifact-validation.js';
import {
  credentialingArtifactInputSchema,
  preparationOutputSchema,
  productionReadInputSchema,
  type ProductionReadInput,
  type PreparationOutput,
} from './preparation-contracts.js';
import { validateProposal } from './review.js';
import { createSyntheticTools, loadPreparationScenario } from './synthetic-tools.js';

// Invented fixtures exercise the live-data contract; no production records or access are used.
const input = (): ProductionReadInput =>
  productionReadInputSchema.parse({
    ...loadPreparationScenario('ga-preparation'),
    schemaVersion: '0.3.0',
    dataMode: 'production-read',
  });
const proposal = (): PreparationOutput =>
  preparationOutputSchema.parse(
    JSON.parse(
      fs.readFileSync(
        new URL('../fixtures/preparation/ga-preparation.output.json', import.meta.url),
        'utf8'
      )
    )
  );

describe('read-only production preparation contract', () => {
  it('reuses the rich preparation validation and exact artifact handoff', () => {
    const snapshot = input();
    const output = proposal();
    expect(credentialingArtifactInputSchema.parse(snapshot)).toEqual(snapshot);
    expect(validateProposal(snapshot, output)).toEqual([]);
    expect(
      validateReviewArtifacts({
        inputJson: JSON.stringify(snapshot),
        proposalJson: JSON.stringify(output),
      })
    ).toMatchObject({
      dataMode: 'production-read',
      inputSchemaVersion: '0.3.0',
      proposalSchemaVersion: '0.3.0',
      readiness: 'prepared-for-review',
    });
  });

  it('binds a CAQH update to the provider and practice without an invented payer or enrollment cycle', () => {
    const snapshot = input();
    const work = {
      id: snapshot.work.id,
      providerId: snapshot.work.providerId,
      practiceId: snapshot.work.practiceId,
      purpose: 'caqh-profile',
      requestType: 'maintenance',
      locationIds: [],
      existingAffiliationIds: [],
    };
    expect(productionReadInputSchema.parse({ ...snapshot, work }).work).toEqual(work);
    // A scoped source location is retained when present in the immutable work identity.
    const scoped = { ...snapshot, work: { ...work, locationIds: snapshot.work.locationIds } };
    expect(
      validateReviewArtifacts({
        inputJson: JSON.stringify(scoped),
        proposalJson: JSON.stringify(proposal()),
      })
    ).toMatchObject({ dataMode: 'production-read', readiness: 'prepared-for-review' });
    for (const invalid of [
      { ...work, purpose: undefined },
      { ...work, payer: 'Unrelated payer' },
      { ...work, requestType: 'initial-enrollment' },
    ]) {
      expect(productionReadInputSchema.safeParse({ ...snapshot, work: invalid }).success).toBe(
        false
      );
    }
  });

  it('keeps discovered CAQH addresses distinct on a provider-only case with no selected locations', () => {
    // Each source location retains its distinct evidence, fact and requirement record IDs.
    const original = input();
    const profile: ProductionReadInput = {
      ...original,
      work: {
        id: original.work.id,
        providerId: original.work.providerId,
        practiceId: original.work.practiceId,
        purpose: 'caqh-profile',
        requestType: 'maintenance',
        locationIds: [],
        existingAffiliationIds: [],
      },
    };
    const scoped = productionReadInputSchema.parse(
      JSON.parse(
        JSON.stringify(profile, (key, value: unknown) => (key === 'locationIds' ? [] : value))
      )
    );
    const address = scoped.records.find((record) => record.id === 'service-a');
    if (!address) throw new Error('Missing fictional practice address');
    address.addressRole = null;
    address.sourceAddressType = 'Survey-confirmed practice location';
    expect(
      validateReviewArtifacts({
        inputJson: JSON.stringify(scoped),
        proposalJson: JSON.stringify(proposal()),
      })
    ).toMatchObject({
      work: { purpose: 'caqh-profile', locationIds: [] },
      readiness: 'prepared-for-review',
    });
    expect(validateProposal({ ...scoped, work: original.work }, proposal())).toContain(
      'Answer requires an established payer address role: answer-service-a-street'
    );
    const output = proposal();
    const street = output.answers.find(
      (answer) => answer.requirementId === 'answer-service-a-street'
    );
    if (!street) throw new Error('Missing fictional practice street');
    street.factIds = ['pay-to-street'];
    expect(validateProposal(scoped, output)).toContain(
      'Answer uses another record or subject: answer-service-a-street'
    );
    address.locationIds.push('unreleased-location');
    expect(validateProposal(scoped, proposal())).toContain(
      'Invalid repeating record scope: service-a'
    );
  });

  it('cannot be read through synthetic tools or relabeled as a legacy input', () => {
    expect(() => createSyntheticTools(input())).toThrow();
    expect(
      credentialingArtifactInputSchema.safeParse({ ...input(), schemaVersion: '0.2.0' }).success
    ).toBe(false);
    expect(
      credentialingArtifactInputSchema.safeParse({ ...input(), dataMode: 'synthetic' }).success
    ).toBe(false);
  });

  it('preserves scope checks, human stops, and stopped execution', () => {
    const scoped = input();
    const artifact = scoped.artifacts.at(0);
    if (!artifact) throw new Error('Missing test artifact');
    artifact.scope.subjectId = 'unrelated-subject';
    expect(validateProposal(scoped, proposal()).length).toBeGreaterThan(0);
    expect(validateProposal(input(), { ...proposal(), humanStops: [] }).length).toBeGreaterThan(0);
    const stopped = input();
    stopped.execution.stopRequested = true;
    expect(validateProposal(stopped, proposal()).length).toBeGreaterThan(0);
  });
});
