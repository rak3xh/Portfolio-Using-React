import { site } from "@/content/site";

/**
 * Owner-reviewed public facts and pre-written answers for RAK3XH AI.
 *
 * Everything here mirrors text already published on the portfolio. Nothing
 * may come from the résumé PDF, private files or the repository, and no
 * employer or client may be named: the professional role is always
 * "Software Engineer". Suggestion answers are served without calling the
 * model, so they cost no quota.
 */

/** Mirrors the About section on the home page. */
export const ABOUT_FACTS = [
  "Rakesh is from New Delhi and studied computer science in West Bengal (B.Sc., then M.Sc., at Vidyasagar University) before moving to Bengaluru to work as a software engineer.",
  "Most of what he builds runs on Windows: C++ and C# applications, the MFC and .NET layers beneath them, and the scripts and pipelines that build and ship them.",
  "He likes knowing what sits beneath the framework, which is why his GitHub has raw Win32 programs next to .NET services and a full-stack web application.",
  "Outside work he enjoys games, volleyball and travelling.",
] as const;

/** How the assistant must describe the current role. Employer and client are never named. */
export const ROLE_POLICY =
  "His current position is Software Engineer (since March 2024). The employer and any clients are not named publicly; if asked, say that the portfolio describes the role without naming the company.";

export type Suggestion = { id: string; label: string; answer: string; links: string[] };

export const SUGGESTIONS: readonly Suggestion[] = [
  {
    id: "build",
    label: "What does Rakesh build?",
    answer:
      "Rakesh builds, debugs and modernises large Windows applications in C++, C# and .NET, together with the build pipelines, automation and network diagnostics that keep them shipping. Outside work he publishes C++ problem solving and smaller open-source projects on GitHub.",
    links: ["page:experience", "page:work"],
  },
  {
    id: "cpp",
    label: "Tell me about his C++ experience.",
    answer:
      "C++ is at the centre of his work. He develops and maintains Windows applications in C++ and MFC, helped migrate a complete codebase to Visual Studio 2022 and the MFC v143 toolset, and debugs complex issues with GDB and WinDbg. On GitHub he has native Win32 programs written in C++ and a log of more than 1,900 C++ solutions.",
    links: ["project:win32-applications", "project:dsa-practice-cpp", "page:experience"],
  },
  {
    id: "projects",
    label: "Show me his projects.",
    answer:
      "Four featured projects: an Online Railway Reservation System in PHP and MySQL, a Discord bot in C# on .NET 6, native Win32 applications in C++, and a C++ problem-solving log with more than 1,900 solutions.",
    links: ["project:railway-reservation-system", "project:discord-bot", "project:win32-applications", "project:dsa-practice-cpp"],
  },
  {
    id: "achievements",
    label: "What are his coding achievements?",
    answer:
      "He has solved 1000+ problems in C++ across LeetCode and GeeksforGeeks and holds the LeetCode 365 Days Badge. He ranked 3040 of 22,688 in LeetCode Weekly Contest 383 (contest rating 1591) and 928 of 10,500 in GeeksforGeeks Job-a-thon 28.",
    links: ["page:achievements", "profile:leetcode", "profile:geeksforgeeks"],
  },
  {
    id: "contact",
    label: "How can I contact him?",
    answer: `Email ${site.email}, use the contact form on the portfolio, or connect on LinkedIn.`,
    links: ["contact:email", "page:contact", "profile:linkedin"],
  },
];
