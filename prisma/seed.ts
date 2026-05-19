import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const TEAM_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e',
  '#06b6d4', '#8b5cf6', '#ec4899', '#f43f5e',
  '#14b8a6', '#6366f1', '#a855f7', '#d946ef',
];

const FIRST_NAMES = [
  'Carlos', 'Luis', 'Miguel', 'Juan', 'Diego', 'Andrés', 'Pablo', 'Fernando',
  'Ricardo', 'Javier', 'Alejandro', 'Roberto', 'Sergio', 'Eduardo', 'Marco',
  'Raúl', 'Gonzalo', 'Daniel', 'Tomás', 'Héctor', 'Óscar', 'Adrián', 'Iván',
  'Emilio', 'Francisco', 'Pedro', 'Antonio', 'Manuel', 'Rafael', 'Cristian',
  'Santiago', 'Mateo', 'Nicolás', 'Gabriel', 'Matías', 'Samuel', 'Leonardo',
  'Facundo', 'Maximiliano', 'Valentín', 'Agustín', 'Thiago', 'Bruno', 'Lucas',
  'Martín', 'Ángel', 'Ignacio', 'Esteban', 'Rodrigo', 'Mario',
];

const LAST_NAMES = [
  'García', 'Rodríguez', 'Martínez', 'López', 'Hernández', 'González', 'Pérez',
  'Sánchez', 'Ramírez', 'Torres', 'Flores', 'Rivera', 'Gómez', 'Díaz', 'Cruz',
  'Morales', 'Reyes', 'Gutiérrez', 'Ortiz', 'Ramos', 'Vargas', 'Castro', 'Romero',
  'Medina', 'Herrera', 'Aguilar', 'Jiménez', 'Ruiz', 'Álvarez', 'Mendoza',
  'Castillo', 'Espinoza', 'Valencia', 'Delgado', 'Campos', 'Cárdenas', 'Soto',
  'Navarro', 'Ríos', 'Guerrero', 'Salazar', 'Silva', 'Peña', 'Vega',
  'Rojas', 'Luna', 'Márquez', 'Pacheco', 'Cervantes', 'Zúñiga',
];

const NATIONALITIES = [
  'México', 'Argentina', 'Colombia', 'España', 'Brasil', 'Chile',
  'Uruguay', 'Perú', 'Ecuador', 'Venezuela', 'Paraguay', 'Costa Rica',
];

const POSITIONS: { code: string; name: string }[] = [
  { code: 'GK', name: 'Portero' },
  { code: 'DEF', name: 'Defensa' },
  { code: 'MID', name: 'Mediocampista' },
  { code: 'FWD', name: 'Delantero' },
];

