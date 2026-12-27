import { describe, expect, it } from "vitest";

import {
  buildClientPatch,
  isEmptyPatch,
  toEditForm,
  type EditableClient,
} from "@/lib/admin/client-patch";

const original: EditableClient = {
  name: "Ana Souza",
  email: "ana@vanep.com.br",
  active: true,
};

describe("buildClientPatch", () => {
  it("sends nothing when the form was not touched", () => {
    const patch = buildClientPatch(original, toEditForm(original));

    expect(patch).toEqual({});
    expect(isEmptyPatch(patch)).toBe(true);
  });

  it("sends only the field that changed", () => {
    const form = { ...toEditForm(original), name: "Ana Souza Lima" };

    expect(buildClientPatch(original, form)).toEqual({ name: "Ana Souza Lima" });
  });

  it("leaves every other field untouched when several are edited", () => {
    const form = { ...toEditForm(original), email: "nova@vanep.com.br", active: false };

    const patch = buildClientPatch(original, form);

    expect(patch).toEqual({ email: "nova@vanep.com.br", active: false });
    expect(patch).not.toHaveProperty("name");
  });

  it("clears a field with an explicit null when it is emptied", () => {
    const form = { ...toEditForm(original), email: "   " };

    expect(buildClientPatch(original, form)).toEqual({ email: null });
  });

  it("does not resend a field that only gained surrounding spaces", () => {
    const form = { ...toEditForm(original), name: "  Ana Souza  " };

    expect(buildClientPatch(original, form)).toEqual({});
  });

  it("fills a field that was null before", () => {
    const empty: EditableClient = {
      name: null,
      email: null,
      active: false,
    };
    const form = { ...toEditForm(empty), name: "Bruno Lima" };

    expect(buildClientPatch(empty, form)).toEqual({ name: "Bruno Lima" });
  });
});
