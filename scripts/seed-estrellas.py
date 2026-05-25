#!/usr/bin/env python3
"""
Seed script for Estrellas de la Capital baseball league.
Creates 2 groups (A & B) with 10 teams each, players, standings, games, and team_stats.
"""

import json
import uuid
import random
import requests
from datetime import datetime, timedelta

SUPABASE_URL = "https://ckxglwyvugjgzmfxyhxv.supabase.co"
SERVICE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNreGdsd3l2dWdqZ3ptZnh5aHh2Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDM1MDQwMCwiZXhwIjoyMDc1OTI2NDAwfQ.G8avuXlwtdMDcaatnD8zbkhCGFOZjKYKUF3keYu5aCg"

HEADERS = {
    "apikey": SERVICE_KEY,
    "Authorization": f"Bearer {SERVICE_KEY}",
    "Content-Type": "application/json",
    "Prefer": "return=representation"
}

def delete_all():
    tables = ["game_events", "team_stats", "standings", "games", "matches", "players", "league_teams", "teams", "leagues"]
    for table in tables:
        try:
            r = requests.delete(f"{SUPABASE_URL}/rest/v1/{table}", headers={**HEADERS, "Prefer": "return=minimal"}, params={"id": "not.eq.00000000-0000-0000-0000-000000000000"})
            print(f"  Deleted {table}: {r.status_code}")
        except Exception as e:
            print(f"  Skip {table}: {e}")

def insert_bulk(table, data):
    r = requests.post(f"{SUPABASE_URL}/rest/v1/{table}", headers=HEADERS, json=data)
    if r.status_code not in (200, 201):
        print(f"  ERROR inserting {table}: {r.status_code} {r.text[:300]}")
        return []
    return r.json()

FIRST_NAMES_M = [
    "Carlos", "Miguel", "Roberto", "Antonio", "Ricardo", "Luis", "Pedro", "Juan",
    "Yasser", "Yoenis", "Yordan", "Yoan", "Yasiel", "Yulieski", "Yurisbel",
    "Frederich", "Lázaro", "Odrisamer", "Yovani", "Liván", "José", "Alexei",
    "Ronald", "Adrian", "Osvaldo", "Frank", "Raisel", "Vladimir", "Denis",
    "Jorge", "Raúl", "Eduardo", "Félix", "Armando", "Dariel", "Leandro",
    "Oscar", "Mario", "Sergio", "Daniel", "Alejandro", "Fernando", "Andrés",
    "Eriel", "Roel", "Maikel", "César", "Giovanni", "Dayán"
]

LAST_NAMES = [
    "Rodríguez", "González", "Hernández", "López", "Martínez", "Sánchez",
    "Díaz", "Pérez", "García", "Torres", "Ramírez", "Flores", "Rivera",
    "Morales", "Ortiz", "Gómez", "Jiménez", "Ruiz", "Álvarez", "Romero",
    "Vargas", "Castro", "Suárez", "Delgado", "Medina", "Navarro", "Ramos",
    "Campos", "Cruz", "Fernández", "Mendoza", "Silva", "Rojas", "Vega",
    "Acosta", "Domínguez", "Pardo", "Marrero", "Céspedes", "Abreu",
    "Lazo", "Parejo", "Urrutia", "Despaigne", "Gourriel", "Escobar",
    "Cabrera", "Arocha", "Bencomo", "Borges"
]

POSITIONS = ["C", "1B", "2B", "3B", "SS", "LF", "CF", "RF", "DH"]
PITCHER = "P"