const TEAMS_DATA = [
  { name: 'Águilas Rojas', shortName: 'AGR' },
  { name: 'Tigres del Norte', shortName: 'TGN' },
  { name: 'Leones FC', shortName: 'LFC' },
  { name: 'Delfines Azules', shortName: 'DAZ' },
  { name: 'Halcones Dorados', shortName: 'HDO' },
  { name: 'Lobos Unidos', shortName: 'LUN' },
  { name: 'Panteras Negras', shortName: 'PNE' },
  { name: 'Águilas Blancas', shortName: 'ABR' },
  { name: 'Toros Valientes', shortName: 'TVA' },
  { name: 'Pumas Dorados', shortName: 'PDO' },
  { name: 'Rayos Veloces', shortName: 'RVE' },
  { name: 'Vikingos FC', shortName: 'VFC' },
];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateDate(round: number, matchIndex: number): Date {
  const baseDate = new Date(2025, 0, 10); // Jan 10, 2025
  const daysOffset = (round - 1) * 7 + matchIndex;
  const matchDate = new Date(baseDate);
  matchDate.setDate(matchDate.getDate() + daysOffset);
  matchDate.setHours(17 + matchIndex, 0, 0, 0);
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
      name: 'Liga Premier 2025',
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

  // Create Players for each team (18 players per team)
  const allPlayers = [];
  for (const team of teams) {
    const usedNumbers = new Set<number>();
    const positions = [
      ...Array(2).fill('GK'),
      ...Array(5).fill('DEF'),
      ...Array(6).fill('MID'),
      ...Array(5).fill('FWD'),
    ];

    for (let j = 0; j < 18; j++) {
      let number: number;
      do {
        number = randomInt(1, 99);
      } while (usedNumbers.has(number));
      usedNumbers.add(number);

      const birthYear = randomInt(1990, 2004);
      const birthMonth = randomInt(0, 11);
      const birthDay = randomInt(1, 28);

      const player = await prisma.player.create({
        data: {
          firstName: randomItem(FIRST_NAMES),
          lastName: randomItem(LAST_NAMES),
          number,
          position: positions[j],
          birthDate: new Date(birthYear, birthMonth, birthDay),
          nationality: randomItem(NATIONALITIES),
          teamId: team.id,
        },
      });
      allPlayers.push(player);
    }
    console.log(`✅ Players created for ${team.name}`);
  }

  // Generate round-robin schedule (each team plays every other team once)
  const numTeams = teams.length;
  const totalRounds = numTeams - 1; // 11 rounds for 12 teams
  const matchesPerRound = numTeams / 2;

  // Create a round-robin schedule using the circle method
  const teamIds = teams.map((t) => t.id);
  const fixed = teamIds[0];
  const rotating = teamIds.slice(1);

  const allMatches = [];
  for (let round = 1; round <= totalRounds; round++) {
    const roundTeams = [fixed, ...rotating];

    for (let matchIdx = 0; matchIdx < matchesPerRound; matchIdx++) {
      const homeIdx = matchIdx;
      const awayIdx = roundTeams.length - 1 - matchIdx;

      const homeTeamId = roundTeams[homeIdx];
      const awayTeamId = roundTeams[awayIdx];

      // Determine match status based on date
      const matchDate = generateDate(round, matchIdx);
      const now = new Date();
      const isFinished = matchDate < now;

      const homeScore = isFinished ? randomInt(0, 4) : 0;
      const awayScore = isFinished ? randomInt(0, 4) : 0;

      const match = await prisma.match.create({
        data: {
          round,
          date: matchDate,
          status: isFinished ? 'FINISHED' : 'SCHEDULED',
          homeScore,
          awayScore,
          homeTeamId,
          awayTeamId,
          leagueId: league.id,
        },
      });

      allMatches.push(match);

      // Generate match events for finished matches
      if (isFinished) {
        const homePlayers = allPlayers.filter((p) => p.teamId === homeTeamId);
        const awayPlayers = allPlayers.filter((p) => p.teamId === awayTeamId);

        // Generate goals
        for (let g = 0; g < homeScore; g++) {
          const scorer = randomItem(homePlayers.filter((p) => p.position !== 'GK'));
          if (scorer) {
            await prisma.matchEvent.create({
              data: {
                matchId: match.id,
                playerId: scorer.id,
                eventType: 'GOAL',
                minute: randomInt(1, 90),
              },
            });
            // 50% chance of assist
            if (Math.random() > 0.5) {
              const assistPlayer = randomItem(
                homePlayers.filter((p) => p.position !== 'GK' && p.id !== scorer.id)
              );
              if (assistPlayer) {
                await prisma.matchEvent.create({
                  data: {
                    matchId: match.id,
                    playerId: assistPlayer.id,
                    eventType: 'ASSIST',
                    minute: randomInt(1, 90),
                  },
                });
              }
            }
          }
        }

        for (let g = 0; g < awayScore; g++) {
          const scorer = randomItem(awayPlayers.filter((p) => p.position !== 'GK'));
          if (scorer) {
            await prisma.matchEvent.create({
              data: {
                matchId: match.id,
                playerId: scorer.id,
                eventType: 'GOAL',
                minute: randomInt(1, 90),
              },
            });
            if (Math.random() > 0.5) {
              const assistPlayer = randomItem(
                awayPlayers.filter((p) => p.position !== 'GK' && p.id !== scorer.id)
              );
              if (assistPlayer) {
                await prisma.matchEvent.create({
                  data: {
                    matchId: match.id,
                    playerId: assistPlayer.id,
                    eventType: 'ASSIST',
                    minute: randomInt(1, 90),
                  },
                });
              }
            }
          }
        }

        // Yellow cards (0-4 per match)
        const yellowCards = randomInt(0, 4);
        for (let y = 0; y < yellowCards; y++) {
          const player = randomItem([...homePlayers, ...awayPlayers]);
          await prisma.matchEvent.create({
            data: {
              matchId: match.id,
              playerId: player.id,
              eventType: 'YELLOW_CARD',
              minute: randomInt(1, 90),
            },
          });
        }

        // Red cards (0-1 per match)
        if (Math.random() > 0.85) {
          const player = randomItem([...homePlayers, ...awayPlayers]);
          await prisma.matchEvent.create({
            data: {
              matchId: match.id,
              playerId: player.id,
              eventType: 'RED_CARD',
              minute: randomInt(1, 90),
            },
          });
        }
      }
    }

    // Rotate teams for next round
    rotating.push(rotating.shift()!);
    console.log(`✅ Round ${round} matches created`);
  }

  // Also create second leg (reverse home/away)
  for (let round = 1; round <= totalRounds; round++) {
    const roundTeams = [fixed, ...rotating];

    for (let matchIdx = 0; matchIdx < matchesPerRound; matchIdx++) {
      const homeIdx = matchIdx;
      const awayIdx = roundTeams.length - 1 - matchIdx;

      // Reversed home/away
      const awayTeamId = roundTeams[homeIdx];
      const homeTeamId = roundTeams[awayIdx];

      const matchDate = generateDate(round + totalRounds, matchIdx);
      const now = new Date();
      const isFinished = matchDate < now;

      const homeScore = isFinished ? randomInt(0, 4) : 0;
      const awayScore = isFinished ? randomInt(0, 4) : 0;

      const match = await prisma.match.create({
        data: {
          round: round + totalRounds,
          date: matchDate,
          status: isFinished ? 'FINISHED' : 'SCHEDULED',
          homeScore,
          awayScore,
          homeTeamId,
          awayTeamId,
          leagueId: league.id,
        },
      });

      if (isFinished) {
        const homePlayers = allPlayers.filter((p) => p.teamId === homeTeamId);
        const awayPlayers = allPlayers.filter((p) => p.teamId === awayTeamId);

        for (let g = 0; g < homeScore; g++) {
          const scorer = randomItem(homePlayers.filter((p) => p.position !== 'GK'));
          if (scorer) {
            await prisma.matchEvent.create({
              data: {
                matchId: match.id,
                playerId: scorer.id,
                eventType: 'GOAL',
                minute: randomInt(1, 90),
              },
            });
            if (Math.random() > 0.5) {
              const assistPlayer = randomItem(
                homePlayers.filter((p) => p.position !== 'GK' && p.id !== scorer.id)
              );
              if (assistPlayer) {
                await prisma.matchEvent.create({
                  data: {
                    matchId: match.id,
                    playerId: assistPlayer.id,
                    eventType: 'ASSIST',
                    minute: randomInt(1, 90),
                  },
                });
              }
            }
          }
        }

        for (let g = 0; g < awayScore; g++) {
          const scorer = randomItem(awayPlayers.filter((p) => p.position !== 'GK'));
          if (scorer) {
            await prisma.matchEvent.create({
              data: {
                matchId: match.id,
                playerId: scorer.id,
                eventType: 'GOAL',
                minute: randomInt(1, 90),
              },
            });
            if (Math.random() > 0.5) {
              const assistPlayer = randomItem(
                awayPlayers.filter((p) => p.position !== 'GK' && p.id !== scorer.id)
              );
              if (assistPlayer) {
                await prisma.matchEvent.create({
                  data: {
                    matchId: match.id,
                    playerId: assistPlayer.id,
                    eventType: 'ASSIST',
                    minute: randomInt(1, 90),
                  },
                });
              }
            }
          }
        }

        const yellowCards = randomInt(0, 4);
        for (let y = 0; y < yellowCards; y++) {
          const player = randomItem([...homePlayers, ...awayPlayers]);
          await prisma.matchEvent.create({
            data: {
              matchId: match.id,
              playerId: player.id,
              eventType: 'YELLOW_CARD',
              minute: randomInt(1, 90),
            },
          });
        }

        if (Math.random() > 0.85) {
          const player = randomItem([...homePlayers, ...awayPlayers]);
          await prisma.matchEvent.create({
            data: {
              matchId: match.id,
              playerId: player.id,
              eventType: 'RED_CARD',
              minute: randomInt(1, 90),
            },
          });
        }
      }
    }

    rotating.push(rotating.shift()!);
    console.log(`✅ Round ${round + totalRounds} matches created`);
  }

  console.log('\n🎉 Seed completed successfully!');
  console.log(`📊 League: ${league.name}`);
  console.log(`👥 Teams: ${teams.length}`);
  console.log(`⚽ Players: ${allPlayers.length}`);
  console.log(`📅 Total rounds: ${totalRounds * 2}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
