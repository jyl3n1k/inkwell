import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import { Feed } from "../Feed";
import { PostCard } from "../PostCard";

afterEach(() => vi.unstubAllGlobals());

test("feed failure shows an error instead of loading forever", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500 }));
  render(<MemoryRouter><Feed /></MemoryRouter>);
  expect(await screen.findByRole("alert")).toHaveTextContent("Unable to load posts");
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});

test("post shows its public author and publication date", () => {
  const { container } = render(<ul><PostCard post={{ id: "p1", title: "Hello", body: "World",
    author: { id: "u1", displayName: "Ada" }, publishedAt: "2026-12-02T12:00:00.000Z",
  }} /></ul>);
  expect(screen.getByText(/By Ada/)).toBeInTheDocument();
  expect(container.querySelector("time")).toHaveAttribute("datetime", "2026-12-02T12:00:00.000Z");
  expect(container.querySelector("time")).not.toBeEmptyDOMElement();
});
