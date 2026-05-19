import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const TEAM_COLORS = [
  '#dc2626', '#2563eb', '#f97316', '#16a34a',
  '#7c3aed', '#0891b2', '#e11d48', '#ca8a04',
  '#4f46e5', '#059669', '#be185d', '#ea580c',
];

const FIRST_NAMES = [
  'Carlos', 'Luis', 'Miguel', 'Juan', 'Diego', 'Andrés', 'Pablo', 'Fernando',
  'Ricardo', 'Javier', 'Alejandro', 'Roberto', 'Sergio', 'Eduardo', 'Marco',
  'Raúl', 'Gonzalo', 'Daniel', 'Tomás', 'Héctor', 'Óscar', 'Adrián', 'Iván',
  'Emilio', 'Francisco', 'Pedro', 'Antonio', 'Manuel', 'Rafael', 'Cristian',
  'Santiago', 'Mateo', 'Nicolás', 'Gabriel', 'Matías', 'Samuel', 'Leonardo',
  'Facundo', 'Maximiliano', 'Valentín', 'Agustín', 'Thiago', 'Bruno', 'Lucas',
  'Martín', 'Ángel', 'Ignacio', 'Esteban', 'Rodrigo', 'Mario',
  'José', 'Ramón', 'Arturo', 'César', 'Enrique', 'Félix', 'Gustavo', 'Hugo',
  'Ismael', 'Jorge', 'Kristian', 'Lorenzo',
];

const LAST_NAMES = [
  'García', 'Rodríguez', 'Martínez', 'López', 'Hernández', 'González', 'Pérez',
  'Sánchez', 'Ramírez', 'Torres', 'Flores', 'Rivera', 'Gómez', 'Díaz', 'Cruz',
  'Morales', 'Reyes', 'Gutiérrez', 'Ortiz', 'Ramos', 'Vargas', 'Castro', 'Romero',
  'Medina', 'Herrera', 'Aguilar', 'Jiménez', 'Ruiz', 'Álvarez', 'Mendoza',
  'Castillo', 'Espinoza', 'Valencia', 'Delgado', 'Campos', 'Cárdenas', 'Soto',
  'Navarro', 'Ríos', 'Guerrero', 'Salazar', 'Silva', 'Peña', 'Vega',
  'Rojas', 'Luna', 'Márquez', 'Pacheco', 'Cervantes', 'Zúñiga',
  'Colón', 'Domínguez', 'Escobar', 'Fuentes', 'Galindo', 'Ibarra', 'Lara',
  'Montoya', 'Núñez', 'Olivares', 'Padilla', 'Quintero',
];

const NATIONALITIES = [
  'República Dominicana', 'Venezuela', 'Cuba', 'Puerto Rico', 'México',
  'Colombia', 'Panamá', 'Nicaragua', 'Japón', 'Corea del Sur',
  'Estados Unidos', 'Honduras',
];

const BATS_OPTIONS = ['R', 'L', 'S']; // Right, Left, Switch
const THROWS_OPTIONS = ['R', 'L'];

// Baseball positions: P=Pitcher, C=Catcher, 1B, 2B, 3B, SS, LF, CF, RF, DH
const POSITION_CONFIG: { code: string; name: string; count: number }[] = [
  { code: 'P', name: 'Lanzador', count: 8 },     // 8 pitchers per team
  { code: 'C', name: 'Receptor', count: 2 },      // 2 catchers
  { code: '1B', name: 'Primera Base', count: 2 },
  { code: '2B', name: 'Segunda Base', count: 2 },
  { code: '3B', name: 'Tercera Base', count: 2 },
  { code: 'SS', name: 'Campocorto', count: 2 },
  { code: 'LF', name: 'Jardinero Izquierdo', count: 2 },
  { code: 'CF', name: 'Jardinero Central', count: 2 },
  { code: 'RF', name: 'Jardinero Derecho', count: 2 },
  { code: 'DH', name: 'Bateador Designado', count: 2 },
];

