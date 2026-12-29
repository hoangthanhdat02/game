import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';
import { SOCKET_EVENTS, type PlayerRoomView } from '@cafe-spy/shared';
import { AppModule } from '../src/app.module';

describe('Cafe Spy API & WebSocket Multi-Phone E2E', () => {
  let app: INestApplication;
  let baseUrl: string;
  const sockets: Socket[] = [];

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');
    baseUrl = await app.getUrl();
  });

  afterEach(() => {
    while (sockets.length > 0) {
      const sock = sockets.pop();
      sock?.disconnect();
    }
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves /health, /ready, and /v1/categories cleanly', async () => {
    const health = await request(app.getHttpServer()).get('/health').expect(200);
    expect(health.body.status).toBe('ok');
    expect(health.headers['x-request-id']).toMatch(/^req_/);

    const ready = await request(app.getHttpServer()).get('/ready').expect(200);
    expect(ready.body.status).toBe('ready');
    expect(ready.body.wordPairsCount).toBeGreaterThanOrEqual(125);

    const categories = await request(app.getHttpServer())
      .get('/v1/categories')
      .expect(200);
    expect(categories.body.data).toHaveLength(7);
  });

  it('enforces validation, auth (401), and host authorization (403) with uniform error envelope', async () => {
    const badCreate = await request(app.getHttpServer())
      .post('/v1/rooms')
      .send({ hostName: '', maxPlayers: 99, extraField: 'hack' })
      .expect(400);

    expect(badCreate.body.error.code).toBe('VALIDATION_ERROR');
    expect(badCreate.body.error.requestId).toBeDefined();

    const createRes = await request(app.getHttpServer())
      .post('/v1/rooms')
      .send({
        hostName: 'Tuấn',
        avatarId: 'barista',
        drinkId: 'ca-phe-sua',
        maxPlayers: 4,
      })
      .expect(201);

    const { roomCode } = createRes.body;

    // Unauthenticated mutation -> 401
    const unauth = await request(app.getHttpServer())
      .patch(`/v1/rooms/${roomCode}/settings`)
      .send({ maxPlayers: 5 })
      .expect(401);
    expect(unauth.body.error.code).toBe('MISSING_PLAYER_TOKEN');

    // Join as guest and attempt host-only settings change -> 403
    const guestRes = await request(app.getHttpServer())
      .post(`/v1/rooms/${roomCode}/join`)
      .send({
        playerName: 'Hương',
        avatarId: 'glasses',
        drinkId: 'tra-dao',
      })
      .expect(201);

    const forbidden = await request(app.getHttpServer())
      .patch(`/v1/rooms/${roomCode}/settings`)
      .set('Authorization', `Bearer ${guestRes.body.playerToken}`)
      .send({ maxPlayers: 6 })
      .expect(403);
    expect(forbidden.body.error.code).toBe('HOST_ONLY_ACTION');
  });

  it('runs a multi-phone real-time game over Socket.IO with strict per-phone secret isolation', async () => {
    const hostRes = await request(app.getHttpServer())
      .post('/v1/rooms')
      .send({
        hostName: 'Chủ Quán',
        avatarId: 'barista',
        drinkId: 'ca-phe-sua',
        maxPlayers: 4,
        category: 'CAFE_DRINKS',
        firstTurnMode: 'CIVILIAN_FIRST',
      })
      .expect(201);

    const roomCode: string = hostRes.body.roomCode;
    const players: Array<{ name: string; id: string; token: string }> = [
      {
        name: 'Chủ Quán',
        id: hostRes.body.playerId,
        token: hostRes.body.playerToken,
      },
    ];

    for (const guestName of ['Khách B', 'Khách C', 'Khách D']) {
      const joined = await request(app.getHttpServer())
        .post(`/v1/rooms/${roomCode}/join`)
        .send({
          playerName: guestName,
          avatarId: 'bucket-hat',
          drinkId: 'bac-xiu',
        })
        .expect(201);
      players.push({
        name: guestName,
        id: joined.body.playerId,
        token: joined.body.playerToken,
      });
    }

    // Connect 4 distinct mobile phone WebSocket sessions
    const latestViewByPlayer = new Map<string, PlayerRoomView>();

    await Promise.all(
      players.map(
        (p) =>
          new Promise<void>((resolve, reject) => {
            const client = io(baseUrl, {
              transports: ['websocket'],
              forceNew: true,
            });
            sockets.push(client);

            client.on('connect_error', reject);
            client.on(SOCKET_EVENTS.ROOM_STATE_UPDATED, (view: PlayerRoomView) => {
              latestViewByPlayer.set(p.id, view);
              if (view.myPlayerId === p.id) {
                resolve();
              }
            });
            client.on('connect', () => {
              client.emit(SOCKET_EVENTS.JOIN_ROOM_CHANNEL, {
                roomCode,
                playerToken: p.token,
              });
            });
          }),
      ),
    );

    // Start game -> every phone receives its own secret card and zero leaked roles
    await request(app.getHttpServer())
      .post(`/v1/rooms/${roomCode}/start`)
      .set('Authorization', `Bearer ${players[0]!.token}`)
      .send({})
      .expect(200);

    await new Promise((r) => setTimeout(r, 60));

    const observedWords = new Set<string>();
    for (const p of players) {
      const view = latestViewByPlayer.get(p.id)!;
      expect(view.phase).toBe('ROLE_REVEAL');
      expect(view.myPlayerId).toBe(p.id);
      expect(view.mySecret?.kind).toBe('WORD');
      if (view.mySecret?.kind === 'WORD') {
        observedWords.add(view.mySecret.word);
      }
      // Ensure NO player seat leaks role or word during active round
      for (const seat of view.players) {
        expect(seat.revealedRole).toBeNull();
        expect(seat.revealedWord).toBeNull();
      }
    }
    // Civilians got one word, Spy got the similar sibling word -> exactly 2 distinct words across 4 phones
    expect(observedWords.size).toBe(2);

    // All 4 phones mark ready -> transitions to SPEAKING
    for (const p of players) {
      await request(app.getHttpServer())
        .post(`/v1/rooms/${roomCode}/ready`)
        .set('Authorization', `Bearer ${p.token}`)
        .expect(200);
    }

    const hostSpeakingViewRes = await request(app.getHttpServer())
      .get(`/v1/rooms/${roomCode}`)
      .set('Authorization', `Bearer ${players[0]!.token}`)
      .expect(200);

    const speakingRoom: PlayerRoomView = hostSpeakingViewRes.body.room;
    expect(speakingRoom.phase).toBe('SPEAKING');
    if (speakingRoom.phase !== 'SPEAKING') {
      throw new Error('Expected SPEAKING phase');
    }

    const tokenById = new Map(players.map((p) => [p.id, p.token]));
    for (const speakerId of speakingRoom.speakingOrderIds) {
      await request(app.getHttpServer())
        .post(`/v1/rooms/${roomCode}/turn`)
        .set('Authorization', `Bearer ${tokenById.get(speakerId)!}`)
        .send({ clueText: 'Có đá mát lạnh' })
        .expect(200);
    }

    // Identify who got the minority word (the Spy) and have Civilians vote them out!
    const wordCounts = new Map<string, string[]>();
    for (const p of players) {
      const res = await request(app.getHttpServer())
        .get(`/v1/rooms/${roomCode}`)
        .set('Authorization', `Bearer ${p.token}`)
        .expect(200);
      const v: PlayerRoomView = res.body.room;
      expect(v.phase).toBe('VOTING');
      if (v.mySecret?.kind === 'WORD') {
        const arr = wordCounts.get(v.mySecret.word) ?? [];
        arr.push(p.id);
        wordCounts.set(v.mySecret.word, arr);
      }
    }

    let spyId = '';
    let civilianId = '';
    for (const [, holderIds] of wordCounts.entries()) {
      if (holderIds.length === 1) {
        spyId = holderIds[0]!;
      } else {
        civilianId = holderIds[0]!;
      }
    }

    for (const p of players) {
      const targetPlayerId = p.id === spyId ? civilianId : spyId;
      await request(app.getHttpServer())
        .post(`/v1/rooms/${roomCode}/vote`)
        .set('Authorization', `Bearer ${p.token}`)
        .send({ targetPlayerId })
        .expect(200);
    }

    const gameOverRes = await request(app.getHttpServer())
      .get(`/v1/rooms/${roomCode}`)
      .set('Authorization', `Bearer ${players[0]!.token}`)
      .expect(200);

    const gameOverRoom: PlayerRoomView = gameOverRes.body.room;
    expect(gameOverRoom.phase).toBe('GAME_OVER');
    if (gameOverRoom.phase === 'GAME_OVER') {
      expect(gameOverRoom.summary.winningTeam).toBe('CIVILIAN');
      expect(gameOverRoom.players.every((s) => s.revealedRole !== null)).toBe(true);
    }
  });
});
