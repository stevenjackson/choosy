import { describe, expect, it } from 'vitest';
import { parseExport } from './parseExport';
import oneGameExport from './fixtures/one-game-export.json';

describe('parseExport', () => {
	it('throws when the export has no games', () => {
		const exportFile = { games: [] };

		expect(() => parseExport(exportFile)).toThrow(/no games/i);
	});

	it('only selects owned games', () => {
		const exportFile = {
			games: [
				{
					name: 'Owned',
					bggId: 1,
					minPlayerCount: 2,
					maxPlayerCount: 4,
					minPlayTime: 30,
					maxPlayTime: 60,
					isExpansion: 0,
					isBaseGame: 1,
					copies: [{ statusOwned: true }]
				},
				{
					name: 'Wishlist',
					bggId: 2,
					minPlayerCount: 2,
					maxPlayerCount: 4,
					minPlayTime: 30,
					maxPlayTime: 60,
					isExpansion: 0,
					isBaseGame: 1,
					copies: [{ statusOwned: false }]
				}
			]
		};

		expect(parseExport(exportFile).map((game) => game.name)).toEqual(['Owned']);
	});

	it('only selects base games', () => {
		const exportFile = {
			games: [
				{
					name: 'Base',
					bggId: 1,
					minPlayerCount: 2,
					maxPlayerCount: 4,
					minPlayTime: 30,
					maxPlayTime: 60,
					minAge: 10,
					isExpansion: 0,
					isBaseGame: 1,
					copies: [{ statusOwned: true }]
				},
				{
					name: 'Owned expansion',
					bggId: 2,
					minPlayerCount: 2,
					maxPlayerCount: 4,
					minPlayTime: 30,
					maxPlayTime: 60,
					minAge: 10,
					isExpansion: 1,
					isBaseGame: 0,
					copies: [{ statusOwned: true }]
				}
			]
		};

		expect(parseExport(exportFile).map((game) => game.name)).toEqual(['Base']);
	});

	it('parses a file with one game into one game', () => {
		expect(parseExport(oneGameExport)).toEqual([
			{
				bggId: 173346,
				name: '7 Wonders Duel',
				minPlayers: 2,
				maxPlayers: 2,
				minMinutes: 30,
				maxMinutes: 30,
				minAge: 10
			}
		]);
	});
});
