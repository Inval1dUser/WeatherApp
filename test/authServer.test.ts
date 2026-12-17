import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import express from "express";
import cookieParser from "cookie-parser";

// In-memory stand-in for PostgreSQL. It answers only the queries auth.ts sends,
// and throws on anything else so a changed query can't pass by accident.
interface UserRow {
  id: number;
  username: string;
  password_hash: string;
}

interface SessionRow {
  id: string;
  user_id: number;
  expires_at: Date;
}

const db = vi.hoisted(() => ({
  users: [] as UserRow[],
  sessions: [] as SessionRow[],
}));

vi.mock("../src/api/express/db.ts", () => ({
  pool: {
    query: vi.fn(async (sql: string, params: unknown[] = []) => {
      const query = sql.replace(/\s+/g, " ").trim();

      if (query.startsWith("INSERT INTO users")) {
        const [username, passwordHash] = params as [string, string];
        if (db.users.some((user) => user.username === username)) {
          throw Object.assign(new Error("duplicate key"), { code: "23505" });
        }
        const id = db.users.length + 1;
        db.users.push({ id, username, password_hash: passwordHash });
        return { rows: [{ id }] };
      }

      if (query.startsWith("SELECT id, password_hash FROM users")) {
        const user = db.users.find((row) => row.username === params[0]);
        return { rows: user ? [user] : [] };
      }

      if (query.startsWith("INSERT INTO sessions")) {
        const [id, userId, seconds] = params as [string, number, number];
        db.sessions.push({
          id,
          user_id: userId,
          expires_at: new Date(Date.now() + seconds * 1000),
        });
        return { rows: [] };
      }

      if (query.startsWith("SELECT u.username FROM sessions")) {
        const session = db.sessions.find(
          (row) => row.id === params[0] && row.expires_at > new Date(),
        );
        const user = db.users.find((row) => row.id === session?.user_id);
        return { rows: user ? [{ username: user.username }] : [] };
      }

      if (query.startsWith("DELETE FROM sessions WHERE id")) {
        db.sessions = db.sessions.filter((row) => row.id !== params[0]);
        return { rows: [] };
      }

      throw new Error(`Unexpected query: ${query}`);
    }),
  },
}));

const { authRouter } = await import("../src/api/express/auth.ts");

const ONE_DAY_SECONDS = 24 * 60 * 60;
const PASSWORD = "Password1!";

let server: Server;
let baseUrl: string;

// Same middleware as index.ts, without the listener on port 8000 or the cleanup timer.
beforeAll(async () => {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use("/api", authRouter);

  server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

beforeEach(() => {
  db.users = [];
  db.sessions = [];
});

function post(path: string, body?: unknown, cookie?: string) {
  return fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function getMe(cookie?: string) {
  return fetch(`${baseUrl}/me`, {
    headers: cookie ? { Cookie: cookie } : {},
  });
}

function authCookieHeader(response: Response) {
  const header = response.headers
    .getSetCookie()
    .find((cookie) => cookie.startsWith("auth_token="));
  if (!header) throw new Error("Response did not set the auth_token cookie.");
  return header;
}

// "auth_token=abc; Path=/; HttpOnly" -> "auth_token=abc", ready to send back.
function authCookie(response: Response) {
  return authCookieHeader(response).split(";")[0];
}

function tokenHash(cookie: string) {
  const token = cookie.slice("auth_token=".length);
  return createHash("sha256").update(token).digest("hex");
}

async function addUser(username: string, password = PASSWORD) {
  // A low cost keeps the test fast; bcrypt.compare reads the cost from the hash.
  db.users.push({
    id: db.users.length + 1,
    username,
    password_hash: await bcrypt.hash(password, 4),
  });
}

describe("POST /api/register", () => {
  it("creates the user, stores a hashed password and logs them in", async () => {
    const response = await post("/register", {
      username: "jdoe",
      password: PASSWORD,
    });

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ username: "jdoe" });

    expect(db.users).toHaveLength(1);
    expect(db.users[0].password_hash).not.toBe(PASSWORD);
    expect(await bcrypt.compare(PASSWORD, db.users[0].password_hash)).toBe(true);

    const me = await getMe(authCookie(response));
    expect(await me.json()).toEqual({ username: "jdoe" });
  });

  it("rejects a password shorter than 8 characters", async () => {
    const response = await post("/register", {
      username: "jdoe",
      password: "Short1!",
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Username and a password of at least 8 characters are required",
    });
    expect(db.users).toHaveLength(0);
  });

  it("rejects a missing or blank username", async () => {
    const missing = await post("/register", { password: PASSWORD });
    const blank = await post("/register", { username: "   ", password: PASSWORD });

    expect(missing.status).toBe(400);
    expect(blank.status).toBe(400);
    expect(db.users).toHaveLength(0);
  });

  it("rejects a username that is already taken", async () => {
    await addUser("jdoe");

    const response = await post("/register", {
      username: "jdoe",
      password: PASSWORD,
    });

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "That username is taken" });
    expect(db.users).toHaveLength(1);
  });
});

