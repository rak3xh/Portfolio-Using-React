import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };

/** Social sharing card in the site's dark identity, carrying the original logo. */
export async function renderOg({ eyebrow, title, subtitle, tags }: { eyebrow: string; title: string; subtitle: string; tags: string[] }) {
  const logo = await readFile(join(process.cwd(), "assets", "brand", "rak3xh-logo.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;
  const long = title.length > 26;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0a0c0f",
          backgroundImage:
            "radial-gradient(circle at 88% 8%, rgba(196,240,74,0.22), transparent 45%), linear-gradient(rgba(236,239,243,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(236,239,243,0.05) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 44px 44px, 44px 44px",
          color: "#eceff3",
          padding: "60px 72px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc} width={114} height={65} alt="" />
          <div style={{ width: 1, height: 40, background: "#323a45" }} />
          <span style={{ fontSize: 24, color: "#808997", fontFamily: "monospace" }}>{eyebrow}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: long ? 92 : 128, fontWeight: 700, letterSpacing: long ? -3 : -5, lineHeight: 1 }}>
            {title}
          </div>
          <div style={{ display: "flex", marginTop: 24, fontSize: 36, color: "#b6bdc8" }}>{subtitle}</div>
        </div>
        <div style={{ display: "flex", gap: 12, fontSize: 24, fontFamily: "monospace" }}>
          {tags.map((t) => (
            <div key={t} style={{ display: "flex", padding: "8px 16px", border: "1px solid #323a45", borderRadius: 10, color: "#b6bdc8" }}>
              {t}
            </div>
          ))}
        </div>
      </div>
    ),
    ogSize,
  );
}
