import { z } from 'zod';

import { credentialingInputSchema, credentialingOutputSchema } from './contracts.js';
import { opsQuestionSchema, opsReviewSchema } from './ops-review-contracts.js';

const reference = z.string().min(1).max(200);
const narrative = z.string().min(1).max(8000);
const revision = z.object({ id: reference, revision: reference }).strict();
const digest = z.string().regex(/^sha256:[a-f0-9]{64}$/u);
const artifactReference = revision.extend({ digest });
// Use Zod's calendar-aware patterns in both consumers; the shared JSON Schema loader has no format plugin.
const date = z.string().regex(z.regexes.date);
const period = z.object({ start: date.nullable(), end: date.nullable() }).strict();
const scope = z
  .object({
    subjectId: reference,
    locationIds: z.array(reference),
    recordId: reference.nullable(),
  })
  .strict();
const destination = z.object({ system: reference, section: reference, field: reference }).strict();
const disposition = z.enum([
  'documented',
  'declared',
  'verified',
  'operator-selected',
  'proxy',
  'unknown',
  'conflicting',
  'not-applicable',
]);

/** Rich preparation contracts. Legacy schemas remain unchanged for historical artifacts. */
export const preparationInputSchema = credentialingInputSchema.extend({
  schemaVersion: z.literal('0.2.0'),
  relatedParties: z.array(
    z
      .object({
        id: reference,
        kind: z.enum(['person', 'organization']),
        roles: z
          .array(
            z.enum([
              'owner',
              'managing-employee',
              'employer',
              'institution',
              'authorized-representative',
            ])
          )
          .min(1),
        evidence: z.array(revision).min(1),
      })
      .strict()
  ),
  records: z.array(
    z
      .object({
        id: reference,
        kind: z.enum([
          'address',
          'education',
          'employment',
          'ownership',
          'management',
          'license',
          'coverage',
        ]),
        subjectId: reference,
        relatedPartyId: reference.nullable(),
        locationIds: z.array(reference),
        period: period.nullable(),
        addressRole: z
          .enum(['service', 'pay-to', 'mail-to'])
          .nullable()
          .describe(
            'Established payer role only. Null when the source address has no established payer mapping; preserve sourceAddressType and any unresolved mapping in the handoff.'
          ),
        sourceAddressType: reference
          .regex(/\S/u)
          .optional()
          .describe(
            'Source context such as business or registered-agent, not payer eligibility. Required for an address whose payer role is unknown. Omit for non-address records.'
          ),
      })
      .strict()
  ),
  facts: z.array(
    credentialingInputSchema.shape.facts.element.extend({
      recordId: reference.nullable(),
      disposition,
      qualification: narrative.nullable(),
    })
  ),
  evidence: z.array(
    credentialingInputSchema.shape.evidence.element.extend({
      locationIds: z.array(reference),
      recordId: reference
        .nullable()
        .describe(
          'Internal records[].id or null for subject-wide evidence; never the external source record ID.'
        ),
      observedAt: z.string().regex(z.regexes.datetime({})),
      source: z.object({ system: reference, recordId: reference, version: reference }).strict(),
    })
  ),
  requirements: z
    .array(
      credentialingInputSchema.shape.requirements.element.extend({
        scope,
        destination,
      })
    )
    .min(1),
  artifacts: z.array(
    z
      .object({
        id: reference,
        revision: reference,
        digest,
        mediaType: reference,
        scope,
        evidence: z.array(revision).min(1),
        lineage: z.discriminatedUnion('kind', [
          z.object({ kind: z.literal('source') }).strict(),
          z
            .object({
              kind: z.literal('converted'),
              sources: z.array(artifactReference).min(1),
              transformation: revision,
            })
            .strict(),
        ]),
      })
      .strict()
  ),
  attachmentRequirements: z.array(
    z
      .object({
        id: reference,
        question: narrative,
        required: z.boolean(),
        scope,
        destination,
        acceptedMediaTypes: z.array(reference).min(1),
      })
      .strict()
  ),
  protectedActionRequirements: z.array(
    z
      .object({
        id: reference,
        action: z.enum(['signature', 'attestation', 'declaration', 'submission']),
        actorSubjectId: reference,
        actorRole: reference,
        destination,
        attachmentRequirementIds: z.array(reference),
        blocksRequirementIds: z.array(reference),
      })
      .strict()
  ),
});

