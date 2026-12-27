/**
 * Single source of truth for public profile content.
 * Professional experience is intentionally anonymised: no employer or client
 * identities, internal product or programme names, or proprietary details
 * belong in this file.
 */

export const site = {
  name: "Rakesh Mondal",
  handle: "rak3xh",
  role: "Software Engineer",
  url: "https://rak3xh-portfolio.vercel.app",
  location: "Bengaluru, India",
  email: "rakeshmondal859@gmail.com",
  description:
    "Rakesh Mondal is a software engineer who builds, debugs and modernises large Windows applications in C++, C# and .NET, along with the build automation and network diagnostics around them.",
  intro:
    "I build, debug and modernise large Windows applications in C++, C# and .NET, and the automation, build pipelines and network diagnostics that keep them shipping.",
  resume: {
    href: "/documents/Rakesh_Mondal_Resume.pdf",
    fileName: "Rakesh_Mondal_Resume.pdf",
    sizeLabel: "97 KB",
  },
  links: {
    github: "https://github.com/rak3xh",
    linkedin: "https://www.linkedin.com/in/rak3xh/",
    leetcode: "https://leetcode.com/u/rak3xh/",
    geeksforgeeks: "https://www.geeksforgeeks.org/user/rak3xh/",
  },
} as const;

export const coreStack = ["C++", "C#", ".NET", "MFC", "Win32", "PowerShell", "Jenkins", "Wireshark"] as const;

export type HighlightGroup = { title: string; items: string[] };

export type Experience = {
  role: string;
  start: string; // ISO yyyy-mm
  end: string | null;
  summary: string;
  note?: string;
  groups: HighlightGroup[];
  stack: string[];
};

export const experience: Experience[] = [
  {
    role: "Software Engineer",
    start: "2024-03",
    end: null,
    summary:
      "Building, debugging and modernising large Windows applications in C++, C# and VB.NET that are used to test network services, together with the build, packaging and deployment automation around them.",
    note: "Promoted in July 2026 with added responsibilities, and recognised with four internal awards.",
    groups: [
      {
        title: "Application development",
        items: [
          "Develop and maintain Windows applications in C++, C# .NET and VB.NET, delivering code changes for multiple requirements and 10+ new features on time.",
          "Implemented socket-programming changes that bridge different test instruments, then wrote and ran the related test cases.",
        ],
      },
      {
        title: "Codebase modernisation",
        items: [
          "Helped migrate the complete codebase to Visual Studio 2022: fixed C++ compilation errors and bugs under the new compiler, moved to the MFC v143 toolset and upgraded a legacy .NET Framework version to 4.8, using GitHub Copilot to speed up the work.",
        ],
      },
      {
        title: "Build & release automation",
        items: [
          "Reworked the PowerShell and Batch scripts that produce the VM deployment package for the Windows applications during the move from Perforce to Git (Bitbucket), cutting creation time by 40%.",
          "Created QCOW2 VM images and automated VM package builds with Jenkins and Bash, using Artifactory to upload and deploy builds.",
          "Automated installer build, deployment and regression processes with PowerShell and Bash, reducing effort by 20%.",
        ],
      },
      {
        title: "Debugging & quality",
        items: [
          "Debug complex issues with GDB, WinDbg and Wireshark, combining log-based root-cause analysis with TCP/IP, UDP and SIP packet analysis.",
          "Unit-tested 10+ test packs and worked with cross-functional teams in Agile/Scrum using JIRA.",
        ],
      },
    ],
    stack: ["C++", "C#", "VB.NET", "MFC", ".NET Framework 4.8", "PowerShell", "Bash", "Jenkins", "Artifactory", "GDB", "WinDbg", "Wireshark"],
  },
];

export const education = [
  {
    degree: "M.Sc. Computer Science",
    school: "Midnapore City College, Vidyasagar University",
    period: "2021 – 2023",
    score: "CGPA 9.21",
  },
  {
    degree: "B.Sc. Computer Science",
    school: "Midnapore College (Autonomous), Vidyasagar University",
    period: "2018 – 2021",
    score: "CGPA 7.97",
  },
] as const;

export const skills: { group: string; code: string; items: string[] }[] = [
  {
    group: "Programming languages",
    code: "lang",
    items: ["C++", "C", "C#", "Visual Basic .NET", "SQL", "PowerShell", "Bash", "Batch", "JavaScript", "PHP", "HTML & CSS", "TTCN-3"],
  },
  {
    group: "Frameworks & libraries",
    code: "libs",
    items: [".NET Framework", "MFC", "STL", "Win32 API", "GDI+", "Discord.Net"],
  },
  {
    group: "Systems & networking",
    code: "sys",
    items: ["TCP/IP", "UDP", "SIP", "Socket programming", "Packet analysis", "Linux", "QCOW2 VM images"],
  },
  {
    group: "Databases",
    code: "data",
    items: ["Microsoft SQL Server", "MySQL"],
  },
  {
    group: "Development tools",
    code: "tools",
    items: ["Visual Studio 2022", "Git", "Bitbucket", "Perforce", "Jenkins", "Artifactory", "GDB", "WinDbg", "Wireshark", "JIRA", "GitHub Copilot", "Claude Code"],
  },
  {
    group: "Engineering concepts",
    code: "core",
    items: ["Data structures & algorithms", "Object-oriented programming", "DBMS", "Computer networks", "Root-cause analysis", "SDLC", "Agile / Scrum"],
  },
];

export const achievements: { value: string; label: string; detail: string }[] = [
  {
    value: "1000+",
    label: "Problems solved",
    detail: "In C++, across LeetCode and GeeksforGeeks.",
  },
  {
    value: "365",
    label: "Day badge",
    detail: "LeetCode 365 Days Badge for a full year of daily problem solving.",
  },
  {
    value: "3040",
    label: "of 22,688",
    detail: "Rank in LeetCode Weekly Contest 383, with a contest rating of 1591.",
  },
  {
    value: "928",
    label: "of 10,500",
    detail: "Rank in GeeksforGeeks Job-a-thon 28 for freshers.",
  },
];

/** Verified impact figures shown in the hero (from the current résumé). */
export const impact = [
  { value: "40%", label: "faster deployment-package creation" },
  { value: "20%", label: "less effort through build automation" },
  { value: "10+", label: "features shipped on Windows apps" },
  { value: "1000+", label: "algorithm problems solved in C++" },
] as const;