GRUPO_A_TEAMS = [
    {"name": "Metros", "nickname": "Metros", "color": "#3B82F6", "stadium": "Estadio Metropolitano"},
    {"name": "Tiburones del Este", "nickname": "Tiburones", "color": "#0EA5E9", "stadium": "Estadio del Este"},
    {"name": "White Sox", "nickname": "White Sox", "color": "#9CA3AF", "stadium": "Estadio Sox"},
    {"name": "Gigantes del Vedado", "nickname": "Gigantes", "color": "#8B5CF6", "stadium": "Estadio del Vedado"},
    {"name": "Indomables", "nickname": "Indomables", "color": "#EF4444", "stadium": "Estadio Indómito"},
    {"name": "Nacionales", "nickname": "Nacionales", "color": "#F59E0B", "stadium": "Estadio Nacional"},
    {"name": "Bebedores", "nickname": "Bebedores", "color": "#10B981", "stadium": "Estadio de los Bebedores"},
    {"name": "La Oficina", "nickname": "Oficina", "color": "#6366F1", "stadium": "Estadio La Oficina"},
    {"name": "Alazanes", "nickname": "Alazanes", "color": "#DC2626", "stadium": "Estadio Alazán"},
    {"name": "Indios", "nickname": "Indios", "color": "#D97706", "stadium": "Estadio Indio"},
]

GRUPO_B_TEAMS = [
    {"name": "Avengers", "nickname": "Avengers", "color": "#7C3AED", "stadium": "Estadio Avengers"},
    {"name": "Guerreros de CH", "nickname": "Guerreros CH", "color": "#059669", "stadium": "Estadio de Centro Habana"},
    {"name": "Los Santiagueros", "nickname": "Santiagueros", "color": "#DC2626", "stadium": "Estadio Santiaguero"},
    {"name": "Titanes", "nickname": "Titanes", "color": "#4F46E5", "stadium": "Estadio Titán"},
    {"name": "Royals del Cerro", "nickname": "Royals", "color": "#7C2D12", "stadium": "Estadio del Cerro"},
    {"name": "Guerreros de PN", "nickname": "Guerreros PN", "color": "#0D9488", "stadium": "Estadio de Playa Nueva"},
    {"name": "Unión", "nickname": "Unión", "color": "#2563EB", "stadium": "Estadio Unión"},
    {"name": "Huracanes", "nickname": "Huracanes", "color": "#0369A1", "stadium": "Estadio Huracán"},
    {"name": "Carlos x Siempre", "nickname": "Carlos x Siempre", "color": "#B91C1C", "stadium": "Estadio Carlos"},
    {"name": "Wao Pedro", "nickname": "Wao Pedro", "color": "#CA8A04", "stadium": "Estadio Wao"},
]

random.seed(42)

def generate_players(team_id, count=12):
    players = []
    positions_needed = list(POSITIONS) + [PITCHER, PITCHER, PITCHER]
    random.shuffle(positions_needed)
    
    for i in range(count):
        pos = positions_needed[i] if i < len(positions_needed) else random.choice([PITCHER] + POSITIONS)
        first = random.choice(FIRST_NAMES_M)
        last = random.choice(LAST_NAMES)
        number = random.randint(1, 99)
        bat_hand = random.choice(["R", "L", "S"])
        throw_hand = random.choice(["R", "L"])
        if pos == PITCHER:
            throw_hand = random.choice(["R", "L"])
            bat_hand = "R" if throw_hand == "R" else random.choice(["R", "L"])
        
        players.append({
            "id": str(uuid.uuid4()),
            "first_name": first,
            "last_name": last,
            "nickname": None,
            "position": pos,
            "number": number,
            "bat_hand": bat_hand,
            "throw_hand": throw_hand,
            "team_id": team_id,
            "photo": None,
        })
    return players

def generate_standings(league_id, teams, season=2026):
    standings = []
    for team in teams:
        wins = random.randint(4, 14)
        losses = random.randint(4, 14)
        while wins + losses > 22:
            if wins > losses:
                wins -= 1
            else:
                losses -= 1
        runs_for = wins * random.randint(4, 7) + random.randint(0, 15)
        runs_against = losses * random.randint(3, 6) + random.randint(0, 10)
        streak_type = random.choice(["W", "L"])
        streak = f"{streak_type}{random.randint(1, 5)}"
        last10_w = min(wins, random.randint(2, 8))
        last10 = f"{last10_w}-{10 - last10_w}"
        
        standings.append({
            "id": str(uuid.uuid4()),
            "league_id": league_id,
            "team_id": team["id"],
            "season": season,
            "wins": wins,
            "losses": losses,
            "ties": 0,
            "runs_for": runs_for,
            "runs_against": runs_against,
            "streak": streak,
            "last10": last10,
        })
    standings.sort(key=lambda s: s["wins"] / max(s["wins"] + s["losses"], 1), reverse=True)
    return standings

