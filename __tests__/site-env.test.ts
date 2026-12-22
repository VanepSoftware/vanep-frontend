import { afterEach, describe, expect, it, vi } from "vitest";

import { GET as getRobots } from "@/app/robots.txt/route";
import { isStagingSite, noindexHeaders } from "@/lib/site-env";

afterEach(() => vi.unstubAllEnvs());

describe("isStagingSite", () => {
  it("treats a missing value as production", () => {
    expect(isStagingSite({})).toBe(false);
    expect(isStagingSite({ VANEP_SITE_ENV: " " })).toBe(false);
    expect(isStagingSite({ VANEP_SITE_ENV: "production" })).toBe(false);
  });

  it("recognizes staging", () => {
    expect(isStagingSite({ VANEP_SITE_ENV: " Staging " })).toBe(true);
  });

  it("fails on an unknown value instead of silently indexing the site", () => {
    expect(() => isStagingSite({ VANEP_SITE_ENV: "stagin" })).toThrow("VANEP_SITE_ENV");
  });
});

describe("noindex", () => {
  it("adds no header in production", () => {
    expect(noindexHeaders({})).toEqual([]);
  });

  it("marks every path in staging", () => {
    expect(noindexHeaders({ VANEP_SITE_ENV: "staging" })).toEqual([
      { source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ]);
  });
});

describe("robots.txt", () => {
  it("does not exist in production", () => {
    expect(getRobots().status).toBe(404);
  });

  it("blocks staging but leaves the app link files reachable", async () => {
    vi.stubEnv("VANEP_SITE_ENV", "staging");

    const response = getRobots();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/plain");
    expect(await response.text()).toBe("User-agent: *\nAllow: /.well-known/\nDisallow: /\n");
  });
});