/** A data contract, not an access grant. Source access is authorized by the application. */
export const productionReadInputSchema = preparationInputSchema.extend({
  schemaVersion: z.literal('0.3.0'),
  dataMode: z.literal('production-read'),
  work: z.union([
    credentialingInputSchema.shape.work,
    credentialingInputSchema.shape.work
      .omit({ payer: true, product: true, jurisdiction: true, period: true })
      .extend({
        purpose: z.literal('caqh-profile'),
        requestType: z.literal('maintenance'),
        locationIds: z.array(reference),
      }),
  ]),
});

export const preparationOutputSchema = credentialingOutputSchema.extend({
  schemaVersion: z.literal('0.3.0'),
  deliverables: z
    .array(
      artifactReference
        .extend({
          title: z.string().trim().min(1).max(200),
          filename: z
            .string()
            .min(1)
            .max(200)
            .regex(/^(?!\.{1,2}$)(?!\s)(?![\s\S]*\s$)[^\\/\p{Cc}]+$/u),
          mediaType: reference,
          purpose: z.enum(['review-checklist', 'preparation-package', 'supporting-report']),
          sources: z.array(artifactReference).max(100),
        })
        .strict()
    )
    .max(20)
    .optional()
    .describe(
      'Generated review aids, retained separately from source evidence and payer attachments. Exact files must be queued and retained before publication. Their existence does not establish readiness or verification.'
    ),
  opsReview: opsReviewSchema.optional(),
  executionLimitations: z
    .array(
      z
        .object({
          id: reference,
          kind: z.literal('public-research-incomplete'),
          message: z.string().min(1).max(1000),
        })
        .strict()
    )
    .max(100)
    .optional()
    .describe(
      'Copy the exact application-owned executionLimitations from current review context. Keep these technical failures visible in the review package, standalone reports and archive provenance; useful fallback work does not erase them.'
    ),
  questions: z.array(
    credentialingOutputSchema.shape.questions.element.extend({
      review: opsQuestionSchema.optional(),
    })
  ),
  answers: z.array(
    credentialingOutputSchema.shape.answers.element.extend({
      basis: z
        .enum(['documented', 'declared', 'verified', 'operator-selected', 'proxy', 'inferred'])
        .nullable(),
    })
  ),
  attachments: z.array(
    z
      .object({
        requirementId: reference,
        disposition: z.enum(['proposed', 'unresolved', 'not-applicable']),
        artifact: artifactReference.nullable(),
        explanation: narrative,
      })
      .strict()
  ),
  protectedActions: z.array(
    z
      .object({
        requirementId: reference,
        disposition: z.enum(['human-required', 'unresolved']),
        explanation: narrative,
      })
      .strict()
  ),
});

export const syntheticArtifactInputSchema = z.union([
  credentialingInputSchema,
  preparationInputSchema,
]);
export const credentialingArtifactInputSchema = z.union([
  credentialingInputSchema,
  preparationInputSchema,
  productionReadInputSchema,
]);
export const credentialingArtifactOutputSchema = z.union([
  credentialingOutputSchema,
  preparationOutputSchema,
]);
export type PreparationInput = z.infer<typeof preparationInputSchema>;
export type ProductionReadInput = z.infer<typeof productionReadInputSchema>;
export type PreparationSnapshot = PreparationInput | ProductionReadInput;
export type SyntheticArtifactInput = z.infer<typeof syntheticArtifactInputSchema>;
export type PreparationOutput = z.infer<typeof preparationOutputSchema>;
export type ArtifactInput = z.infer<typeof credentialingArtifactInputSchema>;
export type ArtifactOutput = z.infer<typeof credentialingArtifactOutputSchema>;
