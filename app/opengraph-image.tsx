import { ogSize, renderOg } from "@/lib/og";

export const alt = "Rakesh Mondal, Software Engineer: Windows applications in C++, C# and .NET";
export const size = ogSize;
export const contentType = "image/png";

export default function OpengraphImage() {
  return renderOg({
    eyebrow: "// software engineer · bengaluru, india",
    title: "Rakesh Mondal",
    subtitle: "Windows applications in C++, C# and .NET",
    tags: ["C++", "C#", ".NET", "MFC", "PowerShell", "Jenkins"],
  });
}
