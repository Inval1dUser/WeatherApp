// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import LoginForm from "../src/components/LoginForm";
import RegisterForm from "../src/components/RegisterForm";
import AuthModal from "../src/components/AuthModal";
import { ApiError } from "../src/api/apiClient";
import { login, register } from "../src/api/authClient";

vi.mock("../src/api/authClient", () => ({
  login: vi.fn(),
  register: vi.fn(),
}));

const loginMock = vi.mocked(login);
const registerMock = vi.mocked(register);
const PASSWORD = "Password1!";

function fill(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

// Submits through the form's own handler, so the app's checks run, not the browser's.
function submit() {
  fireEvent.submit(document.querySelector("form")!);
}

beforeEach(() => {
  loginMock.mockReset();
  registerMock.mockReset();
});

afterEach(() => {
  cleanup();
});

describe("LoginForm", () => {
  it("logs in with the entered details and reports success", async () => {
    loginMock.mockResolvedValue({ username: "jdoe" });
    const onSuccess = vi.fn();
    render(<LoginForm onSuccess={onSuccess} />);

    fill(/^Username/, "jdoe");
    fill(/^Password/, PASSWORD);
    submit();

    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
    expect(loginMock).toHaveBeenCalledWith("jdoe", PASSWORD, false);
  });

  it("sends Remember me when it is checked", async () => {
    loginMock.mockResolvedValue({ username: "jdoe" });
    render(<LoginForm onSuccess={vi.fn()} />);

    fill(/^Username/, "jdoe");
    fill(/^Password/, PASSWORD);
    fireEvent.click(screen.getByLabelText("Remember me"));
    submit();

    await vi.waitFor(() =>
      expect(loginMock).toHaveBeenCalledWith("jdoe", PASSWORD, true),
    );
  });

  it("asks for a username instead of sending a blank one", async () => {
    render(<LoginForm onSuccess={vi.fn()} />);

    fill(/^Username/, "   ");
    fill(/^Password/, PASSWORD);
    submit();

    expect(await screen.findByText("Enter a username.")).toBeTruthy();
    expect(loginMock).not.toHaveBeenCalled();
  });

  it("shows the password rules as the user types and doesn't submit", () => {
    render(<LoginForm onSuccess={vi.fn()} />);

    fill(/^Username/, "jdoe");
    fill(/^Password/, "short");
    expect(screen.getByText("Password must be at least 8 characters.")).toBeTruthy();

    fill(/^Password/, "longenough");
    expect(
      screen.getByText(
        "Password must contain at least one special character (!@#$%^&*).",
      ),
    ).toBeTruthy();

    submit();
    expect(loginMock).not.toHaveBeenCalled();
  });

  it("shows the server's message when the login is rejected", async () => {
    loginMock.mockRejectedValue(new ApiError("Invalid username or password", 401));
    const onSuccess = vi.fn();
    render(<LoginForm onSuccess={onSuccess} />);

    fill(/^Username/, "jdoe");
    fill(/^Password/, PASSWORD);
    submit();

    expect(await screen.findByText("Invalid username or password")).toBeTruthy();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("explains when the server can't be reached", async () => {
    loginMock.mockRejectedValue(new TypeError("Failed to fetch"));
    render(<LoginForm onSuccess={vi.fn()} />);

    fill(/^Username/, "jdoe");
    fill(/^Password/, PASSWORD);
    submit();

    expect(
      await screen.findByText("Unable to connect to the server. Please try again."),
    ).toBeTruthy();
  });

  it("shows a busy button while the login request runs", async () => {
    let finishLogin!: () => void;
    loginMock.mockReturnValue(
      new Promise((resolve) => {
        finishLogin = () => resolve({ username: "jdoe" });
      }),
    );
    render(<LoginForm onSuccess={vi.fn()} />);

    fill(/^Username/, "jdoe");
    fill(/^Password/, PASSWORD);
    submit();

    const busyButton = await screen.findByRole("button", { name: "Logging in" });
    expect(busyButton.hasAttribute("disabled")).toBe(true);

    finishLogin();
    expect(await screen.findByRole("button", { name: "Login" })).toBeTruthy();
  });
});

describe("RegisterForm", () => {
  it("registers with the entered details and reports success", async () => {
    registerMock.mockResolvedValue({ username: "jdoe" });
    const onSuccess = vi.fn();
    render(<RegisterForm onSuccess={onSuccess} />);

    fill(/^Username/, "jdoe");
    fill(/^Password/, PASSWORD);
    fill(/^Confirm Password/, PASSWORD);
    submit();

    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
    expect(registerMock).toHaveBeenCalledWith("jdoe", PASSWORD);
  });

  it("shows an error on the confirm field when the passwords don't match", () => {
    render(<RegisterForm onSuccess={vi.fn()} />);

    fill(/^Username/, "jdoe");
    fill(/^Password/, PASSWORD);
    fill(/^Confirm Password/, "Different1!");
    submit();

    const confirm = screen.getByLabelText(/^Confirm Password/);
    expect(screen.getByText("Passwords do not match.")).toBeTruthy();
    expect(confirm.getAttribute("aria-invalid")).toBe("true");
    expect(registerMock).not.toHaveBeenCalled();
  });

  it("shows the server's message when the username is taken", async () => {
    registerMock.mockRejectedValue(new ApiError("That username is taken", 409));
    render(<RegisterForm onSuccess={vi.fn()} />);

    fill(/^Username/, "jdoe");
    fill(/^Password/, PASSWORD);
    fill(/^Confirm Password/, PASSWORD);
    submit();

    expect(await screen.findByText("That username is taken")).toBeTruthy();
  });
});

describe("AuthModal", () => {
  function renderModal() {
    const onClose = vi.fn();
    const onLoginSuccess = vi.fn();
    render(<AuthModal isOpen onClose={onClose} onLoginSuccess={onLoginSuccess} />);
    return { onClose, onLoginSuccess };
  }

  it("opens on the login form and switches to registration", () => {
    renderModal();

    expect(screen.getByRole("heading", { name: "Login" })).toBeTruthy();
    expect(screen.queryByLabelText(/^Confirm Password/)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Register" }));

    expect(screen.getByRole("heading", { name: "Register" })).toBeTruthy();
    expect(screen.getByLabelText(/^Confirm Password/)).toBeTruthy();
  });

  it("closes from the close button", () => {
    const { onClose } = renderModal();

    fireEvent.click(screen.getByRole("button", { name: "close" }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("reports a successful login and closes", async () => {
    loginMock.mockResolvedValue({ username: "jdoe" });
    const { onClose, onLoginSuccess } = renderModal();

    fill(/^Username/, "jdoe");
    fill(/^Password/, PASSWORD);
    submit();

    await vi.waitFor(() => expect(onLoginSuccess).toHaveBeenCalledOnce());
    expect(onClose).toHaveBeenCalledOnce();
  });
});
