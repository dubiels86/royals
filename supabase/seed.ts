import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

// ---------------------------------------------------------------------------
// Environment
// ---------------------------------------------------------------------------
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error(
    '❌ Missing environment variables. Please set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.'
  );
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// ---------------------------------------------------------------------------
// Constants – identical to the Prisma seed
// ---------------------------------------------------------------------------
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
  { code: 'P', name: 'Lanzador', count: 8 },
  { code: 'C', name: 'Receptor', count: 2 },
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

const BATTER_EVENTS = ['HIT', 'DOUBLE', 'TRIPLE', 'HOME_RUN', 'RBI', 'STRIKEOUT', 'WALK', 'HIT_BY_PITCH', 'SAC_FLY', 'STOLEN_BASE'];
const PITCHER_EVENTS = ['STRIKEOUT', 'COMPLETE_GAME', 'SHUTOUT', 'SAVE'];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// Event generation helpers – same logic as Prisma seed but returns arrays
// ---------------------------------------------------------------------------

interface BatterRef { playerId: string; position: string }
interface PitcherRef { playerId: string; teamId: string }

function generateBatterEvents(
  matchId: string,
  batters: BatterRef[],
  teamScore: number,
  _startInning: number,
): { match_id: string; player_id: string; event_type: string; inning: number }[] {
  const events: { match_id: string; player_id: string; event_type: string; inning: number }[] = [];
  let remainingRuns = teamScore;

  const shuffled = [...batters].sort(() => Math.random() - 0.5);
  const numBattersWithEvents = Math.min(randomInt(4, 9), shuffled.length);

  for (let i = 0; i < numBattersWithEvents; i++) {
    const batter = shuffled[i];
    const numEvents = randomInt(1, 3);

    for (let e = 0; e < numEvents; e++) {
      let eventType: string;

      if (remainingRuns > 0 && Math.random() > 0.5) {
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

      events.push({
        match_id: matchId,
        player_id: batter.playerId,
        event_type: eventType,
        inning: eventInning,
      });

      // Add RBI for some events
      if (
        (eventType === 'HIT' || eventType === 'HOME_RUN' || eventType === 'DOUBLE' || eventType === 'SAC_FLY') &&
        remainingRuns > 0 &&
        Math.random() > 0.4
      ) {
        events.push({
          match_id: matchId,
          player_id: batter.playerId,
          event_type: 'RBI',
          inning: eventInning,
        });
        remainingRuns--;
      }

      // Stolen base chance
      if (Math.random() > 0.88 && batter.position !== 'C' && batter.position !== '1B' && batter.position !== 'DH') {
        events.push({
          match_id: matchId,
          player_id: batter.playerId,
          event_type: 'STOLEN_BASE',
          inning: randomInt(1, 9),
        });
      }
    }
  }

  // Use up remaining runs as RBI events
  while (remainingRuns > 0) {
    const batter = randomItem(batters);
    events.push({
      match_id: matchId,
      player_id: batter.playerId,
      event_type: 'RBI',
      inning: randomInt(1, 9),
    });
    remainingRuns--;
  }

  return events;
}

function generatePitcherEvents(
  matchId: string,
  pitchers: PitcherRef[],
  teamScore: number,
  opponentScore: number,
): { match_id: string; player_id: string; event_type: string; inning: number }[] {
  const events: { match_id: string; player_id: string; event_type: string; inning: number }[] = [];

  const starter = pitchers[0];
  if (starter) {
    // Complete game / shutout chance
    if (opponentScore === 0 && Math.random() > 0.6) {
      events.push({
        match_id: matchId,
        player_id: starter.playerId,
        event_type: 'SHUTOUT',
        inning: 9,
      });
      events.push({
        match_id: matchId,
        player_id: starter.playerId,
        event_type: 'COMPLETE_GAME',
        inning: 9,
      });
    } else if (Math.random() > 0.75) {
      events.push({
        match_id: matchId,
        player_id: starter.playerId,
        event_type: 'COMPLETE_GAME',
        inning: 9,
      });
    }
  }

  // Save opportunity for closer
  if (
    pitchers.length > 1 &&
    teamScore > opponentScore &&
    teamScore - opponentScore <= 3 &&
    Math.random() > 0.5
  ) {
    const closer = pitchers[pitchers.length - 1];
    events.push({
      match_id: matchId,
      player_id: closer.playerId,
      event_type: 'SAVE',
      inning: 9,
    });
  }

  return events;
}

// ---------------------------------------------------------------------------
// Main seed
// ---------------------------------------------------------------------------
async function main() {
  console.log('🗑️  Cleaning existing data...');

  // Delete in reverse dependency order
  const deleteOrder = ['match_events', 'matches', 'players', 'teams', 'leagues'] as const;
  for (const table of deleteOrder) {
    const { error } = await supabase.from(table).delete().neq('id', '00000000-0000-0000-0000-000000000000');
    if (error) {
      console.warn(`⚠️  Warning deleting from ${table}: ${error.message}`);
    }
  }
  console.log('✅ Existing data cleaned');

  // ── League ──────────────────────────────────────────────────────────────
  const leagueId = crypto.randomUUID();
  const leagueRow = {
    id: leagueId,
    name: 'Liga de Béisbol Profesional 2025',
    season: '2025',
  };

  const { error: leagueError } = await supabase.from('leagues').insert([leagueRow]);
  if (leagueError) {
    console.error('❌ Error inserting league:', leagueError);
    process.exit(1);
  }
  console.log(`✅ League created: ${leagueRow.name}`);

  // ── Teams ───────────────────────────────────────────────────────────────
  const teamIds: string[] = [];
  const teamRows = TEAMS_DATA.map((td, i) => {
    const id = crypto.randomUUID();
    teamIds.push(id);
    return {
      id,
      name: td.name,
      short_name: td.shortName,
      color: TEAM_COLORS[i],
      league_id: leagueId,
    };
  });

  const { error: teamsError } = await supabase.from('teams').insert(teamRows);
  if (teamsError) {
    console.error('❌ Error inserting teams:', teamsError);
    process.exit(1);
  }
  console.log(`✅ Teams created: ${teamRows.length}`);

  // ── Players ─────────────────────────────────────────────────────────────
  const allPitchers: PitcherRef[] = [];
  const allBatters: BatterRef[] = [];
  const allPlayerRows: {
    id: string;
    first_name: string;
    last_name: string;
    number: number;
    position: string;
    bats: string;
    throws: string;
    birth_date: string;
    nationality: string;
    team_id: string;
  }[] = [];

  for (let t = 0; t < TEAMS_DATA.length; t++) {
    const teamId = teamIds[t];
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
        const throws_ =
          posConfig.code === 'P' ? randomItem(THROWS_OPTIONS) : posConfig.code === '1B' ? randomItem(THROWS_OPTIONS) : 'R';

        const playerId = crypto.randomUUID();
        const birthDate = new Date(birthYear, birthMonth, birthDay);

        allPlayerRows.push({
          id: playerId,
          first_name: randomItem(FIRST_NAMES),
          last_name: randomItem(LAST_NAMES),
          number,
          position: posConfig.code,
          bats,
          throws: throws_,
          birth_date: birthDate.toISOString().split('T')[0], // YYYY-MM-DD
          nationality: randomItem(NATIONALITIES),
          team_id: teamId,
        });

        if (posConfig.code === 'P') {
          allPitchers.push({ playerId, teamId });
        } else {
          allBatters.push({ playerId, teamId, position: posConfig.code });
        }
      }
    }
    console.log(`✅ Players created for ${TEAMS_DATA[t].name}`);
  }

  // Batch insert players
  const { error: playersError } = await supabase.from('players').insert(allPlayerRows);
  if (playersError) {
    console.error('❌ Error inserting players:', playersError);
    process.exit(1);
  }
  console.log(`✅ Total players: ${allPlayerRows.length} (${allPitchers.length} pitchers, ${allBatters.length} position players)`);

  // ── Matches & Events ────────────────────────────────────────────────────
  const numTeams = teamIds.length;
  let roundNumber = 1;

  const allMatchRows: {
    id: string;
    round: number;
    date: string;
    status: string;
    home_score: number;
    away_score: number;
    home_hits: number;
    away_hits: number;
    home_errors: number;
    away_errors: number;
    innings: number;
    home_team_id: string;
    away_team_id: string;
    league_id: string;
  }[] = [];

  const allEventRows: {
    id: string;
    match_id: string;
    player_id: string;
    event_type: string;
    inning: number;
  }[] = [];

  // Build lookup maps for fast filtering
  const pitchersByTeam = new Map<string, PitcherRef[]>();
  const battersByTeam = new Map<string, BatterRef[]>();
  for (const p of allPitchers) {
    if (!pitchersByTeam.has(p.teamId)) pitchersByTeam.set(p.teamId, []);
    pitchersByTeam.get(p.teamId)!.push(p);
  }
  for (const b of allBatters) {
    if (!battersByTeam.has(b.teamId)) battersByTeam.set(b.teamId, []);
    battersByTeam.get(b.teamId)!.push(b);
  }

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

        const matchId = crypto.randomUUID();

        allMatchRows.push({
          id: matchId,
          round: roundNumber,
          date: matchDate.toISOString(),
          status: isFinished ? 'FINISHED' : 'SCHEDULED',
          home_score: homeScore,
          away_score: awayScore,
          home_hits: homeHits,
          away_hits: awayHits,
          home_errors: homeErrors,
          away_errors: awayErrors,
          innings: 9,
          home_team_id: homeTeamId,
          away_team_id: awayTeamId,
          league_id: leagueId,
        });

        // Generate events for finished games
        if (isFinished) {
          const homePitchers = pitchersByTeam.get(homeTeamId) || [];
          const awayPitchers = pitchersByTeam.get(awayTeamId) || [];
          const homeBatters = battersByTeam.get(homeTeamId) || [];
          const awayBatters = battersByTeam.get(awayTeamId) || [];

          // Batter events
          const homeBatterEvents = generateBatterEvents(matchId, homeBatters, homeScore, randomInt(1, 3));
          const awayBatterEvents = generateBatterEvents(matchId, awayBatters, awayScore, randomInt(1, 3));

          // Pitcher events
          const homePitcherEvents = generatePitcherEvents(matchId, homePitchers, homeScore, awayScore);
          const awayPitcherEvents = generatePitcherEvents(matchId, awayPitchers, awayScore, homeScore);

          const matchEvents = [...homeBatterEvents, ...awayBatterEvents, ...homePitcherEvents, ...awayPitcherEvents];

          for (const ev of matchEvents) {
            allEventRows.push({
              id: crypto.randomUUID(),
              ...ev,
            });
          }
        }
      }

      roundNumber++;
    }
  }

  // Batch insert matches
  console.log('📅 Inserting matches...');
  const { error: matchesError } = await supabase.from('matches').insert(allMatchRows);
  if (matchesError) {
    console.error('❌ Error inserting matches:', matchesError);
    process.exit(1);
  }
  console.log(`✅ Matches created: ${allMatchRows.length}`);

  // Batch insert events (Supabase has a limit per request, so we chunk)
  console.log('⚾ Inserting match events...');
  const EVENT_CHUNK_SIZE = 500;
  for (let i = 0; i < allEventRows.length; i += EVENT_CHUNK_SIZE) {
    const chunk = allEventRows.slice(i, i + EVENT_CHUNK_SIZE);
    const { error: eventsError } = await supabase.from('match_events').insert(chunk);
    if (eventsError) {
      console.error(`❌ Error inserting events chunk ${i}-${i + chunk.length}:`, eventsError);
      process.exit(1);
    }
  }
  console.log(`✅ Match events created: ${allEventRows.length}`);

  // ── Summary ─────────────────────────────────────────────────────────────
  console.log('\n🎉 Supabase seed completed successfully!');
  console.log(`📊 League: ${leagueRow.name}`);
  console.log(`👥 Teams: ${teamRows.length}`);
  console.log(`⚾ Players: ${allPlayerRows.length} (${allPitchers.length} pitchers, ${allBatters.length} position players)`);
  console.log(`📅 Total matches: ${allMatchRows.length}`);
  console.log(`📝 Total events: ${allEventRows.length}`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  });
