import { describe, expect, it } from "vitest";
import { registroPermitido } from "@/lib/auth/registro";

describe("registroPermitido", () => {
  it("rechaza si ya hay un usuario, aunque el flag esté encendido", () => {
    expect(registroPermitido(true, true)).toBe(false);
  });
  it("permite si no hay usuarios y el flag está encendido", () => {
    expect(registroPermitido(true, false)).toBe(true);
  });
  it("rechaza con el flag apagado", () => {
    expect(registroPermitido(false, false)).toBe(false);
  });
});
