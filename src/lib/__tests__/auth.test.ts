// @vitest-environment node
import { describe, test, expect, vi, beforeEach } from "vitest";
import { SignJWT, jwtVerify } from "jose";

vi.mock("server-only", () => ({}));

const mockCookieSet = vi.fn();
const mockCookieGet = vi.fn();
const mockCookieStore = { set: mockCookieSet, get: mockCookieGet };
vi.mock("next/headers", () => ({
  cookies: vi.fn(() => Promise.resolve(mockCookieStore)),
}));

const JWT_SECRET = new TextEncoder().encode("development-secret-key");

async function mintToken(
  payload: object,
  expirationTime: string = "7d"
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(expirationTime)
    .setIssuedAt()
    .sign(JWT_SECRET);
}

describe("createSession", () => {
  beforeEach(() => {
    mockCookieSet.mockClear();
    mockCookieGet.mockClear();
  });

  test("sets a cookie named auth-token", async () => {
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "user@example.com");

    expect(mockCookieSet).toHaveBeenCalledOnce();
    const [name] = mockCookieSet.mock.calls[0];
    expect(name).toBe("auth-token");
  });

  test("cookie has correct httpOnly, secure, sameSite, and path options", async () => {
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "user@example.com");

    const [, , options] = mockCookieSet.mock.calls[0];
    expect(options.httpOnly).toBe(true);
    expect(options.secure).toBe(false); // NODE_ENV is "test", not "production"
    expect(options.sameSite).toBe("lax");
    expect(options.path).toBe("/");
  });

  test("cookie expiry is approximately 7 days from now", async () => {
    const before = Date.now();
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "user@example.com");
    const after = Date.now();

    const [, , options] = mockCookieSet.mock.calls[0];
    const expiresMs = options.expires.getTime();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

    expect(expiresMs).toBeGreaterThanOrEqual(before + sevenDaysMs);
    expect(expiresMs).toBeLessThanOrEqual(after + sevenDaysMs);
  });

  test("token is a valid JWT containing userId and email", async () => {
    const { createSession } = await import("@/lib/auth");
    await createSession("user-42", "test@example.com");

    const [, token] = mockCookieSet.mock.calls[0];
    const { payload } = await jwtVerify(token, JWT_SECRET);

    expect(payload.userId).toBe("user-42");
    expect(payload.email).toBe("test@example.com");
  });

  test("token uses HS256 algorithm", async () => {
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "user@example.com");

    const [, token] = mockCookieSet.mock.calls[0];
    const header = JSON.parse(atob(token.split(".")[0]));
    expect(header.alg).toBe("HS256");
  });

  test("token expires in 7 days", async () => {
    const before = Math.floor(Date.now() / 1000);
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "user@example.com");
    const after = Math.floor(Date.now() / 1000);

    const [, token] = mockCookieSet.mock.calls[0];
    const { payload } = await jwtVerify(token, JWT_SECRET);

    const sevenDaysSec = 7 * 24 * 60 * 60;
    expect(payload.exp).toBeGreaterThanOrEqual(before + sevenDaysSec);
    expect(payload.exp).toBeLessThanOrEqual(after + sevenDaysSec);
  });
});

describe("getSession", () => {
  beforeEach(() => {
    mockCookieGet.mockClear();
  });

  test("returns null when no cookie is present", async () => {
    mockCookieGet.mockReturnValue(undefined);
    const { getSession } = await import("@/lib/auth");

    const session = await getSession();
    expect(session).toBeNull();
  });

  test("returns null when token is invalid", async () => {
    mockCookieGet.mockReturnValue({ value: "not.a.valid.token" });
    const { getSession } = await import("@/lib/auth");

    const session = await getSession();
    expect(session).toBeNull();
  });

  test("returns null when token is expired", async () => {
    const expiredToken = await mintToken(
      { userId: "user-1", email: "user@example.com" },
      "-1s"
    );
    mockCookieGet.mockReturnValue({ value: expiredToken });
    const { getSession } = await import("@/lib/auth");

    const session = await getSession();
    expect(session).toBeNull();
  });

  test("returns session payload for a valid token", async () => {
    const token = await mintToken({ userId: "user-99", email: "valid@example.com" });
    mockCookieGet.mockReturnValue({ value: token });
    const { getSession } = await import("@/lib/auth");

    const session = await getSession();
    expect(session).not.toBeNull();
    expect(session?.userId).toBe("user-99");
    expect(session?.email).toBe("valid@example.com");
  });
});
