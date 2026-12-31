// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

const signOut = vi.hoisted(() => vi.fn(() => new Promise(() => undefined)));

vi.mock("next-auth/react", () => ({
  signIn: vi.fn(),
  signOut,
  useSession: () => ({ data: { user: { name: "Ana" } }, status: "authenticated" }),
}));

import { ProfileButton } from "@/components/profile-button";
import { CLIENT_SEARCH_KEY } from "@/lib/admin/clients/search-text";

afterEach(cleanup);

it("forgets the client search when the person signs out", async () => {
  sessionStorage.setItem(CLIENT_SEARCH_KEY, "52998224725");
  render(<ProfileButton />);

  fireEvent.click(screen.getByRole("button", { name: "Abrir menu da conta" }));
  fireEvent.click(screen.getByRole("button", { name: "Sair" }));

  await waitFor(() => expect(signOut).toHaveBeenCalled());
  expect(sessionStorage.getItem(CLIENT_SEARCH_KEY)).toBeNull();
});