def generate_games(league_id, teams, base_date):
    games = []
    team_count = len(teams)
    matchups = []
    for i in range(team_count):
        for j in range(i + 1, team_count):
            matchups.append((teams[i], teams[j]))
    random.shuffle(matchups)
    
    num_games = min(28, len(matchups))
    finished_count = int(num_games * 0.5)
    in_progress_count = int(num_games * 0.1)
    
    for idx in range(num_games):
        home, away = matchups[idx]
        game_dt = base_date + timedelta(days=idx * 2, hours=14 + random.randint(0, 4))
        
        if idx < finished_count:
            status = "finished"
            home_score = random.randint(1, 10)
            away_score = random.randint(1, 10)
            while home_score == away_score:
                away_score = random.randint(1, 10)
            home_hits = home_score + random.randint(2, 6)
            away_hits = away_score + random.randint(2, 6)
            inning = 9
            inning_half = "bottom"
        elif idx < finished_count + in_progress_count:
            status = "in_progress"
            home_score = random.randint(0, 5)
            away_score = random.randint(0, 5)
            home_hits = home_score + random.randint(1, 4)
            away_hits = away_score + random.randint(1, 4)
            inning = random.randint(3, 7)
            inning_half = random.choice(["top", "bottom"])
        else:
            status = "scheduled"
            home_score = None
            away_score = None
            home_hits = None
            away_hits = None
            inning = None
            inning_half = None
        
        games.append({
            "id": str(uuid.uuid4()),
            "date_time": game_dt.isoformat(),
            "status": status,
            "home_team_id": home["id"],
            "away_team_id": away["id"],
            "league_id": league_id,
            "home_score": home_score,
            "away_score": away_score,
            "home_hits": home_hits,
            "away_hits": away_hits,
            "inning": inning,
            "inning_half": inning_half,
            "stadium": home["stadium"],
        })
    return games

def generate_team_stats(teams, standings_map):
    stats = []
    for team in teams:
        standing = standings_map.get(team["id"], {})
        ba = round(random.uniform(0.230, 0.295), 3)
        obp = round(ba + random.uniform(0.040, 0.080), 3)
        slg = round(ba + random.uniform(0.080, 0.170), 3)
        hr = random.randint(5, 25)
        rbi = random.randint(30, 90)
        walks = random.randint(25, 70)
        strikeouts = random.randint(50, 120)
        stolen_bases = random.randint(5, 25)
        era = round(random.uniform(2.80, 5.50), 2)
        whip = round(random.uniform(1.15, 1.60), 3)
        saves = random.randint(3, 12)
        complete_games = random.randint(1, 6)
        double_plays = random.randint(10, 30)
        errors = random.randint(10, 30)
        assists = random.randint(100, 220)
        fielding_pct = round(random.uniform(0.955, 0.985), 3)
        
        stats.append({
            "id": str(uuid.uuid4()),
            "team_id": team["id"],
            "batting_average": ba,
            "on_base_percentage": obp,
            "slugging_percentage": slg,
            "home_runs": hr,
            "rbi": rbi,
            "walks": walks,
            "strikeouts": strikeouts,
            "stolen_bases": stolen_bases,
            "era": era,
            "whip": whip,
            "saves": saves,
            "complete_games": complete_games,
            "double_plays": double_plays,
            "errors": errors,
            "assists": assists,
            "fielding_percentage": fielding_pct,
        })
    return stats

