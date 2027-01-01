import { describe, expect, it } from "vitest";
import { rejectCrossSiteWrite } from "../src/lib/write-guard";

describe("write guard", () => {
  it("allows same-origin browser writes", () => {
    const request = new Request("http://127.0.0.1:43123/api/eval", {
      method: "POST",
      headers: { "sec-fetch-site": "same-origin" },
    });
    expect(rejectCrossSiteWrite(request)).toBeNull();
  });

  it("rejects cross-site writes", () => {
    const request = new Request("http://127.0.0.1:43123/api/eval", {
      method: "POST",
      headers: { "sec-fetch-site": "cross-site", origin: "https://evil.example" },
    });
    const response = rejectCrossSiteWrite(request);
    expect(response?.status).toBe(403);
  });

  it("rejects writes with no origin signal", () => {
    const request = new Request("http://127.0.0.1:43123/api/notes", { method: "POST" });
    const response = rejectCrossSiteWrite(request);
    expect(response?.status).toBe(403);
  });
});
