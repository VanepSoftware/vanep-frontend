// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SearchBox } from "@/components/admin/search-box";

describe("SearchBox", () => {
  afterEach(cleanup);

  it("limita o texto quando recebe maxLength", () => {
    render(<SearchBox initial="" onSearch={vi.fn()} label="Buscar" placeholder="Buscar" maxLength={100} />);

    expect(screen.getByRole("searchbox")).toHaveProperty("maxLength", 100);
  });

  it("sem maxLength, não limita", () => {
    render(<SearchBox initial="" onSearch={vi.fn()} label="Buscar" placeholder="Buscar" />);

    expect(screen.getByRole("searchbox").hasAttribute("maxlength")).toBe(false);
  });
});
