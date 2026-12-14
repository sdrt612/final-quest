import { z } from 'zod';
import { Vec3Schema } from './world.js';

export const QuestConditionSchema = z.object({
  key: z.string(),
  op: z.enum(['eq', 'gte', 'lte', 'has']),
  value: z.union([z.string(), z.number(), z.boolean()]),
});

export const QuestChoiceSchema = z.object({
  id: z.string(),
  label: z.string(),
  nextNodeId: z.string(),
  conditions: z.array(QuestConditionSchema).default([]),
  setFlags: z.record(z.union([z.string(), z.number(), z.boolean()])).default({}),
});

export const CameraShotSchema = z.object({
  position: Vec3Schema,
  lookAt: Vec3Schema,
  fov: z.number().default(48),
  transitionMs: z.number().default(800),
});

export const QuestNodeSchema = z.object({
  id: z.string(),
  type: z.enum(['dialogue', 'choice', 'objective', 'cutscene', 'reward']),
  title: z.string(),
  speaker: z.string().optional(),
  speakerAssetId: z.string().optional(),
  speakerAnim: z.string().optional(),
  text: z.string(),
  cameraShot: CameraShotSchema.optional(),
  choices: z.array(QuestChoiceSchema).default([]),
  nextNodeId: z.string().optional(),
  objective: z
    .object({
      kind: z.enum(['talk', 'visit_zone', 'kill', 'collect']),
      targetId: z.string(),
      targetLabel: z.string(),
      requiredCount: z.number().int().positive().default(1),
    })
    .optional(),
  reward: z
    .object({
      xp: z.number().int().min(0).default(0),
      gold: z.number().int().min(0).default(0),
      equipmentIds: z.array(z.string()).default([]),
    })
    .optional(),
});

export const QuestGraphSchema = z.object({
  version: z.string().default('1.0.0'),
  questId: z.string(),
  title: z.string(),
  summary: z.string(),
  startNodeId: z.string(),
  source: z.enum(['opensource', 'ai-generated', 'procedural']).default('ai-generated'),
  nodes: z.array(QuestNodeSchema).min(1),
});

export type QuestCondition = z.infer<typeof QuestConditionSchema>;
export type QuestChoice = z.infer<typeof QuestChoiceSchema>;
export type CameraShot = z.infer<typeof CameraShotSchema>;
export type QuestNode = z.infer<typeof QuestNodeSchema>;
export type QuestGraph = z.infer<typeof QuestGraphSchema>;
