import {
  AssetRegistrySchema,
  QuestGraphSchema,
  WorldManifestSchema,
  type AssetRegistry,
  type QuestGraph,
  type WorldManifest,
} from '@final-quest/schemas';

export interface LoadedGameData {
  world: WorldManifest;
  assets: AssetRegistry;
  quest: QuestGraph;
}

export async function loadInitialGameData(): Promise<LoadedGameData> {
  const [worldRes, assetRes, questRes] = await Promise.all([
    fetch('/data/world-manifest.json'),
    fetch('/data/asset-registry.json'),
    fetch('/data/quest-graph.json'),
  ]);

  if (!worldRes.ok || !assetRes.ok || !questRes.ok) {
    throw new Error('Failed to load game manifests from /data/');
  }

  const [worldRaw, assetRaw, questRaw] = await Promise.all([
    worldRes.json(),
    assetRes.json(),
    questRes.json(),
  ]);

  return {
    world: WorldManifestSchema.parse(worldRaw),
    assets: AssetRegistrySchema.parse(assetRaw),
    quest: QuestGraphSchema.parse(questRaw),
  };
}
