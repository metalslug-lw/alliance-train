# Alliance Train

A small web app for a *Last War: Survival* alliance. Every week it assigns the **train seats**: 7 days × N trains × Driver and VIP (N is 1 or 2, default 2, so 28 seats) to the players with a short live mini-game, so the draw is fair and everybody can watch it happen.

- Players sign up with a name and a 4-digit PIN and play from their phone.
- The leader starts or schedules a game from an admin panel.
- Everything is live over WebSocket; results are saved week by week.
- English and Italian UI.

## Game time

*Last War* runs on a single **server time of UTC−2, with no daylight saving**. The app uses it everywhere:

- The leader chooses how many trains run per day (1 or 2) and at what time. The default is two trains, at **12:00** and **17:00** server time. Saved weeks keep the trains they were played with.
- Games are scheduled and shown in server time. The home page countdown and the admin scheduler both have a switch to show/enter times in your own timezone instead.

## Games

| Game | How it works |
|---|---|
| **Quiz Rush** | 7 questions, one per day of the week. Each day the N fastest players with the right answer (N = trains per day) win the Driver seats. If fewer than N get it right, a new question is asked for the same day (up to 8 per day, then the remaining seats are filled at random). At the end the 7 × N VIP seats go to everyone who is not a Driver, ranked by number of correct answers and then by average speed, fastest first; if there are not enough, the rest are filled at random. |
| **Dig Site** | 7 rounds. After a countdown the gift appears: the 2 × N fastest taps win (4 with two trains). Tapping during the dig puts you out for that round. |
| **Supply Crates** | Each player picks a numbered crate. When the game runs, 14 × N crates hide a seat (half Driver, half VIP) and each player scratches their own. |
| **Wheel** | Automatic draw of 14 × N players. Nobody has to do anything. |
| **Random draw** | Admin-only extra: picks N random players (optionally only those online) with the wheel. Not tied to the train seats, nothing is saved. |

Common rules:

- A player wins **at most one seat** per week.
- Reaction times are measured on the player's phone, so slow connections are not penalised. The server rejects impossible times and answers that arrive too late.
- If the server was down at game time and comes back within 30 minutes, the game starts immediately. If it comes back later (within 2 hours), the Wheel replaces Quiz and Dig Site so the seats are still assigned.

## Admin panel (`/admin.html`)

- Choose the game, then **start it now** (saves the result for the week) or **schedule** it for a date and time.
- **Try now**: runs the chosen game with a TEST label and saves nothing. You can fill up to 100 players with fake ones to simulate a full alliance. For Supply Crates, a 25-second window lets the players pick their crate. The same window opens when you start Supply Crates by hand without scheduling it.
- **Stop running game**.
- **Random draw** of N players.
- **Results**: drop-down with every saved week and its seats; saved results can be deleted.
- **Players**: add, rename, delete, change avatar, make admin, and generate a new PIN. PINs are never displayed; a new one is shown once, at the moment it is created.
- **Trains**: how many trains per day (1 or 2) and their times.
- Quiz and Dig Site timings can be adjusted.

Log in with the `ADMIN_PASSWORD`, or with any player flagged as admin.

## Project layout

| Path | Purpose |
|---|---|
| `server/server.js` | Express + `ws` server: players, PIN login, live games, scheduler, admin API |
| `server/questions.js` | Quiz question bank (English and Italian) |
| `server/seed.json` | The player created on first start (an admin called *Metal*); its PIN is printed in the logs |
| `public/` | Player app (`/`) and admin panel (`/admin.html`), vanilla JS, no build step |
| `public/logos/` | One SVG logo per game |
| `data/` | Created at runtime, **never committed**: `players.json` (players, sessions, admins), `games.json` (config, weeks, crates, schedule) and uploaded avatars |
| `Dockerfile`, `docker-compose.yml`, `Caddyfile` | Container setup with automatic HTTPS |

## Run it locally

Requires Node.js 20 or newer.

```bash
cd server
npm ci
ADMIN_PASSWORD=change-me node server.js
```

Open <http://localhost:3000> and <http://localhost:3000/admin.html>. On first start the console prints `Admin player "Metal" created · PIN ####`.

Environment variables:

| Variable | Default | Meaning |
|---|---|---|
| `ADMIN_PASSWORD` | – | Password for the admin panel (the panel is locked without it) |
| `PORT` | `3000` | HTTP port |
| `DATA_DIR` | `./data` | Where the JSON files and avatars are stored |

## Deploy with Docker

You need a Linux VM with ports 80 and 443 open and a domain pointing to it.

```bash
curl -fsSL https://get.docker.com | sudo sh   # install Docker
git clone https://github.com/metalslug-lw/alliance-train.git
cd alliance-train
cp .env.example .env                          # set DOMAIN and ADMIN_PASSWORD
sudo docker compose up -d --build
```

Caddy obtains the HTTPS certificate automatically. Useful commands:

| Task | Command |
|---|---|
| Logs | `sudo docker compose logs -f app` |
| Restart | `sudo docker compose restart` |
| Update after pulling changes | `sudo docker compose up -d --build` |
| Backup | `tar czf backup-$(date +%F).tgz data` |
| Stop | `sudo docker compose down` |

The `data/` folder holds PINs and sessions: back it up, keep it private and never commit it (it is in `.gitignore`).

## Adding quiz questions

Questions live in `server/questions.js` as `[category, {en, it}, [[en, it] × 4], correctIndex, image?]`, with categories `gk` (general knowledge), `lw` (Last War) and `hero`. Every entry must end with a comma.

## Notes

- Sign-ups are limited to 5 per hour per IP address and names must be unique.
- Players stay logged in on their device; on another device they pick their name and enter the PIN.
- This is a fan project and is not affiliated with the makers of *Last War: Survival*.
