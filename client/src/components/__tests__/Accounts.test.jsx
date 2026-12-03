import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import { AuthProvider } from "../AuthProvider";
import { RegisterForm } from "../RegisterForm";
import { LoginForm } from "../LoginForm";
import { NavBar } from "../NavBar";
import { saveToken } from "../../lib/auth";

afterEach(() => vi.unstubAllGlobals());

function renderAccounts(path = "/register") {
  render(<AuthProvider><MemoryRouter initialEntries={[path]}>
    <NavBar />
    <Routes>
      <Route path="/register" element={<RegisterForm />} />
      <Route path="/login" element={<LoginForm />} />
      <Route path="/" element={<p>Feed page</p>} />
    </Routes>
  </MemoryRouter></AuthProvider>);
}

async function submitAccount(path = "/register") {
  renderAccounts(path);
  const user = userEvent.setup();
  if (path === "/register") await user.type(screen.getByLabelText("Display name"), "Ada");
  await user.type(screen.getByLabelText("Email"), "ada@example.com");
  await user.type(screen.getByLabelText("Password"), "correcthorse");
  await user.click(screen.getByRole("button", { name: path === "/register" ? "Register" : "Log In" }));
  return user;
}

test.each(["/register", "/login"])("%s signs in, updates navigation, and supports logout", async (path) => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({
    accessToken: "new-token", user: { id: "u1", displayName: "Ada", email: "private", passwordHash: "private" },
  }) });
  vi.stubGlobal("fetch", fetchMock);
  const user = await submitAccount(path);
  expect(await screen.findByText("Feed page")).toBeInTheDocument();
  expect(screen.getByText("Signed in as Ada")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Write" })).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem("inkwell_user"))).toEqual({ id: "u1", displayName: "Ada" });
  expect(fetchMock.mock.calls[0][0]).toBe(`/api/auth${path}`);
  await user.click(screen.getByRole("button", { name: "Log out" }));
  expect(screen.getByRole("link", { name: "Log in" })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Write" })).not.toBeInTheDocument();
  expect(localStorage.getItem("inkwell_access_token")).toBeNull();
  expect(localStorage.getItem("inkwell_user")).toBeNull();
});

test("duplicate email displays the server error without signing in", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, json: async () => ({
    error: { message: "This email is already registered." },
  }) }));
  await submitAccount();
  expect(await screen.findByRole("alert")).toHaveTextContent("This email is already registered.");
  expect(localStorage.getItem("inkwell_access_token")).toBeNull();
});

test("registration requires an eight-character password", () => {
  renderAccounts();
  const password = screen.getByLabelText("Password");
  expect(password).toHaveAttribute("minlength", "8");
  expect(password).toBeRequired();
});

test.each(["not-json", "null", '{"id":"u1"}'])("corrupt storage %s safely signs out", (stored) => {
  saveToken("stale-token");
  localStorage.setItem("inkwell_user", stored);
  renderAccounts();
  expect(screen.getByRole("link", { name: "Log in" })).toBeInTheDocument();
  expect(localStorage.getItem("inkwell_access_token")).toBeNull();
  expect(localStorage.getItem("inkwell_user")).toBeNull();
});

test("legacy stored users are reduced to public fields", () => {
  saveToken("token");
  localStorage.setItem("inkwell_user", JSON.stringify({ id: "u1", displayName: "Ada", passwordHash: "private", email: "private" }));
  renderAccounts();
  expect(screen.getByText("Signed in as Ada")).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem("inkwell_user"))).toEqual({ id: "u1", displayName: "Ada" });
});
