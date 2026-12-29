import { WordsService } from '../words/words.module';
import { InMemoryRoomsRepository } from './rooms.repository';
import { isMatchingSecretWord, RoomsService } from './rooms.service';

describe('RoomsService Domain Engine', () => {
  let repo: InMemoryRoomsRepository;
  let words: WordsService;
  let service: RoomsService;

  beforeEach(() => {
    repo = new InMemoryRoomsRepository();
    words = new WordsService();
    service = new RoomsService(repo, words);
  });

  it('matches Vietnamese secret words forgivingly with case, spacing, and parenthetical aliases', () => {
    expect(isMatchingSecretWord('  bạc   xỉu ', 'Bạc xỉu')).toBe(true);
    expect(isMatchingSecretWord('Bánh sừng bò', 'Bánh sừng bò (Croissant)')).toBe(true);
    expect(isMatchingSecretWord('croissant', 'Bánh sừng bò (Croissant)')).toBe(true);
    expect(isMatchingSecretWord('Cà phê sữa đá', 'Bạc xỉu')).toBe(false);
  });

  it.each([3, 4, 5, 6, 8, 12])(
    'supports flexible player count N=%i from lobby to speaking phase',
    (playerCount) => {
      const created = service.createRoom({
        hostName: 'Chủ Bàn',
        avatarId: 'barista',
        drinkId: 'ca-phe-sua',
        maxPlayers: playerCount,
        category: 'CAFE_DRINKS',
        firstTurnMode: 'CIVILIAN_FIRST',
        voiceEnabled: false,
      });

      const tokens = [created.playerToken];
      for (let i = 2; i <= playerCount; i += 1) {
        const joined = service.joinRoom(created.roomCode, {
          playerName: `Bạn ${i}`,
          avatarId: 'glasses',
          drinkId: 'bac-xiu',
        });
        tokens.push(joined.playerToken);
      }

      const started = service.startGame(created.roomCode, created.playerToken, {});
      expect(started.phase).toBe('ROLE_REVEAL');
      expect(started.players).toHaveLength(playerCount);

      for (const token of tokens) {
        service.markPlayerReady(created.roomCode, token);
      }

      const raw = service.getRawRoom(created.roomCode)!;
      expect(raw.phase).toBe('SPEAKING');
      expect(raw.activeState?.speakingOrderIds).toHaveLength(playerCount);

      const firstSpeakerId = raw.activeState?.speakingOrderIds[0];
      const firstSpeaker = raw.players.find((p) => p.id === firstSpeakerId);
      expect(firstSpeaker?.role).toBe('CIVILIAN');
    },
  );

  it('guarantees Speaker #1 is always CIVILIAN in CIVILIAN_FIRST mode and never MR_WHITE in RANDOM_NO_WHITE mode', () => {
    const created = service.createRoom({
      hostName: 'An',
      avatarId: 'barista',
      drinkId: 'ca-phe-sua',
      maxPlayers: 6,
      category: 'ALL',
      firstTurnMode: 'CIVILIAN_FIRST',
      voiceEnabled: false,
    });

    const tokens = [created.playerToken];
    for (const name of ['Bình', 'Chi', 'Dũng', 'Em', 'Giang']) {
      const j = service.joinRoom(created.roomCode, {
        playerName: name,
        avatarId: 'beret',
        drinkId: 'tra-dao',
      });
      tokens.push(j.playerToken);
    }

    for (let trial = 0; trial < 20; trial += 1) {
      service.startGame(created.roomCode, created.playerToken, {});
      service.forceBeginSpeaking(created.roomCode, created.playerToken);
      const raw = service.getRawRoom(created.roomCode)!;
      const firstId = raw.activeState!.speakingOrderIds[0]!;
      const firstPlayer = raw.players.find((p) => p.id === firstId)!;
      expect(firstPlayer.role).toBe('CIVILIAN');
      service.backToLobby(created.roomCode, created.playerToken);
    }

    service.updateSettings(created.roomCode, created.playerToken, {
      firstTurnMode: 'RANDOM_NO_WHITE',
      mrWhiteCount: 2,
      spyCount: 1,
    });

    for (let trial = 0; trial < 20; trial += 1) {
      service.startGame(created.roomCode, created.playerToken, {});
      service.forceBeginSpeaking(created.roomCode, created.playerToken);
      const raw = service.getRawRoom(created.roomCode)!;
      const firstId = raw.activeState!.speakingOrderIds[0]!;
      const firstPlayer = raw.players.find((p) => p.id === firstId)!;
      expect(firstPlayer.role).not.toBe('MR_WHITE');
      service.backToLobby(created.roomCode, created.playerToken);
    }
  });

  it('handles tie-break voting and Mr. White last-chance victory cleanly', () => {
    const host = service.createRoom({
      hostName: 'Lan',
      avatarId: 'barista',
      drinkId: 'ca-phe-sua',
      maxPlayers: 5,
      category: 'VIET_FOOD',
      firstTurnMode: 'CIVILIAN_FIRST',
      voiceEnabled: false,
    });
    const p2 = service.joinRoom(host.roomCode, {
      playerName: 'Minh',
      avatarId: 'glasses',
      drinkId: 'bac-xiu',
    });
    const p3 = service.joinRoom(host.roomCode, {
      playerName: 'Nam',
      avatarId: 'cap',
      drinkId: 'matcha',
    });
    const p4 = service.joinRoom(host.roomCode, {
      playerName: 'Oanh',
      avatarId: 'bun',
      drinkId: 'tra-dao',
    });
    const p5 = service.joinRoom(host.roomCode, {
      playerName: 'Phúc',
      avatarId: 'hoodie',
      drinkId: 'cacao',
    });

    service.updateSettings(host.roomCode, host.playerToken, {
      spyCount: 1,
      mrWhiteCount: 1,
    });

    service.startGame(host.roomCode, host.playerToken, {});
    service.forceBeginSpeaking(host.roomCode, host.playerToken);

    const allSessions = [host, p2, p3, p4, p5];
    const tokenById = new Map(allSessions.map((s) => [s.playerId, s.playerToken]));

    const rawBefore = service.getRawRoom(host.roomCode)!;
    for (const speakerId of [...rawBefore.activeState!.speakingOrderIds]) {
      service.completeSpeakingTurn(host.roomCode, tokenById.get(speakerId)!, {
        clueText: 'Món này ngon lắm',
      });
    }

    expect(service.getRawRoom(host.roomCode)!.phase).toBe('VOTING');

    const mrWhiteRecord = rawBefore.players.find((p) => p.role === 'MR_WHITE')!;
    const spyRecord = rawBefore.players.find((p) => p.role === 'SPY')!;
    const civilians = rawBefore.players.filter((p) => p.role === 'CIVILIAN');

    // Create a 2-2-1 tie between mrWhite and spy first
    service.castVote(host.roomCode, tokenById.get(civilians[0]!.id)!, {
      targetPlayerId: mrWhiteRecord.id,
    });
    service.castVote(host.roomCode, tokenById.get(civilians[1]!.id)!, {
      targetPlayerId: mrWhiteRecord.id,
    });
    service.castVote(host.roomCode, tokenById.get(civilians[2]!.id)!, {
      targetPlayerId: spyRecord.id,
    });
    service.castVote(host.roomCode, tokenById.get(mrWhiteRecord.id)!, {
      targetPlayerId: spyRecord.id,
    });
    const afterTie = service.castVote(host.roomCode, tokenById.get(spyRecord.id)!, {
      targetPlayerId: civilians[0]!.id,
    });

    expect(afterTie.phase).toBe('VOTING');
    if (afterTie.phase === 'VOTING') {
      expect(afterTie.isTieBreak).toBe(true);
      expect(afterTie.eligibleCandidateIds).toEqual(
        expect.arrayContaining([mrWhiteRecord.id, spyRecord.id]),
      );
    }

    // In tie-break, everyone votes out Mr. White (Mr. White votes for Spy)
    for (const player of rawBefore.players) {
      const target = player.id === mrWhiteRecord.id ? spyRecord.id : mrWhiteRecord.id;
      service.castVote(host.roomCode, tokenById.get(player.id)!, {
        targetPlayerId: target,
      });
    }

    const mrWhiteGuessState = service.getRoomForToken(
      host.roomCode,
      tokenById.get(mrWhiteRecord.id)!,
    );
    expect(mrWhiteGuessState.phase).toBe('MR_WHITE_GUESS');

    const secretCivilianWord = service.getRawRoom(host.roomCode)!.activeState!.deal.civilianWord;
    const finalView = service.submitMrWhiteGuess(
      host.roomCode,
      tokenById.get(mrWhiteRecord.id)!,
      {
        guessWord: secretCivilianWord,
        giveUp: false,
      },
    );

    expect(finalView.phase).toBe('GAME_OVER');
    if (finalView.phase === 'GAME_OVER') {
      expect(finalView.summary.winningTeam).toBe('MR_WHITE');
    }
  });
});