describe("POST /api/login", () => {
  beforeEach(async () => {
    await addUser("jdoe");
  });

  it("logs in with the right password and sets a secure session cookie", async () => {
    const response = await post("/login", {
      username: "jdoe",
      password: PASSWORD,
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ username: "jdoe" });

    const header = authCookieHeader(response);
    expect(header).toContain("HttpOnly");
    expect(header).toContain("SameSite=Strict");
    expect(header).toContain("Path=/");
  });

  it("stores only a hash of the session token", async () => {
    const response = await post("/login", {
      username: "jdoe",
      password: PASSWORD,
    });
    const cookie = authCookie(response);

    expect(db.sessions).toHaveLength(1);
    expect(db.sessions[0].id).toBe(tokenHash(cookie));
    expect(db.sessions[0].id).not.toBe(cookie.slice("auth_token=".length));
  });

  it("rejects a wrong password", async () => {
    const response = await post("/login", {
      username: "jdoe",
      password: "WrongPassword1!",
    });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      error: "Invalid username or password",
    });
    expect(response.headers.getSetCookie()).toEqual([]);
    expect(db.sessions).toHaveLength(0);
  });

  it("gives the same error for an unknown username", async () => {
    const response = await post("/login", {
      username: "nobody",
      password: PASSWORD,
    });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      error: "Invalid username or password",
    });
  });

  it("without Remember me, uses a browser-session cookie and a one-day session", async () => {
    const response = await post("/login", {
      username: "jdoe",
      password: PASSWORD,
      rememberMe: false,
    });

    expect(authCookieHeader(response)).not.toContain("Max-Age");
    const secondsLeft = (db.sessions[0].expires_at.getTime() - Date.now()) / 1000;
    expect(secondsLeft).toBeGreaterThan(ONE_DAY_SECONDS - 60);
    expect(secondsLeft).toBeLessThanOrEqual(ONE_DAY_SECONDS);
  });

  it("with Remember me, keeps the cookie and session for 30 days", async () => {
    const response = await post("/login", {
      username: "jdoe",
      password: PASSWORD,
      rememberMe: true,
    });

    expect(authCookieHeader(response)).toContain(
      `Max-Age=${30 * ONE_DAY_SECONDS}`,
    );
    const secondsLeft = (db.sessions[0].expires_at.getTime() - Date.now()) / 1000;
    expect(secondsLeft).toBeGreaterThan(30 * ONE_DAY_SECONDS - 60);
    expect(secondsLeft).toBeLessThanOrEqual(30 * ONE_DAY_SECONDS);
  });
});

describe("GET /api/me", () => {
  it("returns 401 without a cookie", async () => {
    const response = await getMe();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Not logged in" });
  });

  it("returns 401 for a token with no session", async () => {
    const response = await getMe("auth_token=made-up-token");

    expect(response.status).toBe(401);
  });

  it("returns the username for a valid session", async () => {
    await addUser("jdoe");
    const login = await post("/login", { username: "jdoe", password: PASSWORD });

    const response = await getMe(authCookie(login));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ username: "jdoe" });
  });

  it("returns 401 once the session has expired", async () => {
    await addUser("jdoe");
    const login = await post("/login", { username: "jdoe", password: PASSWORD });
    db.sessions[0].expires_at = new Date(Date.now() - 1000);

    const response = await getMe(authCookie(login));

    expect(response.status).toBe(401);
  });
});

describe("POST /api/logout", () => {
  it("deletes the session on the server and clears the cookie", async () => {
    await addUser("jdoe");
    const login = await post("/login", { username: "jdoe", password: PASSWORD });
    const cookie = authCookie(login);

    const response = await post("/logout", undefined, cookie);

    expect(response.status).toBe(204);
    expect(db.sessions).toHaveLength(0);
    expect(authCookieHeader(response)).toMatch(/^auth_token=;.*Expires=Thu, 01 Jan 1970/);

    // The old cookie no longer works, even if the browser kept it.
    expect((await getMe(cookie)).status).toBe(401);
  });

  it("only ends the session it was given", async () => {
    await addUser("jdoe");
    const laptop = await post("/login", { username: "jdoe", password: PASSWORD });
    const phone = await post("/login", { username: "jdoe", password: PASSWORD });

    await post("/logout", undefined, authCookie(laptop));

    expect((await getMe(authCookie(laptop))).status).toBe(401);
    expect((await getMe(authCookie(phone))).status).toBe(200);
  });

  it("succeeds without a cookie", async () => {
    const response = await post("/logout");

    expect(response.status).toBe(204);
  });
});
