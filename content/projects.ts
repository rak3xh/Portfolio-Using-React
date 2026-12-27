import type { StaticImageData } from "next/image";
import or2sHome from "@/assets/work/or2s-home-device.png";
import or2sTrainList from "@/assets/work/or2s-train-list.png";
import or2sPayment from "@/assets/work/or2s-payment.png";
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
    tagline: "A two-portal booking system: passengers search, book and pay; administrators run the network.",
    summary:
      "Full-stack PHP and MySQL application covering the whole reservation flow, from station search to ticket, with a separate admin portal for trains, stations and timetables.",
    year: "2023",
    kind: "Full-stack web application",
    stack: ["PHP", "MySQL", "JavaScript", "jQuery", "HTML & CSS", "XAMPP", "reCAPTCHA", "Web Speech API"],
    repo: "https://github.com/rak3xh/or2s-project",
    badge: "PHP · MySQL",
    cover: {
      kind: "image",
      image: or2sHome,
      alt: "OR2S home page with the Find Train panel, shown in a laptop frame.",
    },
    facts: [
      { label: "PHP source files", value: "59" },
      { label: "Database tables", value: "10" },
      { label: "Portals", value: "Passenger + Admin" },
    ],
    overview: [
      "OR2S models the complete reservation journey of a railway booking service. Passengers register, search for trains between two stations, book tickets for several travellers at once, pay through a checkout flow, cancel tickets and check their PNR status.",
      "A separate admin portal manages the data the passenger side depends on: trains, stations, divisions, classes, seats, berths and the timetable.",
    ],
    problem: [
      "A search page alone is easy. The goal here was to build the whole system around it, so the data model, authentication, booking rules and admin operations had to work together.",
      "It also had to be easy to run: anyone cloning the repository should be able to bring it up locally with a single database import.",
    ],
    implementation: [
      {
        title: "Relational data model",
        body: "Ten MySQL tables (trains, stops, timetable, train_class, train_quota, train_seats, booking, users, division and admin_profile) are shipped as one SQL dump, so the whole system can be restored in one step through phpMyAdmin.",
      },
      {
        title: "Search and live suggestions",
        body: "Route search matches a source and destination station pair in either direction, joining trains with their stops, classes, quotas and timetable. A small AJAX endpoint returns the first five matching trains, alphabetically, as JSON while the user types a name or number.",
      },
      {
        title: "Multi-passenger booking",
        body: "The booking form adds and removes passenger rows with jQuery. Each row posts as an array field (first name, last name, date of birth, gender and berth preference), so one submission books a whole group. A review step and payment screens for card, net banking and UPI complete the flow.",
      },
      {
        title: "Admin portal",
        body: "A separate authenticated area with a dashboard and management views for trains, stations, divisions, classes, seats, berths, tickets and users, plus forms to add and edit trains and to add, update and delete timetable entries.",
      },
      {
        title: "Accessibility and abuse protection",
        body: "Voice search uses the browser's Web Speech API, and the Google Translate element makes the interface multilingual. Google reCAPTCHA is embedded in the login and booking forms, and at login the token is verified on the server against the siteverify endpoint instead of being trusted from the client.",
      },
    ],
    decisions: [
      {
        title: "Plain PHP on XAMPP",
        body: "No build step and no framework to install: the project runs on any machine with XAMPP, which kept setup to copying a folder and importing one SQL file.",
      },
      {
        title: "Server-side CAPTCHA verification",
        body: "At login, the reCAPTCHA response is checked from PHP before credentials are even looked at, so a scripted client cannot skip the check.",
      },
      {
        title: "Separate passenger and admin applications",
        body: "The two portals have their own authentication, layouts and configuration, which keeps administrative operations out of the public surface.",
      },
    ],
    challenges: [
      {
        challenge: "Users often don't know the exact spelling of a station or train.",
        solution:
          "Live suggestions match on the train name and number together, and voice input fills the search box from speech.",
      },
      {
        challenge: "Booking for a family or group shouldn't take one form per person.",
        solution:
          "The form adds passenger rows dynamically and posts them as arrays, so one request carries the whole party with each person's berth preference.",
      },
      {
        challenge: "Return journeys use the same trains in the opposite direction.",
        solution: "The route query accepts the station pair in either order.",
      },
    ],
    retrospective: [
      "Passwords are stored as MD5 hashes. Today I would use password_hash and password_verify.",
      "Several queries build SQL by concatenating request parameters. I would move every query to prepared statements.",
      "Route search only matches trains whose endpoints are the chosen stations. The stops table already records stop order, so a graph search over it could find intermediate stations and connecting journeys.",
    ],
    figures: [
      {
        kind: "image",
        src: or2sTrainList,
        alt: "OR2S train list showing the search controls for source, destination, date, class and quota above a results table.",
        caption: "Train list: search by station pair, date, class and quota, with availability per train.",
        size: "half",
      },
      {
        kind: "image",
        src: or2sPayment,
        alt: "OR2S payment page with billing address and card details form.",
        caption: "Checkout: payment type tabs for card, net banking and UPI.",
        size: "half",
      },
      {
        kind: "code",
        file: "User/pages/getSearch.php",
        language: "php",
        startLine: 10,
        caption: "The live-suggestion endpoint: escape the input, take the top five matches and return them as JSON.",
        code: `// Search result
if($type == 1){
    $searchText = mysqli_real_escape_string($con,$_POST['search']);

    $sql = "SELECT id,train_num,train_name FROM trains where concat(train_name,train_num) like '%".$searchText."%' order by train_name asc limit 5";

    $result = mysqli_query($con,$sql);

    $search_arr = array();

    while($fetch = mysqli_fetch_assoc($result)){
        $id = $fetch['id'];
        $num = $fetch['train_num'];
        $name = $fetch['train_name'];

        $search_arr[] = array("id" => $id, "train_num" => $num, "train_name" => $name);
    }

    echo json_encode($search_arr);`,
      },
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
