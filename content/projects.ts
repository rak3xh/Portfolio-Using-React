import type { StaticImageData } from "next/image";
import or2sAdminLogin from "@/assets/work/or2s-admin-login.webp";
import or2sAdminTimetable from "@/assets/work/or2s-admin-timetable.webp";
import or2sAdminTrains from "@/assets/work/or2s-admin-trains.webp";
import or2sConnectingJourney from "@/assets/work/or2s-connecting-journey.webp";
import or2sCover from "@/assets/work/or2s-cover-laptop.webp";
import or2sLogin from "@/assets/work/or2s-login.webp";
import or2sMobile from "@/assets/work/or2s-mobile-strip.webp";
import or2sPassengerDetails from "@/assets/work/or2s-passenger-details.webp";
import or2sRegister from "@/assets/work/or2s-register.webp";
import or2sSearchResults from "@/assets/work/or2s-search-results.webp";
import or2sSeatSelection from "@/assets/work/or2s-seat-selection.webp";
import or2sTrainSearch from "@/assets/work/or2s-train-search.webp";
import discordUd from "@/assets/work/discord-ud-command.png";

/**
 * Case-study content. Every statement here was checked against the
 * project's public source code; nothing is inferred from marketing copy.
 */

export type Figure =
  | { kind: "image"; src: StaticImageData; alt: string; caption: string; size?: "wide" | "half" }
  | {
      kind: "code";
      file: string;
      language: string;
      startLine: number;
      code: string;
      caption: string;
    };

export type CoverKind = "image" | "win32" | "dsa";

export type Project = {
  slug: string;
  index: string;
  title: string;
  shortTitle: string;
  tagline: string;
  summary: string;
  year: string;
  kind: string;
  stack: string[];
  repo: string;
  /** Live deployment, shown as the primary action when present. */
  demo?: string;
  /** Page title for search and sharing, when it should differ from the display title. */
  metaTitle?: string;
  /** Grouped view of the stack for the case study (the flat list still feeds metadata). */
  stackGroups?: { label: string; items: string[] }[];
  /** Links listed under "Screenshots & source". */
  sourceLinks?: { label: string; href: string }[];
  /** Primary language/runtime, shown prominently in the showcase. */
  badge: string;
  cover: { kind: CoverKind; image?: StaticImageData; alt: string; frame?: "window" };
  facts: { label: string; value: string }[];
  overview: string[];
  problem: string[];
  implementation: { title: string; body: string }[];
  decisions: { title: string; body: string }[];
  challenges: { challenge: string; solution: string }[];
  retrospective: string[];
  figures: Figure[];
};

