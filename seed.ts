import { db } from './src/lib/db'

const TEAM_COLORS = [
  '#22c55e', '#ef4444', '#3b82f6', '#f59e0b',
  '#8b5cf6', '#ec4899', '#06b6d4', '#f97316',
  '#14b8a6', '#6366f1', '#d946ef', '#84cc16',
]

const TEAMS = [
  { name: 'Águilas Verdes', shortName: 'AGV' },
  { name: 'Leones Rojos', shortName: 'LNR' },
  { name: 'Delfines Azules', shortName: 'DLA' },
  { name: 'Tigres Dorados', shortName: 'TGD' },
  { name: 'Halcones Violeta', shortName: 'HCV' },
  { name: 'Panteras Rosas', shortName: 'PNR' },
  { name: 'Tiburones Celestes', shortName: 'TBC' },
  { name: 'Osos Naranjas', shortName: 'OSN' },
  { name: 'Cocodrilos Turquesa', shortName: 'CCT' },
  { name: 'Lobos Índigo', shortName: 'LBI' },
  { name: 'Zorras Magenta', shortName: 'ZRM' },
  { name: 'Búhos Lima', shortName: 'BHL' },
]

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function randomPick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

async function main() {
  console.log('Seeding database...')

  // Clean up
  await db.matchEvent.deleteMany()
  await db.match.deleteMany()
  await db.player.deleteMany()
  await db.team.deleteMany()
  await db.league.deleteMany()

  // Create league
  const league = await db.league.create({
    data: { name: 'Liga Premier 2025', season: '2025' },
  })

  // Create teams
  const teams = []
  for (let i = 0; i < TEAMS.length; i++) {
    const team = await db.team.create({
      data: {
        name: TEAMS[i].name,
        shortName: TEAMS[i].shortName,
        color: TEAM_COLORS[i],
        leagueId: league.id,
      },
    })
    teams.push(team)
  }

  // Create all players using createMany
  const FIRST_NAMES = [
    'Carlos', 'Miguel', 'Juan', 'Andrés', 'Luis', 'Diego', 'Fernando', 'Rafael',
    'Javier', 'Pablo', 'Sergio', 'Antonio', 'Roberto', 'Eduardo', 'Marco', 'Alejandro',
    'Cristian', 'Daniel', 'Héctor', 'Mario', 'Óscar', 'Pedro', 'Ricardo', 'Tomás',
    'Víctor', 'Gabriel', 'Emilio', 'Francisco', 'Ignacio', 'Jorge',
  ]
  const LAST_NAMES = [
    'García', 'Rodríguez', 'Hernández', 'López', 'Martínez', 'González', 'Pérez',
    'Sánchez', 'Ramírez', 'Torres', 'Flores', 'Rivera', 'Gómez', 'Díaz', 'Cruz',
    'Morales', 'Reyes', 'Gutiérrez', 'Ortiz', 'Ramos', 'Vargas', 'Castro', 'Romero',
    'Medina', 'Chávez', 'Mendoza', 'Herrera', 'Aguilar', 'Jiménez', 'Ruiz',
  ]
  const NATIONALITIES = ['Mexicano', 'Colombiano', 'Argentino', 'Brasileño', 'Español', 'Chileno', 'Uruguayo', 'Ecuatoriano']

  const POSITION_COUNTS: [string, number][] = [['GK', 2], ['DEF', 5], ['MID', 6], ['FWD', 5]]

  for (const team of teams) {
    const playerData: any[] = []
    let num = 1
    for (const [pos, count] of POSITION_COUNTS) {
      for (let j = 0; j < count; j++) {
        const age = pos === 'GK' ? randomInt(25, 37) : pos === 'DEF' ? randomInt(22, 34) : pos === 'MID' ? randomInt(20, 33) : randomInt(19, 32)
        const birthYear = 2025 - age
        playerData.push({
          firstName: FIRST_NAMES[(teams.indexOf(team) * 18 + num - 1) % FIRST_NAMES.length],
          lastName: LAST_NAMES[(teams.indexOf(team) * 18 + num - 1 + 7) % LAST_NAMES.length],
          number: num,
          position: pos,
          birthDate: new Date(`${birthYear}-${String(randomInt(1, 12)).padStart(2, '0')}-${String(randomInt(1, 28)).padStart(2, '0')}`),
          nationality: randomPick(NATIONALITIES),
          teamId: team.id,
        })
        num++
      }
    }
    await db.player.createMany({ data: playerData })
  }

  console.log('Teams and players created')

  // Generate round-robin schedule
  const n = teams.length
  const teamIndices = Array.from({ length: n }, (_, i) => i)
  const rounds: [number, number][][] = []

  for (let round = 0; round < n - 1; round++) {
    const roundMatches: [number, number][] = []
    for (let match = 0; match < n / 2; match++) {
      roundMatches.push([teamIndices[match], teamIndices[n - 1 - match]])
    }
    rounds.push(roundMatches)
    const last = teamIndices.pop()!
    teamIndices.splice(1, 0, last)
  }

  // Get all players for event creation
  const allPlayers = await db.player.findMany()

  // Create matches round by round
  for (let r = 0; r < rounds.length; r++) {
    const roundMatches = rounds[r]
    const roundNum = r + 1
    const isFinished = roundNum <= 10
    const isLive = roundNum === 11

    const matchData: any[] = []
    const baseDate = new Date('2025-01-10')
    baseDate.setDate(baseDate.getDate() + r * 7)

    for (const [homeIdx, awayIdx] of roundMatches) {
      let homeScore = 0, awayScore = 0, status = 'SCHEDULED'
      if (isFinished) { homeScore = randomInt(0, 4); awayScore = randomInt(0, 3); status = 'FINISHED' }
      else if (isLive) { homeScore = randomInt(0, 2); awayScore = randomInt(0, 2); status = 'LIVE' }

      const matchDate = new Date(baseDate)
      matchDate.setHours(randomInt(12, 20), randomInt(0, 59))

      matchData.push({
        round: roundNum,
        date: matchDate,
        status,
        homeScore,
        awayScore,
        homeTeamId: teams[homeIdx].id,
        awayTeamId: teams[awayIdx].id,
        leagueId: league.id,
      })
    }

    await db.match.createMany({ data: matchData })

    // Create events for finished/live matches
    if (isFinished || isLive) {
      const roundMatchRecords = await db.match.findMany({ where: { round: roundNum, leagueId: league.id } })
      const eventData: any[] = []

      for (const matchRecord of roundMatchRecords) {
        const homePlayers = allPlayers.filter(p => p.teamId === matchRecord.homeTeamId)
        const awayPlayers = allPlayers.filter(p => p.teamId === matchRecord.awayTeamId)
        const fieldPlayers = (tid: string) => allPlayers.filter(p => p.teamId === tid && p.position !== 'GK')

        // Goals + assists
        for (let g = 0; g < matchRecord.homeScore; g++) {
          const scorer = randomPick(fieldPlayers(matchRecord.homeTeamId))
          if (scorer) {
            eventData.push({ matchId: matchRecord.id, playerId: scorer.id, eventType: 'GOAL', minute: randomInt(1, 90) })
            if (Math.random() > 0.4) {
              const assister = randomPick(fieldPlayers(matchRecord.homeTeamId).filter(p => p.id !== scorer.id))
              if (assister) eventData.push({ matchId: matchRecord.id, playerId: assister.id, eventType: 'ASSIST', minute: randomInt(1, 90) })
            }
          }
        }
        for (let g = 0; g < matchRecord.awayScore; g++) {
          const scorer = randomPick(fieldPlayers(matchRecord.awayTeamId))
          if (scorer) {
            eventData.push({ matchId: matchRecord.id, playerId: scorer.id, eventType: 'GOAL', minute: randomInt(1, 90) })
            if (Math.random() > 0.4) {
              const assister = randomPick(fieldPlayers(matchRecord.awayTeamId).filter(p => p.id !== scorer.id))
              if (assister) eventData.push({ matchId: matchRecord.id, playerId: assister.id, eventType: 'ASSIST', minute: randomInt(1, 90) })
            }
          }
        }

        // Yellow cards
        const yellowCount = randomInt(0, 4)
        for (let y = 0; y < yellowCount; y++) {
          const player = randomPick([...homePlayers, ...awayPlayers])
          eventData.push({ matchId: matchRecord.id, playerId: player.id, eventType: 'YELLOW_CARD', minute: randomInt(1, 90) })
        }

        // Red cards
        if (Math.random() > 0.8) {
          const player = randomPick([...homePlayers, ...awayPlayers])
          eventData.push({ matchId: matchRecord.id, playerId: player.id, eventType: 'RED_CARD', minute: randomInt(1, 90) })
        }
      }

      // Batch insert events
      if (eventData.length > 0) {
        await db.matchEvent.createMany({ data: eventData })
      }
    }

    console.log(`Round ${roundNum} created`)
  }

  console.log('Seeding complete!')
  const matchCount = await db.match.count()
  const eventCount = await db.matchEvent.count()
  console.log(`Created 12 teams, 216 players, ${matchCount} matches, ${eventCount} events`)
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(async () => { await db.$disconnect() })