const TEAMS_DATA = [
  { name: 'Leones del Caribe', shortName: 'LDC' },
  { name: 'Águilas Metropolitanas', shortName: 'AMT' },
  { name: 'Tigres de Occidente', shortName: 'TDO' },
  { name: 'Tiburones del Norte', shortName: 'TDN' },
  { name: 'Cardenales del Sur', shortName: 'CDS' },
  { name: 'Navegantes del Centro', shortName: 'NDC' },
  { name: 'Bravos de la Costa', shortName: 'BDC' },
  { name: 'Delfines del Valle', shortName: 'DDV' },
  { name: 'Piratas de la Montaña', shortName: 'PDM' },
  { name: 'Caimanes del Llano', shortName: 'CDL' },
  { name: 'Halcones de la Sierra', shortName: 'HDS' },
  { name: 'Toros de la Capital', shortName: 'TDC' },
];

// Baseball event types
const BATTER_EVENTS = ['HIT', 'DOUBLE', 'TRIPLE', 'HOME_RUN', 'RBI', 'STRIKEOUT', 'WALK', 'HIT_BY_PITCH', 'SAC_FLY', 'STOLEN_BASE'];
const PITCHER_EVENTS = ['STRIKEOUT', 'COMPLETE_GAME', 'SHUTOUT', 'SAVE'];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateDate(round: number, gameIndex: number): Date {
  const baseDate = new Date(2025, 3, 1); // April 1, 2025 (baseball season)
  const daysOffset = (round - 1) * 3 + Math.floor(gameIndex / 2); // 3-game series
  const matchDate = new Date(baseDate);
  matchDate.setDate(matchDate.getDate() + daysOffset);
  matchDate.setHours(18 + (gameIndex % 2), 30, 0, 0);
  return matchDate;
}