export const projects: Project[] = [
  {
    slug: "railway-reservation-system",
    index: "01",
    title: "Online Railway Reservation System",
    shortTitle: "OR2S",
    metaTitle: "OR2S: Online Railway Reservation System",
    tagline:
      "A railway reservation system you can try: search trains, find connecting journeys, choose exact seats, simulate a payment and run it all from an admin portal.",
    summary:
      "Full-stack PHP and MySQL railway reservation system with passenger and admin portals, seat-level booking, simulated payments and breadth-first route search, live on Railway.",
    year: "2023 – 2026",
    kind: "Full-stack web application",
    stack: ["PHP", "MySQL", "JavaScript", "HTML & CSS", "Apache", "Docker", "Railway", "GitHub Actions"],
    stackGroups: [
      { label: "Frontend", items: ["HTML", "CSS", "JavaScript (one file, no libraries)", "Web Speech API"] },
      { label: "Backend", items: ["PHP 8.4", "mysqli prepared statements", "bcrypt", "CSRF tokens", "Server-side QR codes"] },
      { label: "Database", items: ["MySQL 8.4 and 9", "InnoDB", "7 numbered migrations", "SHA-256 checksums"] },
      { label: "Infrastructure and deployment", items: ["Docker", "Apache", "Railway", "Pre-deploy migrations", "Health check", "GitHub Actions"] },
      { label: "Algorithms", items: ["Breadth-first search (fewest changes)", "Seat suggestion by berth preference"] },
    ],
    repo: "https://github.com/rak3xh/or2s-project",
    demo: "https://or2s-project-production.up.railway.app",
    badge: "PHP · MySQL",
    cover: {
      kind: "image",
      image: or2sCover,
      alt: "The live OR2S home page, “Where would you like to go?”, with the journey search form, shown in a laptop frame.",
    },
    facts: [
      { label: "Database tables", value: "20" },
      { label: "Automated tests", value: "97" },
      { label: "Portals", value: "Passenger + Admin" },
    ],
    overview: [
      "OR2S is a complete railway reservation demonstration. Passengers search trains by station and date, see fares and free seats in every class, book for up to six travellers, choose exact seats on a coach map, complete a simulated payment and receive a ticket with a PNR and a QR code. They can review their bookings, look up a PNR and cancel with a simulated refund.",
      "A separate admin portal runs the network behind it: a dashboard of bookings, popular routes and busiest trains; management of trains, classes, fares, stations, timetables and stops; booking search; user accounts; contact messages; and an audit log of every change.",
      "It began as a student project in 2023 and was rebuilt in 2026 in plain PHP and MySQL around correct bookings, security and automated tests. It runs live on Railway with fictional demonstration data, 65 trains across 373 stations, a one-click demo account for passengers and a view-only tour of the admin portal. No real trains, tickets or money are involved.",
    ],
    problem: [
      "A search page on its own is easy. A reservation system has to keep many related records in agreement: stations, trains, their stops and running days, classes, fares, coaches and individual seats on one side; users, bookings, passengers, payments and seat reservations on the other.",
      "The interesting cases are the hard ones: two people paying for the same seat at the same moment, a payment that fails half-way, a journey with no direct train, and an administrator editing a train that already has tickets sold. Passengers and administrators also need separate access, and an admin demonstration must show everything without being able to change anything.",
      "It also had to deploy reliably: build the database from nothing, upgrade it on every release and run as a single container.",
    ],
    implementation: [
      {
        title: "PHP backend without a framework",
        body: "Plain PHP 8.4 with mysqli. Shared code in app/ covers accounts, sessions, route search, bookings, admin changes and layout, and public/ is the only folder Apache serves. Every query uses prepared statements, output is escaped and forms carry a CSRF token. Pages work without JavaScript; one small script adds the seat counter, voice search and confirmations. The passenger site is available in English, Hindi and Bengali.",
      },
      {
        title: "MySQL schema built by migrations",
        body: "Seven numbered SQL migrations build the 20-table InnoDB schema from the original railway records and add the fictional demonstration data. bin/migrate.php applies the pending files in order, records a SHA-256 checksum for each and refuses to continue if an applied file has been edited. Replaced columns are kept and marked as retired rather than dropped.",
      },
      {
        title: "Registration and authentication",
        body: "Accounts use bcrypt password hashes, limited login attempts and sessions stored in MySQL. A one-click demo creates a private, temporary passenger account that is deleted after a day. Password resets use one-time links issued by an administrator, and only the link's hash is stored.",
      },
      {
        title: "Train search and connecting journeys",
        body: "Search by station pair and date lists direct trains with times, fares and free seats in each class, and public schedules show every train's stops. When no direct train has a seat, a breadth-first search over the station map finds the journeys with the fewest changes, and each candidate is checked against the timetable for running days, free seats and a connection of 30 minutes to 18 hours.",
      },
      {
        title: "Booking and tickets",
        body: "Up to six passengers, six quotas and berth preferences, with seats suggested on a coach map. The payment, booking, passengers and seat reservations are saved in one transaction, and a primary key on seat and date means MySQL refuses a second sale of the same seat. Each ticket keeps the train, stations, times and fare it was sold with, and carries a PNR and a QR code generated on the server.",
      },
      {
        title: "Simulated payment",
        body: "No payment provider is involved and no money moves. The visitor picks UPI, card or net banking and then chooses whether the payment succeeds or fails; a failed payment can be retried, and cancelling a ticket issues a simulated refund. No card number or bank detail is ever requested.",
      },
      {
        title: "Admin dashboard and management",
        body: "A dashboard of totals, bookings per day, popular routes and busiest trains; management of trains, classes, fares, stations, timetables and stops; booking search by PNR, reference, date or status; users, contact messages and an audit log. The view-only demonstration is enforced twice, by PHP and by a read-only MySQL session, and it hides personal details.",
      },
      {
        title: "Docker, Apache and Railway",
        body: "One image based on php:8.4-apache, with directory listings and status pages disabled, running as www-data on the port Railway provides. Before each release Railway runs docker/predeploy.sh, which applies the migrations; if it fails, the previous version stays live. /health.php returns 503 until the database is reachable and current, and GitHub Actions runs the test suite on MySQL 8.4 and 9 for every push.",
      },
    ],
    decisions: [
      {
        title: "Keep PHP and MySQL, rebuild properly",
        body: "The rebuild kept the original stack rather than switching frameworks, so correctness comes from the schema, transactions and tests. It also replaced the 2023 version's MD5 password hashes and SQL built from request parameters with bcrypt and prepared statements. There is no build step and no outside service.",
      },
      {
        title: "Let the database enforce the rules",
        body: "A primary key on seat and date, CHECK constraints on PNRs, party size, amounts and journey times, and foreign keys between bookings, passengers and seats mean MySQL itself refuses invalid data, even if application code has a bug.",
      },
      {
        title: "Separate passenger and admin portals",
        body: "The admin portal has its own login, roles and layout under its own path, so administrative operations never share the public surface. Its demonstration account is view-only in PHP and in MySQL.",
      },
      {
        title: "Migrations instead of a one-off import",
        body: "The 2023 version was set up by importing a single SQL dump. Numbered, checksummed migrations now build the same records on any empty database, run automatically before each release and never rewrite what has already been applied.",
      },
      {
        title: "One Docker image on Railway",
        body: "The image holds the whole application. Railway applies the migrations before switching traffic and waits for the health check, so a failed migration or an unready database never reaches visitors.",
      },
      {
        title: "Safe demonstration data",
        body: "Timetables, fares and seats are invented and labelled as such, demo accounts expire after a day, payments are simulated, and personal identifiers from the original data were removed. MySQL now refuses Aadhaar and PAN values altogether.",
      },
    ],
    challenges: [
      {
        challenge: "Trains, stations, stops and timetables have to stay consistent, even after an administrator edits them.",
        solution:
          "Migrations link trains to stations by ID with explicit departure, arrival and running-day columns and record the stops along each route. Tickets copy the train and station names, times and fare at the moment of sale, so later edits never change an issued ticket.",
      },
      {
        challenge: "Some journeys have no direct train with a free seat.",
        solution:
          "A breadth-first search over a graph of stations explores every one-change journey before any two-change journey, never revisits a station and is capped in size, so the first feasible journey has the fewest changes. Journeys that leave no earlier and arrive no later than another are dropped.",
      },
      {
        challenge: "Two people can pay for the same seat at the same moment.",
        solution:
          "Finishing a payment locks its row and saves the payment, booking, passengers and seat reservations in one transaction. If the seat-and-date key is already taken, the transaction rolls back and the visitor is told the seat went to someone else.",
      },
      {
        challenge: "One booking can cover a whole group, each with their own preferences.",
        solution:
          "Passengers are validated together against the quota rules, seats are suggested to match each berth preference, and every passenger is linked to exactly one reserved seat.",
      },
      {
        challenge: "Running a PHP and MySQL application on container hosting.",
        solution:
          "Apache listens on the port Railway supplies, the image runs as an unprivileged user, settings come only from environment variables, and the database connection is linked to Railway's MySQL service instead of being copied.",
      },
      {
        challenge: "The database has to be created and upgraded during deployment.",
        solution:
          "The pre-deploy step applies pending migrations and creates the admin account before a release goes live, and the health check reports the site unavailable until the database is current.",
      },
    ],
    retrospective: [
      "Route search minimises the number of changes, not travel time or distance. A weighted search such as Dijkstra's algorithm over journey times could offer the fastest connection as an alternative.",
      "Tickets cover a train's whole route: stops along the way are shown but cannot be booked separately. Booking between intermediate stops is the next step for the stops data.",
      "Each train in a connecting journey is its own ticket, and full trains have no waiting list. One ticket per journey and a waiting list would make the booking model complete.",
      "The health check reports readiness, but there are no metrics or structured logs. Request timings and error tracking would make the live site easier to operate.",
      "The Hindi and Bengali text would benefit from review by native speakers, and the admin portal and voice search are English only.",
    ],
    figures: [
      {
        kind: "image",
        src: or2sTrainSearch,
        alt: "OR2S search form with Adra Junction and Kharagpur Junction chosen, a date, class and quota, and the Speak your journey button.",
        caption: "Train search by station pair and date, with class, quota and optional voice input.",
        size: "half",
      },
      {
        kind: "image",
        src: or2sSearchResults,
        alt: "Search results for Adra Junction to Kharagpur Junction listing direct trains with departure and arrival times, fares and free seats in each class.",
        caption: "Direct trains with times, fares and free seats per class.",
        size: "half",
      },
      {
        kind: "image",
        src: or2sConnectingJourney,
        alt: "A connecting journey of four trains with the change stations and waiting times between them, and fares and free seats for each leg.",
        caption: "A connecting journey found by breadth-first search: four trains, three changes, with the wait at each station.",
      },
      {
        kind: "image",
        src: or2sPassengerDetails,
        alt: "Passenger details step with two fictional passengers, their ages, gender and seat preferences, beside the journey summary.",
        caption: "Passenger details for a group booking, with a fare summary.",
        size: "half",
      },
      {
        kind: "image",
        src: or2sSeatSelection,
        alt: "Seat map of a sleeper coach with two seats selected and the berth types labelled.",
        caption: "Seat selection on a coach map, pre-filled to match berth preferences.",
        size: "half",
      },
      {
        kind: "image",
        src: or2sRegister,
        alt: "Create account form with name, email, password and repeat password fields.",
        caption: "Passenger registration.",
        size: "half",
      },
      {
        kind: "image",
        src: or2sLogin,
        alt: "Passenger login form with email and password and a Try the demo button.",
        caption: "Passenger login, with a one-click demo account.",
        size: "half",
      },
      {
        kind: "image",
        src: or2sAdminLogin,
        alt: "Admin login form beside a panel offering to explore the admin portal without an account.",
        caption: "Admin login, with the view-only demonstration.",
        size: "half",
      },
      {
        kind: "image",
        src: or2sAdminTrains,
        alt: "Admin trains page listing trains with routes, distance, departure, classes and status, with filters above.",
        caption: "Admin: trains with routes, classes and status.",
        size: "half",
      },
      {
        kind: "image",
        src: or2sAdminTimetable,
        alt: "Admin timetable editor for one train with departure and arrival times, running days and the stops along the way.",
        caption: "Admin: a train's timetable, running days and stops.",
      },
      {
        kind: "image",
        src: or2sMobile,
        alt: "Four phone screenshots: the home page, the timetable in Hindi, search results and the admin dashboard.",
        caption: "On a phone: home, the timetable in Hindi, search results and the admin dashboard.",
      },
      {
        kind: "code",
        file: "app/trains.php",
        language: "php",
        startLine: 226,
        caption: "Connecting journeys: a breadth-first search that yields routes in order of their number of trains.",
        code: `/**
 * Breadth-first search over the station map. Yields routes in order of their number of trains, so the
 * first route that turns out to be possible always has the fewest changes.
 *
 * @return Generator<list<string>> station codes from start to finish, never visiting one twice
 */
function routes_by_changes(array $timetable, string $from, string $to): Generator
{
    if ($from === $to) {
        return;
    }
    $next = [];
    foreach ($timetable as $row) {
        $next[$row['origin']][$row['destination']] = true;
    }
    for ($queue = [[$from]], $read = 0; $read < count($queue) && $read < 5000; $read++) {
        $route = $queue[$read];
        foreach (array_keys($next[end($route)] ?? []) as $station) {
            if ($station === $to) {
                yield [...$route, $station];
            } elseif (!in_array($station, $route, true) && count($route) < MOST_LEGS) {
                $queue[] = [...$route, $station];
            }
        }
    }
}`,
      },
      {
        kind: "code",
        file: "database/migrations/004_bookings_seats.sql",
        language: "sql",
        startLine: 65,
        caption: "One seat, one sale: the primary key lets MySQL refuse a second reservation of the same seat on the same date.",
        code: `-- A seat is taken while its row is here. The primary key allows each seat once per date,
-- even when two people book at the same moment. Cancelling deletes the row and frees the seat.
CREATE TABLE seat_reservations (
  train_seat_id INT NOT NULL,
  journey_date DATE NOT NULL,
  booking_id INT NOT NULL,
  passenger_id INT NOT NULL,
  PRIMARY KEY (train_seat_id, journey_date),
  UNIQUE KEY seat_reservations_passenger (passenger_id),
  CONSTRAINT seat_reservations_seat FOREIGN KEY (train_seat_id) REFERENCES train_seats (id),
  CONSTRAINT seat_reservations_passenger_link FOREIGN KEY (passenger_id, booking_id)
    REFERENCES passengers (id, booking_id) ON DELETE CASCADE
);`,
      },
    ],
    sourceLinks: [
      { label: "Live demo", href: "https://or2s-project-production.up.railway.app" },
      { label: "Admin portal demo", href: "https://or2s-project-production.up.railway.app/admin/login.php" },
      { label: "Repository", href: "https://github.com/rak3xh/or2s-project" },
      { label: "Route search (app/trains.php)", href: "https://github.com/rak3xh/or2s-project/blob/main/app/trains.php" },
      { label: "Bookings and payments (app/bookings.php)", href: "https://github.com/rak3xh/or2s-project/blob/main/app/bookings.php" },
      { label: "Migrations", href: "https://github.com/rak3xh/or2s-project/tree/main/database/migrations" },
      { label: "Tests", href: "https://github.com/rak3xh/or2s-project/tree/main/tests" },
      { label: "Railway deployment (railway.json)", href: "https://github.com/rak3xh/or2s-project/blob/main/railway.json" },
    ],
  },
  {
    slug: "discord-bot",
    index: "02",
    title: "Discord Bot in C# and .NET",
    shortTitle: "Discord Bot",
    tagline: "A small .NET service built the way larger ones are: dependency injection, external secrets and pluggable commands.",
    summary:
      "A Discord bot in C# on .NET 6 that answers !ud <phrase> with a definition from the Urban Dictionary API, with commands discovered automatically from the assembly.",
    year: "2024",
    kind: ".NET console service",
    stack: ["C#", ".NET 6", "Discord.Net", "Dependency injection", "User secrets", "System.Text.Json", "HttpClient"],
    repo: "https://github.com/rak3xh/DiscordBot-by-rak3xh",
    badge: "C# · .NET 6",
    cover: {
      kind: "image",
      frame: "window",
      image: discordUd,
      alt: "Discord channel where the bot replies to the command “!ud coder” with a definition.",
    },
    facts: [
      { label: "Runtime", value: ".NET 6" },
      { label: "Command modules", value: "2" },
      { label: "Prefix", value: "!" },
    ],
    overview: [
      "A Discord bot that adds some fun to a server: send !ud followed by any word or phrase and it replies with that phrase's top definition from Urban Dictionary.",
      "The feature is small on purpose. The interesting part is the structure around it: a console host, a dependency-injection container, secrets kept out of source control, and a command system you extend by adding a class.",
    ],
    problem: [
      "Bot tutorials usually put the token, the client and every command in one file. I wanted a structure that would still hold up with twenty commands: configuration from outside the code, a host that doesn't know command details, and a clean shutdown.",
    ],
    implementation: [
      {
        title: "Composition root",
        body: "Program.cs builds configuration from .NET user secrets and registers IConfiguration and the IBot implementation in a Microsoft.Extensions.DependencyInjection container. The host resolves IBot and starts it; it never creates the bot directly.",
      },
      {
        title: "Gateway client",
        body: "Bot wraps Discord.Net's DiscordSocketClient. It requests the unprivileged gateway intents plus MessageContent, which the bot needs to read command text, and fails fast with a clear error if the token is missing.",
      },
      {
        title: "Reflection-based commands",
        body: "CommandService.AddModulesAsync scans the executing assembly for ModuleBase classes, so adding a command means adding one class. The repository has two modules: Echo and UrbanDictionary.",
      },
      {
        title: "Message pipeline",
        body: "Every incoming message is filtered: messages from bots are ignored, and anything that doesn't start with the ! prefix is dropped before the command service runs with a fresh SocketCommandContext.",
      },
      {
        title: "API command",
        body: "The ud command URL-escapes the phrase, calls the Urban Dictionary define endpoint, deserialises the JSON case-insensitively into typed response classes with System.Text.Json, and returns friendly messages for empty results and network failures.",
      },
    ],
    decisions: [
      {
        title: "Program against an interface",
        body: "IBot exposes only StartAsync and StopAsync, which keeps the console host independent of Discord.Net and makes the bot replaceable in tests.",
      },
      {
        title: "Secrets outside the repository",
        body: "The bot token comes from user secrets, so it is never committed even though the repository is public.",
      },
      {
        title: "Graceful shutdown",
        body: "Pressing Q in the console logs the bot out and stops the client instead of killing the process, so Discord sees a clean disconnect.",
      },
    ],
    challenges: [
      {
        challenge: "Discord no longer delivers message text to bots by default.",
        solution: "The client config explicitly requests GatewayIntents.MessageContent alongside the unprivileged intents.",
      },
      {
        challenge: "External APIs fail and sometimes return nothing useful.",
        solution:
          "HttpRequestException is handled separately from other errors, and empty or zero-result responses produce a clear reply instead of an exception.",
      },
    ],
    retrospective: [
      "Each command instance creates its own HttpClient. I would inject a shared client through IHttpClientFactory.",
      "The API is called over plain HTTP. It should use HTTPS.",
      "Build output folders are committed. A .gitignore for bin, obj and .vs would keep the repository to source only.",
    ],
    figures: [
      {
        kind: "code",
        file: "DiscordBot/Program.cs",
        language: "csharp",
        startLine: 14,
        caption: "Composition root: configuration from user secrets, then a DI container that owns the bot's lifetime.",
        code: `
            var configuration = new ConfigurationBuilder()
                .AddUserSecrets(Assembly.GetExecutingAssembly())
                .Build();

            var serviceProvider = new ServiceCollection()
                .AddSingleton<IConfiguration>(configuration)
                .AddScoped<IBot, Bot>()
                .BuildServiceProvider();`,
      },
      {
        kind: "code",
        file: "DiscordBot/Bot.cs",
        language: "csharp",
        startLine: 55,
        caption: "The message pipeline: ignore bots, require the prefix, then let the command service route the call.",
        code: `
        private async Task HandleCommandAsync(SocketMessage arg)
        {
            // Ignore messages from bots
            if (arg is not SocketUserMessage message || message.Author.IsBot)
            {
                return;
            }

            // Check if the message starts with !
            int position = 0;
            bool messageIsCommand = message.HasCharPrefix('!', ref position);

            if (messageIsCommand)
            {
                // Execute the command if it exists in the ServiceCollection
                await _commands.ExecuteAsync(
                    new SocketCommandContext(_client, message),
                    position,
                    _serviceProvider);

                return;
            }
        }`,
      },
    ],
  },
  {
    slug: "win32-applications",
    index: "03",
    title: "Native Win32 Applications in C++",
    shortTitle: "Win32 Apps",
    tagline: "Two Windows desktop programs written straight against the Win32 API, with no framework in between.",
    summary:
      "A currency denominator and a Snake game built on the raw Win32 message loop, child controls, timers and GDI+ rendering.",
    year: "2024",
    kind: "Windows desktop (C++)",
    stack: ["C++", "Win32 API", "GDI+", "WinMM", "Visual Studio"],
    repo: "https://github.com/rak3xh/Win32-Applications",
    badge: "C++ · Win32",
    cover: { kind: "win32", alt: "A window frame listing the Win32 messages these applications handle." },
    facts: [
      { label: "Applications", value: "2" },
      { label: "Framework", value: "None" },
      { label: "Rendering", value: "GDI+" },
    ],
    overview: [
      "Much of my day-to-day desktop work goes through .NET. This repository goes one layer down, to the Win32 API those frameworks are built on.",
      "Money Denominator breaks an amount into the fewest notes and coins. Snake Xenzia is a complete arcade game with keyboard control, collision detection, scoring and sound.",
    ],
    problem: [
      "Frameworks hide the window class, the message loop and the paint cycle. Knowing what sits underneath helps when a desktop app misbehaves: repaint storms, frozen UIs and input that arrives in the wrong order.",
    ],
    implementation: [
      {
        title: "Window and message loop",
        body: "Both programs register a window class, create the window and run the classic GetMessage → TranslateMessage → DispatchMessage loop, with every behaviour expressed as a case in WndProc.",
      },
      {
        title: "Child controls (Money Denominator)",
        body: "An EDIT, a BUTTON and a STATIC control are created in WM_CREATE. On WM_COMMAND the amount is read with GetWindowText, broken down greedily into ₹500, ₹100, ₹50, ₹20, ₹10 and ₹1 using integer division and remainders, and written back with SetWindowText.",
      },
      {
        title: "Timer-driven game loop (Snake Xenzia)",
        body: "SetTimer drives the game. Each WM_TIMER advances a SnakeGame object, whose body is a std::vector of points, and invalidates the window. WM_KEYDOWN maps the arrow keys to direction changes.",
      },
      {
        title: "Rendering and sound",
        body: "WM_PAINT draws the snake, the food and the score with GDI+ brushes and text, and WinMM's PlaySound gives asynchronous feedback for eating and for game over.",
      },
    ],
    decisions: [
      {
        title: "Timer messages instead of a busy loop",
        body: "Driving the game from WM_TIMER keeps it inside the normal message pump, so the window stays responsive to input, moving and closing.",
      },
      {
        title: "Reject 180° turns",
        body: "changeDirection ignores a move straight back into the snake's own neck, which would otherwise end the game instantly from a single key press.",
      },
      {
        title: "Greedy denomination",
        body: "For a canonical note set like this one, taking the largest note first always gives the fewest pieces, in constant time and with no lookup tables.",
      },
    ],
    challenges: [
      {
        challenge: "The game must end cleanly when the snake hits a wall or itself.",
        solution:
          "update() checks the new head against the bounds and every body segment before moving. On game over, WM_TIMER kills the timer before showing the message box, so no more ticks arrive behind the modal dialog.",
      },
    ],
    retrospective: [
      "The snake's speed value drops each time it eats, but the timer interval is only set once at startup, so the game never actually speeds up. Calling SetTimer again with the new interval would fix that.",
      "Repainting with background erase causes visible flicker. Drawing to an off-screen bitmap first (double buffering) would remove it.",
      "Visual Studio intermediate files are committed alongside the source and should be ignored.",
    ],
    figures: [
      {
        kind: "code",
        file: "MoneyDenominator/main.cpp",
        language: "cpp",
        startLine: 97,
        caption: "Money Denominator: read the control, divide greedily, write the result back.",
        code: `
    case WM_COMMAND:
        if (LOWORD(wParam) == 2)
        {
            // Get amount from edit control
            TCHAR buffer[10];
            GetWindowText(hEditAmount, buffer, 10);
            amount = _ttoi(buffer);

            // Calculate denominations
            int Rs500 = amount / 500;
            amount %= 500;
            int Rs100 = amount / 100;
            amount %= 100;
            int Rs50 = amount / 50;
            amount %= 50;
            int Rs20 = amount / 20;
            amount %= 20;
            int Rs10 = amount / 10;
            amount %= 10;
            int Rs1 = amount;`,
      },
      {
        kind: "code",
        file: "SnakeXenzia/main.cpp",
        language: "cpp",
        startLine: 147,
        caption: "Snake Xenzia: each timer tick advances the game, stops the clock on game over and requests a repaint.",
        code: `
    case WM_TIMER:
        snakeGame.update();
        if (snakeGame.isGameOver()) {
            KillTimer(hWnd, 1);
            MessageBox(hWnd, L"Game Over", L"Snake Xenzia", MB_OK);
        }
        InvalidateRect(hWnd, NULL, TRUE);
        break;`,
      },
    ],
  },
  {
    slug: "dsa-practice-cpp",
    index: "04",
    title: "Daily Problem Solving in C++",
    shortTitle: "DSA Practice",
    tagline: "More than two years of daily practice, kept as a dated public log rather than a claim on a résumé.",
    summary:
      "1,925 C++ solutions and study programs across LeetCode and GeeksforGeeks problems of the day, structured topic material and challenge series, from December 2023 to February 2026.",
    year: "2023 – 2026",
    kind: "Algorithms practice log",
    stack: ["C++", "STL", "Data structures", "Algorithms", "Git"],
    repo: "https://github.com/rak3xh/DSA-Practice-in-CPP",
    badge: "C++ · STL",
    cover: { kind: "dsa", alt: "Counts of C++ solutions by source in the practice repository." },
    facts: [
      { label: "C++ files", value: "1,925" },
      { label: "Commits", value: "2,395" },
      { label: "Active", value: "Dec 2023 → Feb 2026" },
    ],
    overview: [
      "This repository is where my problem solving lives. It holds every LeetCode and GeeksforGeeks Problem of the Day I solved, one file per day, along with topic-wise study programs and challenge series, all in C++.",
      "It is the working record behind the problem counts and the LeetCode 365-day badge listed on this site.",
    ],
    problem: [
      "Consistency is easy to claim and hard to show. A public, dated, append-only log makes it checkable: the commit history shows when the work happened, and every solution can be read.",
    ],
    implementation: [
      {
        title: "Daily problem-of-the-day log",
        body: "754 LeetCode and 733 GeeksforGeeks solution files sit under All DSA POTD, named by date (for example 31May2025.cpp), so any day can be found directly.",
      },
      {
        title: "Topic material",
        body: "420 programs under DSA Resources are grouped by source and topic: arrays, sorting, searching, dynamic programming, graphs, patterns, STL, contest problems and practice sets from several platforms.",
      },
      {
        title: "Challenge series",
        body: "Structured challenge runs, such as the GeeksforGeeks 160-problem series, are kept separately and organised by topic.",
      },
      {
        title: "Local toolchain",
        body: "VS Code build, launch and IntelliSense configuration is committed, so the same compile-and-debug setup works on any machine.",
      },
    ],
    decisions: [
      {
        title: "One file per day, named by date",
        body: "The file system doubles as a calendar. Gaps are visible, and history stays readable without any tooling.",
      },
      {
        title: "C++ only",
        body: "Solving everything in one language builds real fluency with the STL, iterators and complexity trade-offs, which carries over directly to systems work.",
      },
    ],
    challenges: [
      {
        challenge: "Keeping a daily habit going for more than two years alongside full-time work.",
        solution:
          "Making the log public and dated turned consistency into something visible. The repository has 2,395 commits between December 2023 and February 2026.",
      },
    ],
    retrospective: [
      "Compiled executables were committed next to the sources. A .gitignore entry would keep the repository to source code only.",
      "A generated index by topic and difficulty would make 1,900+ files easier to browse than the folder tree.",
    ],
    figures: [
      {
        kind: "code",
        file: "repository layout",
        language: "text",
        startLine: 0,
        caption: "Top-level structure, with C++ file counts measured from the repository.",
        code: `DSA-Practice-in-CPP/
├── All DSA POTD/
│   ├── Leetcode/        754 files   e.g. 31May2025.cpp
│   └── GFG/             733 files   e.g. 31May2025.cpp
├── DSA Resources/       420 files   arrays · sorting · DP · graphs · STL …
└── Challenges/           18 files   e.g. GFG160/Arrays/MajorityElementII.cpp`,
      },
    ],
  },
];

export function getProject(slug: string) {
  return projects.find((p) => p.slug === slug);
}

/** Smaller original repositories, listed without case studies. */
export const moreWork = [
  {
    title: "Snake in C++ & X11",
    description: "Snake game for Linux written in C++ with the X11 windowing system.",
    stack: "C++ · X11",
    href: "https://github.com/rak3xh/Snake-Using-CPP",
  },
  {
    title: "Music Player",
    description: "Responsive browser music player with playlist and playback controls.",
    stack: "JavaScript",
    href: "https://github.com/rak3xh/Music-Player-By-rak3xh",
  },
  {
    title: "Know the Weather",
    description: "City weather lookup with a seven-day forecast.",
    stack: "JavaScript",
    href: "https://github.com/rak3xh/know-the-weather",
  },
] as const;
