import { afterEach, describe, expect, it, vi } from "vitest";

import { POST as forgotPassword } from "@/app/api/auth/forgot-password/route";
import { POST as resetPassword } from "@/app/api/auth/reset-password/route";

function jsonRequest(body: unknown) {
  return new Request("http://localhost/api", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

function backendReply(status: number, body?: unknown) {
  return new Response(body === undefined ? "" : JSON.stringify(body), { status });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("POST /api/auth/forgot-password", () => {
  it("sends the trimmed email to the backend", async () => {
    const fetchMock = vi.fn().mockResolvedValue(backendReply(200, { success: true }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await forgotPassword(jsonRequest({ email: " lika@sdsu.edu " }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true });
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/auth\/forgot-password$/);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ email: "lika@sdsu.edu" });
  });

  it("rejects a missing email without calling the backend", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await forgotPassword(jsonRequest({}));

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 503 when the backend cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));

    const response = await forgotPassword(jsonRequest({ email: "lika@sdsu.edu" }));

    expect(response.status).toBe(503);
  });
});

describe("POST /api/auth/reset-password", () => {
  it("sends the token and new password to the backend", async () => {
    const fetchMock = vi.fn().mockResolvedValue(backendReply(200, { success: true }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await resetPassword(
      jsonRequest({ token: "abc123", new_password: "Newpassword1!" }),
    );

    expect(response.status).toBe(200);
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/auth\/reset-password$/);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      token: "abc123",
      new_password: "Newpassword1!",
    });
  });

  it("explains an invalid or expired token", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(backendReply(400)));

    const response = await resetPassword(
      jsonRequest({ token: "old", new_password: "Newpassword1!" }),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      success: false,
      error: "This reset link is invalid or has expired. Please request a new one.",
    });
  });

  it("rejects a missing token without calling the backend", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await resetPassword(jsonRequest({ new_password: "Newpassword1!" }));

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  describe("auth cookies", () => {
    const validRequest = () =>
      jsonRequest({ token: "abc123", new_password: "Newpassword1!" });

    it("clears both login cookies after a successful reset", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(backendReply(200)));

      const response = await resetPassword(validRequest());

      const setCookies = response.headers.getSetCookie();
      for (const name of ["access_token", "refresh_token"]) {
        const cookie = setCookies.find((value) => value.startsWith(`${name}=;`));
        expect(cookie, `${name} should be cleared`).toBeDefined();
        expect(cookie).toMatch(/Max-Age=0/i);
        expect(cookie).toMatch(/HttpOnly/i);
        expect(cookie).toMatch(/Path=\//i);
      }
    });

    it("keeps the login cookies when the token is invalid", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(backendReply(400)));

      const response = await resetPassword(validRequest());

      expect(response.status).toBe(400);
      expect(response.headers.getSetCookie()).toEqual([]);
    });

    it("keeps the login cookies when the backend cannot be reached", async () => {
      vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));

      const response = await resetPassword(validRequest());

      expect(response.status).toBe(503);
      expect(response.headers.getSetCookie()).toEqual([]);
    });

    it("keeps the login cookies when the request is missing fields", async () => {
      vi.stubGlobal("fetch", vi.fn());

      const response = await resetPassword(jsonRequest({ token: "abc123" }));

      expect(response.status).toBe(400);
      expect(response.headers.getSetCookie()).toEqual([]);
    });
  });
});
