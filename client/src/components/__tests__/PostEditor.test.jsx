import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import { PostEditor } from "../PostEditor";
import { AuthProvider } from "../AuthProvider";
import { saveToken, saveUser } from "../../lib/auth";

function renderEditor(signedIn = true) {
  if (signedIn) {
    saveToken("test-token");
    saveUser({ id: "u1", displayName: "Ada" });
  }
  return render(<AuthProvider><MemoryRouter initialEntries={["/write"]}>
    <Routes>
      <Route path="/write" element={<PostEditor />} />
      <Route path="/login" element={<p>Login page</p>} />
    </Routes>
  </MemoryRouter></AuthProvider>);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

test("shows the API error anchored to the form when publishing fails", async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: false,
    json: async () => ({ error: { message: "Title is required." } }),
  });
  vi.stubGlobal("fetch", fetchMock);

  const user = userEvent.setup();
  renderEditor();
  await user.type(screen.getByLabelText(/body/i), "Some content");
  await user.click(screen.getByRole("button", { name: /publish/i }));

  const alert = await screen.findByRole("alert");
  expect(alert).toHaveTextContent("Title is required.");
  expect(screen.getByLabelText(/title/i)).toHaveAttribute(
    "aria-describedby", alert.id,
  );
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock).toHaveBeenCalledWith(
    "/api/posts",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ title: "", body: "Some content" }),
    }),
  );
});

test("redirects signed-out visitors away from /write", async () => {
  renderEditor(false);
  expect(await screen.findByText("Login page")).toBeInTheDocument();
  expect(screen.queryByLabelText("Title")).not.toBeInTheDocument();
});

test("expired publishing token clears the session and redirects", async () => {
  const fetchMock = vi.fn().mockResolvedValue({ status: 401, ok: false });
  vi.stubGlobal("fetch", fetchMock);
  renderEditor();
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Title"), "Hello");
  await user.type(screen.getByLabelText("Body"), "World");
  await user.click(screen.getByRole("button", { name: "Publish" }));
  expect(await screen.findByText("Login page")).toBeInTheDocument();
  expect(localStorage.getItem("inkwell_access_token")).toBeNull();
  expect(localStorage.getItem("inkwell_user")).toBeNull();
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).not.toHaveProperty("authorId");
});
