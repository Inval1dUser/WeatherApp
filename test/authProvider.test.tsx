// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { useAuth } from "../src/AuthContext";
import AuthProvider from "../src/AuthProvider";
import { getSession } from "../src/api/authClient";

vi.mock("../src/api/authClient", () => ({
  getSession: vi.fn(),
}));

const getSessionMock = vi.mocked(getSession);

function AuthStatus() {
  const { isLoggedIn, isLoading } = useAuth();
  if (isLoading) return <p>Checking session</p>;
  return <p>{isLoggedIn ? "Logged in" : "Logged out"}</p>;
}

function renderProvider() {
  return render(
    <AuthProvider>
      <AuthStatus />
    </AuthProvider>,
  );
}

beforeEach(() => {
  getSessionMock.mockReset();
});

afterEach(() => {
  cleanup();
});

describe("AuthProvider", () => {
  it("is loading until the session check finishes", () => {
    getSessionMock.mockReturnValue(new Promise(() => {}));

    renderProvider();

    expect(screen.getByText("Checking session")).toBeTruthy();
  });

  it("restores the login when the server finds a session", async () => {
    getSessionMock.mockResolvedValue({ username: "jdoe" });

    renderProvider();

    expect(await screen.findByText("Logged in")).toBeTruthy();
  });

  it("is logged out when there is no session", async () => {
    getSessionMock.mockResolvedValue(null);

    renderProvider();

    expect(await screen.findByText("Logged out")).toBeTruthy();
  });

  it("is logged out when the server can't be reached", async () => {
    getSessionMock.mockRejectedValue(new TypeError("Failed to fetch"));

    renderProvider();

    expect(await screen.findByText("Logged out")).toBeTruthy();
  });

  it("cancels the session check when it unmounts", () => {
    getSessionMock.mockReturnValue(new Promise(() => {}));

    const { unmount } = renderProvider();
    const signal = getSessionMock.mock.calls[0][0];
    unmount();

    expect(signal?.aborted).toBe(true);
  });
});
