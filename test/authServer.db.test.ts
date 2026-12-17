import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { createHash, randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import bcrypt from "bcryptjs";
import express from "express";
import cookieParser from "cookie-parser";
import type pg from "pg";

// Runs the auth server against a real PostgreSQL database. Skipped unless
// TEST_DATABASE_URL is set (npm run test:db reads it from .env).
//
// Everything happens in a new schema with a random name, made from
// createTables.sql and dropped at the end, so existing tables are never touched.
const databaseUrl = process.env.TEST_DATABASE_URL;
const schema = `weatherapp_test_${randomBytes(4).toString("hex")}`;

const ONE_DAY_SECONDS = 24 * 60 * 60;
const PASSWORD = "Password1!";

let pool: pg.Pool;
let deleteExpiredSessions: () => Promise<unknown>;
let server: Server;
let baseUrl: string;

describe.skipIf(!databaseUrl)("Auth server with PostgreSQL", () => {
  beforeAll(async () => {
    // db.ts reads DATABASE_URL when it is first imported.
    process.env.DATABASE_URL = databaseUrl;
    const db = await import("../src/api/express/db.ts");
    const { authRouter } = await import("../src/api/express/auth.ts");
    pool = db.pool;
    deleteExpiredSessions = db.deleteExpiredSessions;

    // Every pooled connection, including the server's, uses the throwaway schema.
    pool.on("connect", (client) => {
      client.query(`SET search_path TO "${schema}"`);
    });
    await pool.query(`CREATE SCHEMA "${schema}"`);
    const createTables = await readFile(
      new URL("../src/api/express/createTables.sql", import.meta.url),
      "utf8",
    );
    await pool.query(createTables);

    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use("/api", authRouter);
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server?.close(() => resolve()));
    await pool?.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await pool?.end();
  });

  beforeEach(async () => {
    await pool.query("TRUNCATE users, sessions RESTART IDENTITY CASCADE");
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
    return fetch(`${baseUrl}/me`, { headers: cookie ? { Cookie: cookie } : {} });
  }

  function authCookie(response: Response) {
    const header = response.headers
      .getSetCookie()
      .find((cookie) => cookie.startsWith("auth_token="));
    if (!header) throw new Error("Response did not set the auth_token cookie.");
    return header.split(";")[0];
  }

  async function sessionCount() {
    const { rows } = await pool.query("SELECT count(*)::int AS count FROM sessions");
    return rows[0].count as number;
  }

  it("registers, restores the session, and logs out", async () => {
    const registered = await post("/register", { username: "jdoe", password: PASSWORD });
    expect(registered.status).toBe(201);
    const cookie = authCookie(registered);

    const { rows: users } = await pool.query("SELECT username, password_hash FROM users");
    expect(users).toHaveLength(1);
    expect(users[0].username).toBe("jdoe");
    expect(await bcrypt.compare(PASSWORD, users[0].password_hash)).toBe(true);

    const { rows: sessions } = await pool.query("SELECT id FROM sessions");
    const token = cookie.slice("auth_token=".length);
    expect(sessions[0].id).toBe(createHash("sha256").update(token).digest("hex"));

    const me = await getMe(cookie);
    expect(me.status).toBe(200);
    expect(await me.json()).toEqual({ username: "jdoe" });

    expect((await post("/logout", undefined, cookie)).status).toBe(204);
    expect(await sessionCount()).toBe(0);
    expect((await getMe(cookie)).status).toBe(401);
  });

  it("logs in an existing user and rejects a wrong password", async () => {
    await post("/register", { username: "jdoe", password: PASSWORD });

    const wrong = await post("/login", { username: "jdoe", password: "Wrong1!pass" });
    expect(wrong.status).toBe(401);

    const right = await post("/login", { username: "jdoe", password: PASSWORD });
    expect(right.status).toBe(200);
    expect((await getMe(authCookie(right))).status).toBe(200);
  });

  it("returns 409 when the unique constraint rejects a taken username", async () => {
    await post("/register", { username: "jdoe", password: PASSWORD });

    const duplicate = await post("/register", { username: "jdoe", password: PASSWORD });

    expect(duplicate.status).toBe(409);
    expect(await duplicate.json()).toEqual({ error: "That username is taken" });
  });

  it("sets the session length in the database from Remember me", async () => {
    await post("/register", { username: "jdoe", password: PASSWORD });
    await pool.query("DELETE FROM sessions");

    await post("/login", { username: "jdoe", password: PASSWORD, rememberMe: false });
    await post("/login", { username: "jdoe", password: PASSWORD, rememberMe: true });

    const { rows } = await pool.query(
      `SELECT extract(epoch FROM expires_at - now())::int AS seconds_left
       FROM sessions ORDER BY expires_at`,
    );
    expect(rows[0].seconds_left).toBeGreaterThan(ONE_DAY_SECONDS - 60);
    expect(rows[0].seconds_left).toBeLessThanOrEqual(ONE_DAY_SECONDS);
    expect(rows[1].seconds_left).toBeGreaterThan(30 * ONE_DAY_SECONDS - 60);
    expect(rows[1].seconds_left).toBeLessThanOrEqual(30 * ONE_DAY_SECONDS);
  });

  it("rejects an expired session, and the cleanup job removes only expired ones", async () => {
    const first = await post("/register", { username: "jdoe", password: PASSWORD });
    const second = await post("/login", { username: "jdoe", password: PASSWORD });
    const expiredCookie = authCookie(first);
    const expiredId = createHash("sha256")
      .update(expiredCookie.slice("auth_token=".length))
      .digest("hex");
    await pool.query(
      "UPDATE sessions SET expires_at = now() - interval '1 minute' WHERE id = $1",
      [expiredId],
    );

    expect((await getMe(expiredCookie)).status).toBe(401);

    await deleteExpiredSessions();

    expect(await sessionCount()).toBe(1);
    expect((await getMe(authCookie(second))).status).toBe(200);
  });

  it("deletes a user's sessions when the user is deleted", async () => {
    const registered = await post("/register", { username: "jdoe", password: PASSWORD });

    await pool.query("DELETE FROM users WHERE username = 'jdoe'");

    expect(await sessionCount()).toBe(0);
    expect((await getMe(authCookie(registered))).status).toBe(401);
  });
});
