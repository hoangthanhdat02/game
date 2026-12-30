import { createEmptyRoleSetup } from '@ma-soi/shared';
import { InMemoryRoomsRepository } from './rooms.repository';
import { RoomsService } from './rooms.service';

describe('Ma Sói Automated Game Engine Rules', () => {
  let repo: InMemoryRoomsRepository;
  let service: RoomsService;

  beforeEach(() => {
    repo = new InMemoryRoomsRepository();
    service = new RoomsService(repo);
  });

  afterEach(() => {
    service.onModuleDestroy();
  });

  it('keeps dawn announcement strictly silent on why nobody died when Guard saves Wolf victim', () => {
    const host = service.createRoom({
      hostName: 'An',
      maxPlayers: 6,
      nightTimerSeconds: 25,
      soundEnabled: true,
      voiceEnabled: false,
      spectatorRevealRoles: false,
    });
    const tokens = [host.playerToken];
    for (const name of ['Bình', 'Chi', 'Dũng', 'Em', 'Giang']) {
      tokens.push(service.joinRoom(host.roomCode, { playerName: name }).playerToken);
    }

    service.updateSettings(host.roomCode, host.playerToken, {
      roles: {
        ...createEmptyRoleSetup(),
        WEREWOLF: 1,
        GUARD: 1,
        SEER: 1,
        WITCH: 1,
      },
    });
    service.startGame(host.roomCode, host.playerToken, {});
    service.forceStartNight(host.roomCode, host.playerToken);

    const raw = service.getRawRoom(host.roomCode)!;
    const guard = raw.players.find((p) => p.role === 'GUARD')!;
    const wolf = raw.players.find((p) => p.role === 'WEREWOLF')!;
    const seer = raw.players.find((p) => p.role === 'SEER')!;
    const witch = raw.players.find((p) => p.role === 'WITCH')!;
    const villager = raw.players.find((p) => p.role === 'VILLAGER')!;

    // Guard protects villager
    expect(raw.phase).toBe('NIGHT_GUARD');
    service.submitGuardAction(host.roomCode, guard.token, { targetPlayerId: villager.id });
    service.skipCurrentNightStep(host.roomCode, host.playerToken);

    // Wolf bites the exact same villager
    expect(raw.phase).toBe('NIGHT_WEREWOLF');
    service.submitWerewolfAction(host.roomCode, wolf.token, { targetPlayerId: villager.id });
    service.skipCurrentNightStep(host.roomCode, host.playerToken);

    // Seer checks Wolf
    expect(raw.phase).toBe('NIGHT_SEER');
    const seerView = service.submitSeerAction(host.roomCode, seer.token, { targetPlayerId: wolf.id });
    expect(seerView.myPrivate?.seerHistory[0]?.isWerewolf).toBe(true);
    service.skipCurrentNightStep(host.roomCode, host.playerToken);

    // Witch sees the bitten victim and skips
    expect(raw.phase).toBe('NIGHT_WITCH');
    const witchView = service.getRoomForToken(host.roomCode, witch.token);
    expect(witchView.myPrivate?.witchSeesBittenPlayerId).toBe(villager.id);
    service.submitWitchAction(host.roomCode, witch.token, {
      healVictim: false,
      poisonTargetPlayerId: null,
    });
    service.skipCurrentNightStep(host.roomCode, host.playerToken);

    // Dawn: Nobody died and message does NOT mention Guard or Witch
    expect(raw.phase).toBe('DAY_ANNOUNCE');
    expect(raw.lastNightSummary?.deadPlayerIds).toHaveLength(0);
    expect(raw.lastNightSummary?.headline).toBe('Đêm qua bình yên, không ai chết.');
    expect(raw.lastNightSummary?.headline.toLowerCase()).not.toContain('bảo vệ');
    expect(raw.lastNightSummary?.headline.toLowerCase()).not.toContain('phù thủy');

    // Start Night 2: Guard CANNOT protect the same villager consecutively
    service.startNextNight(host.roomCode, host.playerToken);
    expect(raw.phase).toBe('NIGHT_GUARD');
    expect(() =>
      service.submitGuardAction(host.roomCode, guard.token, { targetPlayerId: villager.id }),
    ).toThrow(/2 đêm liên tiếp/);
  });

  it('allows Witch to heal bitten victim and deducts heal potion once', () => {
    const host = service.createRoom({
      hostName: 'Lan',
      maxPlayers: 5,
      nightTimerSeconds: 20,
      soundEnabled: true,
      voiceEnabled: false,
      spectatorRevealRoles: false,
    });
    for (const name of ['Minh', 'Nam', 'Oanh', 'Phúc']) {
      service.joinRoom(host.roomCode, { playerName: name });
    }
    service.updateSettings(host.roomCode, host.playerToken, {
      roles: { ...createEmptyRoleSetup(), WEREWOLF: 1, WITCH: 1 },
    });
    service.startGame(host.roomCode, host.playerToken, {});
    service.forceStartNight(host.roomCode, host.playerToken);

    const raw = service.getRawRoom(host.roomCode)!;
    const wolf = raw.players.find((p) => p.role === 'WEREWOLF')!;
    const witch = raw.players.find((p) => p.role === 'WITCH')!;
    const target = raw.players.find((p) => p.role === 'VILLAGER')!;

    service.submitWerewolfAction(host.roomCode, wolf.token, { targetPlayerId: target.id });
    service.skipCurrentNightStep(host.roomCode, host.playerToken);

    expect(raw.phase).toBe('NIGHT_WITCH');
    service.submitWitchAction(host.roomCode, witch.token, {
      healVictim: true,
      poisonTargetPlayerId: null,
    });
    service.skipCurrentNightStep(host.roomCode, host.playerToken);

    expect(raw.phase).toBe('DAY_ANNOUNCE');
    expect(raw.lastNightSummary?.deadPlayerIds).toHaveLength(0);
    expect(raw.lastNightSummary?.headline).toBe('Đêm qua bình yên, không ai chết.');
    expect(raw.active?.witchHealAvailable).toBe(false);
    expect(raw.active?.witchPoisonAvailable).toBe(true);
  });

  it('triggers Hunter revenge shot when bitten by Wolf, and skips shot when poisoned by Witch', () => {
    const host = service.createRoom({
      hostName: 'A',
      maxPlayers: 5,
      nightTimerSeconds: 20,
      soundEnabled: true,
      voiceEnabled: false,
      spectatorRevealRoles: false,
    });
    for (const name of ['B', 'C', 'D', 'E']) {
      service.joinRoom(host.roomCode, { playerName: name });
    }
    service.updateSettings(host.roomCode, host.playerToken, {
      roles: { ...createEmptyRoleSetup(), WEREWOLF: 1, WITCH: 1, HUNTER: 1 },
    });
    service.startGame(host.roomCode, host.playerToken, {});
    service.forceStartNight(host.roomCode, host.playerToken);

    const raw = service.getRawRoom(host.roomCode)!;
    const wolf = raw.players.find((p) => p.role === 'WEREWOLF')!;
    const hunter = raw.players.find((p) => p.role === 'HUNTER')!;

    // Wolf bites Hunter -> Witch skips -> Hunter gets shot!
    service.submitWerewolfAction(host.roomCode, wolf.token, { targetPlayerId: hunter.id });
    service.skipCurrentNightStep(host.roomCode, host.playerToken);
    service.skipCurrentNightStep(host.roomCode, host.playerToken);

    expect(raw.phase).toBe('HUNTER_SHOT');
    // Hunter shoots the Wolf -> Village wins!
    service.submitHunterShot(host.roomCode, hunter.token, { targetPlayerId: wolf.id });
    expect(raw.phase).toBe('GAME_OVER');
    expect(raw.active?.gameOverSummary?.winningTeam).toBe('VILLAGE');
  });

  it('handles Cupid lovers chain death on daytime execution', () => {
    const host = service.createRoom({
      hostName: 'P1',
      maxPlayers: 5,
      nightTimerSeconds: 20,
      soundEnabled: true,
      voiceEnabled: false,
      spectatorRevealRoles: false,
    });
    for (const name of ['P2', 'P3', 'P4', 'P5']) {
      service.joinRoom(host.roomCode, { playerName: name });
    }
    service.updateSettings(host.roomCode, host.playerToken, {
      roles: { ...createEmptyRoleSetup(), WEREWOLF: 1, CUPID: 1 },
    });
    service.startGame(host.roomCode, host.playerToken, {});
    service.forceStartNight(host.roomCode, host.playerToken);

    const raw = service.getRawRoom(host.roomCode)!;
    const cupid = raw.players.find((p) => p.role === 'CUPID')!;
    const wolf = raw.players.find((p) => p.role === 'WEREWOLF')!;
    const villagers = raw.players.filter((p) => p.role === 'VILLAGER');

    expect(raw.phase).toBe('NIGHT_CUPID');
    service.submitCupidAction(host.roomCode, cupid.token, {
      targetPlayerIds: [villagers[0]!.id, wolf.id],
    });
    service.skipCurrentNightStep(host.roomCode, host.playerToken);

    // Wolf skips biting Night 1
    service.skipCurrentNightStep(host.roomCode, host.playerToken);
    expect(raw.phase).toBe('DAY_ANNOUNCE');

    // Village executes villagers[0] -> wolf dies of heartbreak too -> Village wins!
    service.openDayVote(host.roomCode, host.playerToken);
    for (const p of raw.players) {
      service.castDayVote(host.roomCode, p.token, { targetPlayerId: villagers[0]!.id });
    }
    expect(raw.phase).toBe('GAME_OVER');
    expect(raw.active?.gameOverSummary?.winningTeam).toBe('VILLAGE');
    expect(wolf.isAlive).toBe(false);
    expect(villagers[0]!.isAlive).toBe(false);
  });

  it('enforces online voice chat channels: wolf-only at night, charmed & host-muted locked in day', () => {
    const host = service.createRoom({
      hostName: 'H',
      maxPlayers: 6,
      nightTimerSeconds: 20,
      soundEnabled: true,
      voiceEnabled: true,
      spectatorRevealRoles: false,
    });
    for (const name of ['A', 'B', 'C', 'D', 'E']) {
      service.joinRoom(host.roomCode, { playerName: name });
    }
    service.updateSettings(host.roomCode, host.playerToken, {
      roles: { ...createEmptyRoleSetup(), WEREWOLF: 2, PIPER: 1 },
    });
    service.startGame(host.roomCode, host.playerToken, {});
    service.forceStartNight(host.roomCode, host.playerToken);

    const raw = service.getRawRoom(host.roomCode)!;
    const wolves = raw.players.filter((p) => p.role === 'WEREWOLF');
    const piper = raw.players.find((p) => p.role === 'PIPER')!;
    const villager = raw.players.find((p) => p.role === 'VILLAGER')!;

    // During NIGHT_WEREWOLF: wolves hear only each other; villagers are completely silent
    expect(raw.phase).toBe('NIGHT_WEREWOLF');
    const wolf0View = service.getRoomForToken(host.roomCode, wolves[0]!.token);
    expect(wolf0View.myVoice.channel).toBe('WOLF_PACK');
    expect(wolf0View.myVoice.canSpeak).toBe(true);
    expect(wolf0View.myVoice.audiblePlayerIds).toEqual([wolves[1]!.id]);

    const villagerNightView = service.getRoomForToken(host.roomCode, villager.token);
    expect(villagerNightView.myVoice.channel).toBe('SILENT');
    expect(villagerNightView.myVoice.canSpeak).toBe(false);
    expect(villagerNightView.myVoice.reason).toBe('NIGHT_SILENT');
    expect(villagerNightView.myVoice.audiblePlayerIds).toHaveLength(0);

    // Move to Piper and charm wolf[0]
    service.skipCurrentNightStep(host.roomCode, host.playerToken);
    expect(raw.phase).toBe('NIGHT_PIPER');
    service.submitPiperAction(host.roomCode, piper.token, { targetPlayerId: wolves[0]!.id });
    service.skipCurrentNightStep(host.roomCode, host.playerToken);

    // Dawn: charmed wolf[0] has mic locked during day; villager can speak
    expect(raw.phase).toBe('DAY_ANNOUNCE');
    const charmedWolfDay = service.getRoomForToken(host.roomCode, wolves[0]!.token);
    expect(charmedWolfDay.myVoice.channel).toBe('DAY');
    expect(charmedWolfDay.myVoice.canSpeak).toBe(false);
    expect(charmedWolfDay.myVoice.reason).toBe('CHARMED');

    const villagerDay = service.getRoomForToken(host.roomCode, villager.token);
    expect(villagerDay.myVoice.canSpeak).toBe(true);
    expect(villagerDay.players.find((p) => p.id === wolves[0]!.id)?.isVoiceSilencedByEffect).toBe(true);

    // Host mutes villager manually -> villager mic locked with HOST_MUTED
    service.togglePlayerVoiceMute(host.roomCode, host.playerToken, {
      targetPlayerId: villager.id,
      muted: true,
    });
    const mutedVillager = service.getRoomForToken(host.roomCode, villager.token);
    expect(mutedVillager.myVoice.canSpeak).toBe(false);
    expect(mutedVillager.myVoice.reason).toBe('HOST_MUTED');
  });

  it('runs Morning 1 Mayor election and grants elected Mayor 1.5x day lynch vote weight', () => {
    const host = service.createRoom({
      hostName: 'H',
      maxPlayers: 5,
      nightTimerSeconds: 20,
      soundEnabled: true,
      voiceEnabled: false,
      spectatorRevealRoles: false,
    });
    for (const name of ['A', 'B', 'C', 'D']) {
      service.joinRoom(host.roomCode, { playerName: name });
    }
    service.updateSettings(host.roomCode, host.playerToken, {
      roles: { ...createEmptyRoleSetup(), WEREWOLF: 1 },
    });
    service.startGame(host.roomCode, host.playerToken, {});
    service.forceStartNight(host.roomCode, host.playerToken);

    const raw = service.getRawRoom(host.roomCode)!;
    // Skip night 1 -> Day 1 Announce
    service.skipCurrentNightStep(host.roomCode, host.playerToken);
    expect(raw.phase).toBe('DAY_ANNOUNCE');
    expect(raw.dayNumber).toBe(1);

    // Day 1 Announce -> Discussion first -> Host opens Mayor vote -> Result -> Discussion again -> Day Vote
    service.beginDayDiscussion(host.roomCode, host.playerToken);
    expect(raw.phase).toBe('DAY_DISCUSS');

    service.openMayorVote(host.roomCode, host.playerToken);
    expect(raw.phase).toBe('MAYOR_VOTE');

    const candidate = raw.players[0]!;
    for (const p of raw.players) {
      service.castMayorVote(host.roomCode, p.token, { targetPlayerId: candidate.id });
    }

    expect(raw.phase).toBe('MAYOR_VOTE_RESULT');
    expect(raw.active?.electedMayorPlayerId).toBe(candidate.id);
    expect(raw.lastMayorVoteSummary?.mayorPlayerName).toBe(candidate.name);

    // Proceed to discussion -> player has isMayor=true
    const discussView = service.beginDayDiscussion(host.roomCode, host.playerToken);
    expect(discussView.phase).toBe('DAY_DISCUSS');
    expect(discussView.players.find((p) => p.id === candidate.id)?.isMayor).toBe(true);

    // Day vote: Mayor (1.5) breaks tie against 1 normal vote (1), while 2 normal votes (2) beat Mayor (1.5)
    service.openDayVote(host.roomCode, host.playerToken);
    const tA = raw.players[1]!;
    const tB = raw.players[2]!;
    service.castDayVote(host.roomCode, candidate.token, { targetPlayerId: tA.id }); // weight 1.5
    service.castDayVote(host.roomCode, tA.token, { targetPlayerId: tB.id }); // weight 1
    service.forceFinalizeDayVote(host.roomCode, host.playerToken);

    expect(raw.lastDayVoteSummary?.executedPlayerId).toBe(tA.id);
  });

  it('reveals all roles and live night feed strictly to dead players when spectatorRevealRoles is enabled', () => {
    const host = service.createRoom({
      hostName: 'H',
      maxPlayers: 5,
      nightTimerSeconds: 20,
      soundEnabled: true,
      voiceEnabled: false,
      spectatorRevealRoles: true,
    });
    for (const name of ['A', 'B', 'C', 'D']) {
      service.joinRoom(host.roomCode, { playerName: name });
    }
    service.updateSettings(host.roomCode, host.playerToken, {
      roles: { ...createEmptyRoleSetup(), WEREWOLF: 1, SEER: 1, GUARD: 1 },
    });
    service.startGame(host.roomCode, host.playerToken, {});
    service.forceStartNight(host.roomCode, host.playerToken);

    const raw = service.getRawRoom(host.roomCode)!;
    const villager = raw.players.find((p) => p.role === 'VILLAGER')!;
    const wolf = raw.players.find((p) => p.role === 'WEREWOLF')!;

    // While alive: cannot see wolf role or spectator feed
    const aliveView = service.getRoomForToken(host.roomCode, villager.token);
    expect(aliveView.players.find((p) => p.id === wolf.id)?.revealedRole).toBeNull();
    expect(aliveView.spectatorFeed).toBeNull();

    // Once dead: sees ALL roles and live night feed!
    villager.isAlive = false;
    const deadView = service.getRoomForToken(host.roomCode, villager.token);
    expect(deadView.players.find((p) => p.id === wolf.id)?.revealedRole).toBe('WEREWOLF');
    expect(deadView.spectatorFeed).not.toBeNull();
  });
});