def main():
    print("Deleting existing data...")
    delete_all()
    
    print("\nCreating leagues...")
    league_a_id = str(uuid.uuid4())
    league_b_id = str(uuid.uuid4())
    
    insert_bulk("leagues", [
        {
            "id": league_a_id,
            "name": "Estrellas de la Capital - Grupo A",
            "description": "Liga de béisbol Estrellas de la Capital, Grupo A",
            "neighborhood": "La Habana",
            "municipality": "La Habana",
            "province": "La Habana",
            "start_date": "2026-01-15",
            "end_date": None,
            "status": "active",
        },
        {
            "id": league_b_id,
            "name": "Estrellas de la Capital - Grupo B",
            "description": "Liga de béisbol Estrellas de la Capital, Grupo B",
            "neighborhood": "La Habana",
            "municipality": "La Habana",
            "province": "La Habana",
            "start_date": "2026-01-15",
            "end_date": None,
            "status": "active",
        },
    ])
    print(f"  Grupo A: {league_a_id}")
    print(f"  Grupo B: {league_b_id}")
    
    print("\nCreating teams...")
    all_teams = []
    for t in GRUPO_A_TEAMS:
        team_id = str(uuid.uuid4())
        all_teams.append({**t, "id": team_id, "league_id": league_a_id, "group": "A"})
    for t in GRUPO_B_TEAMS:
        team_id = str(uuid.uuid4())
        all_teams.append({**t, "id": team_id, "league_id": league_b_id, "group": "B"})
    
    teams_data = [{"id": t["id"], "name": t["name"], "nickname": t["nickname"], "color": t["color"], "stadium": t["stadium"], "league_id": t["league_id"], "logo": None} for t in all_teams]
    insert_bulk("teams", teams_data)
    print(f"  Created {len(all_teams)} teams")
    
    grupo_a_teams = [t for t in all_teams if t["group"] == "A"]
    grupo_b_teams = [t for t in all_teams if t["group"] == "B"]
    
    print("\nCreating players...")
    all_players = []
    for team in all_teams:
        players = generate_players(team["id"])
        all_players.extend(players)
    for i in range(0, len(all_players), 50):
        batch = all_players[i:i+50]
        insert_bulk("players", batch)
    print(f"  Created {len(all_players)} players")
    
    print("\nCreating standings...")
    standings_a = generate_standings(league_a_id, grupo_a_teams)
    standings_b = generate_standings(league_b_id, grupo_b_teams)
    all_standings = standings_a + standings_b
    insert_bulk("standings", all_standings)
    print(f"  Created {len(all_standings)} standings records")
    
    print("\nCreating games...")
    base_date = datetime(2026, 1, 18, 14, 0)
    games_a = generate_games(league_a_id, grupo_a_teams, base_date)
    games_b = generate_games(league_b_id, grupo_b_teams, base_date + timedelta(days=1))
    all_games = games_a + games_b
    for i in range(0, len(all_games), 30):
        batch = all_games[i:i+30]
        insert_bulk("games", batch)
    print(f"  Created {len(all_games)} games")
    
    print("\nCreating team stats...")
    standings_map = {}
    for s in all_standings:
        standings_map[s["team_id"]] = s
    team_stats = generate_team_stats(all_teams, standings_map)
    insert_bulk("team_stats", team_stats)
    print(f"  Created {len(team_stats)} team stats records")
    
    print("\nSEED COMPLETE!")
    print(f"   Leagues: 2 (Grupo A, Grupo B)")
    print(f"   Teams: {len(all_teams)} (10 per group)")
    print(f"   Players: {len(all_players)} (~12 per team)")
    print(f"   Standings: {len(all_standings)}")
    print(f"   Games: {len(all_games)}")
    print(f"   Team Stats: {len(team_stats)}")
    
    output = {
        "league_a_id": league_a_id,
        "league_b_id": league_b_id,
        "teams": {t["name"]: t["id"] for t in all_teams},
    }
    with open("/tmp/estrellas_seed_output.json", "w") as f:
        json.dump(output, f, indent=2)
    print(f"\n   IDs saved to /tmp/estrellas_seed_output.json")

if __name__ == "__main__":
    main()