async function main() {
  // Clean existing data
  await prisma.matchEvent.deleteMany();
  await prisma.match.deleteMany();
  await prisma.player.deleteMany();
  await prisma.team.deleteMany();
  await prisma.league.deleteMany();

  // Create League
  const league = await prisma.league.create({
    data: {
      name: 'Liga de Béisbol Profesional 2025',
      season: '2025',
    },
  });
  console.log(`✅ League created: ${league.name}`);

  // Create Teams
  const teams = [];
  for (let i = 0; i < TEAMS_DATA.length; i++) {
    const teamData = TEAMS_DATA[i];
    const team = await prisma.team.create({
      data: {
        name: teamData.name,
        shortName: teamData.shortName,
        color: TEAM_COLORS[i],
        leagueId: league.id,
      },
    });
    teams.push(team);
    console.log(`✅ Team created: ${team.name}`);
  }

  // Create Players for each team
  const allPlayers = [];
  const allPitchers: { playerId: string; teamId: string }[] = [];
  const allBatters: { playerId: string; teamId: string; position: string }[] = [];

  for (const team of teams) {
    const usedNumbers = new Set<number>();

    for (const posConfig of POSITION_CONFIG) {
      for (let j = 0; j < posConfig.count; j++) {
        let number: number;
        do {
          number = randomInt(1, 99);
        } while (usedNumbers.has(number));
        usedNumbers.add(number);

        const birthYear = randomInt(1990, 2003);
        const birthMonth = randomInt(0, 11);
        const birthDay = randomInt(1, 28);

        const bats = posConfig.code === 'P' ? randomItem(THROWS_OPTIONS) : randomItem(BATS_OPTIONS);
        const throws_ = posConfig.code === 'P' ? randomItem(THROWS_OPTIONS) : (posConfig.code === '1B' ? randomItem(THROWS_OPTIONS) : 'R');

        const player = await prisma.player.create({
          data: {
            firstName: randomItem(FIRST_NAMES),
            lastName: randomItem(LAST_NAMES),
            number,
            position: posConfig.code,
            bats,
            throws: throws_,
            birthDate: new Date(birthYear, birthMonth, birthDay),
            nationality: randomItem(NATIONALITIES),
            teamId: team.id,
          },
        });
        allPlayers.push(player);

        if (posConfig.code === 'P') {
          allPitchers.push({ playerId: player.id, teamId: team.id });
        } else {
          allBatters.push({ playerId: player.id, teamId: team.id, position: posConfig.code });
        }
      }
    }
    console.log(`✅ Players created for ${team.name}`);
  }

  // Generate schedule - each team plays every other team in 3-game series
  // Round-robin: 11 opponents × 3 games = 33 games per team (66 total per team with home/away)
  const numTeams = teams.length;
  const teamIds = teams.map(t => t.id);

  // Create matchups - each pair plays a 3-game series
  let roundNumber = 1;
  const allMatches = [];

  // Generate first half (each team as home vs each opponent)
  for (let i = 0; i < numTeams; i++) {
    for (let j = i + 1; j < numTeams; j++) {
      const homeTeamId = teamIds[i];
      const awayTeamId = teamIds[j];

      for (let gameNum = 0; gameNum < 3; gameNum++) {
        const matchDate = generateDate(roundNumber, gameNum);
        const now = new Date();
        const isFinished = matchDate < now;

        const homeScore = isFinished ? randomInt(0, 8) : 0;
        const awayScore = isFinished ? randomInt(0, 8) : 0;
        const homeHits = isFinished ? randomInt(3, 14) : 0;
        const awayHits = isFinished ? randomInt(3, 14) : 0;
        const homeErrors = isFinished ? randomInt(0, 3) : 0;
        const awayErrors = isFinished ? randomInt(0, 3) : 0;

        const match = await prisma.match.create({
          data: {
            round: roundNumber,
            date: matchDate,
            status: isFinished ? 'FINISHED' : 'SCHEDULED',
            homeScore,
            awayScore,
            homeHits,
            awayHits,
            homeErrors,
            awayErrors,
            innings: 9,
            homeTeamId,
            awayTeamId,
            leagueId: league.id,
          },
        });
        allMatches.push({ match, homeTeamId, awayTeamId, homeScore, awayScore, isFinished });

        // Generate events for finished games
        if (isFinished) {
          const homePitchers = allPitchers.filter(p => p.teamId === homeTeamId);
          const awayPitchers = allPitchers.filter(p => p.teamId === awayTeamId);
          const homeBatters = allBatters.filter(p => p.teamId === homeTeamId);
          const awayBatters = allBatters.filter(p => p.teamId === awayTeamId);

          // Generate batting events for home team
          await generateBatterEvents(match.id, homeBatters, homeScore, 1); // home bats first? no, away bats first (top of inning)
          // Actually in baseball, the home team bats in the bottom of the inning
          // But for simplicity, we'll just generate events

          await generateBatterEvents(match.id, homeBatters, homeScore, randomInt(1, 3));
          await generateBatterEvents(match.id, awayBatters, awayScore, randomInt(1, 3));

          // Generate pitcher events
          await generatePitcherEvents(match.id, homePitchers, homeScore, awayScore);
          await generatePitcherEvents(match.id, awayPitchers, awayScore, homeScore);
        }
      }

      // After every 6 series, increment round
      if ((roundNumber % 6) === 0) {
        // Keep round numbers manageable
      }
      roundNumber++;
    }
  }

  console.log('\n🎉 Seed completed successfully!');
  console.log(`📊 League: ${league.name}`);
  console.log(`👥 Teams: ${teams.length}`);
  console.log(`⚾ Players: ${allPlayers.length} (${allPitchers.length} pitchers, ${allBatters.length} position players)`);
  console.log(`📅 Total matches: ${allMatches.length}`);

  async function generateBatterEvents(matchId: string, batters: { playerId: string; position: string }[], teamScore: number, startInning: number) {
    // Distribute team's runs as events
    let remainingRuns = teamScore;

    // Pick some batters to have hits
    const shuffled = [...batters].sort(() => Math.random() - 0.5);
    const numBattersWithEvents = Math.min(randomInt(4, 9), shuffled.length);

    for (let i = 0; i < numBattersWithEvents; i++) {
      const batter = shuffled[i];
      const inning = randomInt(1, 9);

      // Each batter might have 1-3 events
      const numEvents = randomInt(1, 3);

      for (let e = 0; e < numEvents; e++) {
        let eventType: string;

        if (remainingRuns > 0 && Math.random() > 0.5) {
          // Hit that could lead to a run
          const hitRoll = Math.random();
          if (hitRoll > 0.92 && remainingRuns >= 2) {
            eventType = 'HOME_RUN';
            remainingRuns -= Math.min(randomInt(1, 3), remainingRuns);
          } else if (hitRoll > 0.82) {
            eventType = 'DOUBLE';
          } else if (hitRoll > 0.76) {
            eventType = 'TRIPLE';
          } else {
            eventType = 'HIT';
          }
        } else {
          // Non-hit events
          const eventRoll = Math.random();
          if (eventRoll > 0.6) {
            eventType = 'STRIKEOUT';
          } else if (eventRoll > 0.35) {
            eventType = 'WALK';
          } else if (eventRoll > 0.2) {
            eventType = 'HIT_BY_PITCH';
          } else {
            eventType = 'SAC_FLY';
          }
        }

        const eventInning = randomInt(1, 9);

        await prisma.matchEvent.create({
          data: {
            matchId,
            playerId: batter.playerId,
            eventType,
            inning: eventInning,
          },
        });

        // Add RBI for some events
        if ((eventType === 'HIT' || eventType === 'HOME_RUN' || eventType === 'DOUBLE' || eventType === 'SAC_FLY') && remainingRuns > 0 && Math.random() > 0.4) {
          await prisma.matchEvent.create({
            data: {
              matchId,
              playerId: batter.playerId,
              eventType: 'RBI',
              inning: eventInning,
            },
          });
          remainingRuns--;
        }

        // Stolen base chance
        if (Math.random() > 0.88 && batter.position !== 'C' && batter.position !== '1B' && batter.position !== 'DH') {
          await prisma.matchEvent.create({
            data: {
              matchId,
              playerId: batter.playerId,
              eventType: 'STOLEN_BASE',
              inning: randomInt(1, 9),
            },
          });
        }
      }
    }

    // Make sure we use up remaining runs as RBI events on random batters
    while (remainingRuns > 0) {
      const batter = randomItem(batters);
      await prisma.matchEvent.create({
        data: {
          matchId,
          playerId: batter.playerId,
          eventType: 'RBI',
          inning: randomInt(1, 9),
        },
      });
      remainingRuns--;
    }
  }

  async function generatePitcherEvents(matchId: string, pitchers: { playerId: string; teamId: string }[], teamScore: number, opponentScore: number) {
    // Starting pitcher gets some strikeouts
    const starter = pitchers[0];
    if (starter) {
      const strikeouts = randomInt(2, 10);
      for (let k = 0; k < strikeouts; k++) {
        // These strikeouts are already counted from batters' side, so we don't double-count
        // Instead, we'll add pitcher-specific events
      }

      // Complete game / shutout chance
      if (opponentScore === 0 && Math.random() > 0.6) {
        await prisma.matchEvent.create({
          data: {
            matchId,
            playerId: starter.playerId,
            eventType: 'SHUTOUT',
            inning: 9,
          },
        });
        await prisma.matchEvent.create({
          data: {
            matchId,
            playerId: starter.playerId,
            eventType: 'COMPLETE_GAME',
            inning: 9,
          },
        });
      } else if (Math.random() > 0.75) {
        await prisma.matchEvent.create({
          data: {
            matchId,
            playerId: starter.playerId,
            eventType: 'COMPLETE_GAME',
            inning: 9,
          },
        });
      }
    }

    // Save opportunity for closer
    if (pitchers.length > 1 && teamScore > opponentScore && (teamScore - opponentScore) <= 3 && Math.random() > 0.5) {
      const closer = pitchers[pitchers.length - 1];
      await prisma.matchEvent.create({
        data: {
          matchId,
          playerId: closer.playerId,
          eventType: 'SAVE',
          inning: 9,
        },
      });
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
