// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ViewToggle } from "@/app/(routes)/admin/contracts/_components/view-toggle";

const all = () => screen.getByRole("button", { name: "Todos" });
const needsAction = () => screen.getByRole("button", { name: /^Precisam de ação/ });

describe("ViewToggle", () => {
  afterEach(cleanup);

  it("shows the count and marks the current view", () => {
    render(<ViewToggle needsAction={false} count={5} onChange={vi.fn()} />);
    expect(all().getAttribute("aria-pressed")).toBe("true");
    expect(needsAction().getAttribute("aria-pressed")).toBe("false");
    expect(needsAction().textContent).toBe("Precisam de ação5");
  });

  it("shows no number at zero or without the count", () => {
    const { rerender } = render(<ViewToggle needsAction count={0} onChange={vi.fn()} />);
    expect(needsAction().textContent).toBe("Precisam de ação");
    rerender(<ViewToggle needsAction count={null} onChange={vi.fn()} />);
    expect(needsAction().textContent).toBe("Precisam de ação");
  });

  it("changes only to the other view", () => {
    const onChange = vi.fn();
    render(<ViewToggle needsAction={false} count={5} onChange={onChange} />);
    fireEvent.click(all());
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(needsAction());
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
