import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { AssetRegistrySchema, WorldManifestSchema } from '@final-quest/schemas';
import type { ClientMessage, ServerMessage } from '@final-quest/shared';
import { ZoneRoom } from './ZoneRoom.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '../../client/public/data');

const worldManifest = WorldManifestSchema.parse(
  JSON.parse(fs.readFileSync(path.join(dataDir, 'world-manifest.json'), 'utf8'))
);
const assetRegistry = AssetRegistrySchema.parse(
  JSON.parse(fs.readFileSync(path.join(dataDir, 'asset-registry.json'), 'utf8'))
);

const rooms = new Map<string, ZoneRoom>();
for (const zone of worldManifest.zones) {
  rooms.set(zone.id, new ZoneRoom(zone, assetRegistry));
}

const PORT = Number(process.env.PORT ?? 3001);
const TICK_RATE = 20;

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        status: 'ok',
        world: worldManifest.worldName,
        zones: Array.from(rooms.values()).map((r) => ({
          id: r.zone.id,
          type: r.zone.zoneType,
          players: r.playerCount,
        })),
      })
    );
    return;
  }
  res.writeHead(404);
  res.end('Final Quest Multiplayer Server');
});

const wss = new WebSocketServer({ server });

let nextSessionSeq = 1;

wss.on('connection', (ws) => {
  const playerId = `p_${nextSessionSeq++}`;
  let currentRoom: ZoneRoom | null = null;
  let playerName = `冒险者#${nextSessionSeq - 1}`;
  let characterAssetId = 'char_vanguard';

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString()) as ClientMessage;
      const now = Date.now();

      if (msg.type === 'join') {
        playerName = msg.name || playerName;
        characterAssetId = msg.characterAssetId || characterAssetId;
        const targetRoom = rooms.get(msg.zoneId) ?? rooms.get(worldManifest.defaultZoneId)!;
        currentRoom?.removePlayer(playerId);
        currentRoom = targetRoom;
        currentRoom.addPlayer(playerId, ws, playerName, characterAssetId);
        const welcome: ServerMessage = {
          type: 'welcome',
          playerId,
          zoneId: currentRoom.zone.id,
          tickRate: TICK_RATE,
        };
        ws.send(JSON.stringify(welcome));
        return;
      }

      if (!currentRoom) return;

      if (msg.type === 'switch_zone') {
        const nextRoom = rooms.get(msg.zoneId);
        if (!nextRoom) return;
        currentRoom.removePlayer(playerId);
        currentRoom = nextRoom;
        currentRoom.addPlayer(playerId, ws, playerName, characterAssetId, msg.spawn);
        ws.send(
          JSON.stringify({
            type: 'welcome',
            playerId,
            zoneId: currentRoom.zone.id,
            tickRate: TICK_RATE,
          } satisfies ServerMessage)
        );
        return;
      }

      if (msg.type === 'move') {
        currentRoom.updatePlayerMove(playerId, msg.x, msg.y, msg.z, msg.yaw, msg.anim);
      } else if (msg.type === 'cast_skill') {
        currentRoom.handleCastSkill(
          playerId,
          msg.skillId,
          msg.yaw,
          msg.supportGems,
          now,
          msg.targetX,
          msg.targetZ
        );
      } else if (msg.type === 'dodge') {
        currentRoom.handleDodge(playerId, msg.yaw, now);
      } else if (msg.type === 'parry') {
        currentRoom.handleParry(playerId, now);
      } else if (msg.type === 'pickup_loot') {
        currentRoom.handlePickupLoot(playerId, msg.lootId);
      } else if (msg.type === 'chat') {
        currentRoom.broadcastChat(playerName, msg.text);
      }
    } catch {
      // Ignore malformed client payloads
    }
  });

  ws.on('close', () => {
    currentRoom?.removePlayer(playerId);
  });
});

let lastTick = Date.now();
setInterval(() => {
  const now = Date.now();
  const dtSec = Math.min(0.1, (now - lastTick) / 1000);
  lastTick = now;
  for (const room of rooms.values()) {
    room.tick(dtSec, now);
  }
}, Math.round(1000 / TICK_RATE));

server.listen(PORT, () => {
  console.log(`[Final Quest Server] Listening on ws://localhost:${PORT} (health: http://localhost:${PORT}/health)`);
});
