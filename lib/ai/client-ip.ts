import { hmacSha256, toHex } from "@/lib/ai/crypto";

/**
 * Trustworthy visitor IP on Vercel.
 *
 * Vercel's edge sets `x-vercel-forwarded-for` / `x-forwarded-for` /
 * `x-real-ip`; its docs state it overwrites X-Forwarded-For to prevent IP
 * spoofing. We read ONLY those headers, and only when running on Vercel.
 * Values from the request body or custom headers are never trusted.
 * (To be re-verified on the Preview deployment with a forged header.)
 *
 * The limiter never sees the raw IP: it receives a keyed hash of the IPv4
 * address or of the IPv6 /64 network, so one device cannot rotate through
 * the many addresses of its own /64.
 */

const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;

function expandIpv6(ip: string): string[] | null {
  if (!/^[0-9a-f:]+$/i.test(ip) || ip.split("::").length > 2) return null;
  const [head, tail = ""] = ip.split("::");
  const h = head ? head.split(":") : [];
  const t = tail ? tail.split(":") : [];
  const missing = 8 - h.length - t.length;
  if ((ip.includes("::") && missing < 1) || (!ip.includes("::") && missing !== 0)) return null;
  const groups = [...h, ...Array(Math.max(missing, 0)).fill("0"), ...t];
  if (groups.length !== 8 || groups.some((g) => !/^[0-9a-f]{1,4}$/i.test(g))) return null;
  return groups.map((g) => g.toLowerCase().padStart(4, "0"));
}

/** Returns the rate-limit bucket for an IP (IPv4 address or IPv6 /64), or null if invalid. */
export function ipBucket(ip: string): string | null {
  const value = ip.trim();
  if (IPV4.test(value)) return `v4:${value}`;
  const mapped = value.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped && IPV4.test(mapped[1])) return `v4:${mapped[1]}`;
  const groups = expandIpv6(value);
  return groups ? `v6:${groups.slice(0, 4).join(":")}::/64` : null;
}

export type IpResult = { ok: true; bucket: string } | { ok: false };

export function clientIpBucket(headers: Headers, env: Record<string, string | undefined>): IpResult {
  if (env.VERCEL !== "1") {
    // Local development and tests: there is no trusted proxy, so every
    // request shares one bucket. Never derive identity from client headers here.
    return { ok: true, bucket: "v4:127.0.0.1" };
  }
  for (const name of ["x-vercel-forwarded-for", "x-forwarded-for", "x-real-ip"]) {
    const first = headers.get(name)?.split(",")[0]?.trim();
    if (first) {
      const bucket = ipBucket(first);
      return bucket ? { ok: true, bucket } : { ok: false };
    }
  }
  return { ok: false };
}

/** Keyed hash so the limiter (and any logs it keeps) never store raw IPs. */
export async function ipKey(bucket: string, secret: string): Promise<string> {
  return toHex(await hmacSha256(secret, `rak3xh-ai/ip/v1|${bucket}`)).slice(0, 32);
}
