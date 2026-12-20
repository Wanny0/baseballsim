import { createNewGame } from './generator';
import { advancePostseason, simulateDays, startNextSeason } from './engine';

const SEASONS = 50;
let state = createNewGame({
  regionId: 'seoul',
  baseName: '드래곤즈',
  shortName: '드래',
  primaryColor: '#2563eb',
  secondaryColor: '#93c5fd',
  emblem: '🐉',
  startTier: 1,
});

const rows: string[] = [];
for (let s = 1; s <= SEASONS; s++) {
  while (state.phase === 'regular') {
    simulateDays(state, 30);
  }
  while (state.phase === 'postseason') {
    advancePostseason(state);
  }
  const latest = state.archives[0];
  const minCash = Math.min(...state.teams.map((t) => t.finances.cash));
  const maxCash = Math.max(...state.teams.map((t) => t.finances.cash));
  const avgRoster = (state.players.filter((p) => p.teamId !== null).length / state.teams.length).toFixed(1);
  if (s === 1 || s === 5 || s === 10 || s === 25 || s === 50) {
    rows.push(
      `Y${latest.year} | AVG=${latest.leagueAvg.toFixed(3)} | ERA=${latest.leagueEra.toFixed(2)} | HR=${latest.leagueHr} | Roster/tm=${avgRoster} | Cash=[${minCash.toFixed(0)}..${maxCash.toFixed(0)}] | Champ=${latest.championName}`,
    );
  }
  startNextSeason(state);
}

console.log('=== 50-Season Headless Balance Test ===');
for (const r of rows) console.log(r);
console.log(`Total archives: ${state.archives.length}, Total legends: ${state.retiredLegends.length}`);
