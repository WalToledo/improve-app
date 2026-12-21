import { describe, expect, it } from "vitest";
import { fechaDelDia } from "@/lib/fecha";

describe("fechaDelDia", () => {
  it("02:30 UTC todavía es el día anterior en Argentina", () => {
    expect(fechaDelDia(new Date("2026-03-10T02:30:00Z"))).toBe("2026-03-09");
  });
  it("03:00 UTC ya es medianoche en Argentina", () => {
    expect(fechaDelDia(new Date("2026-03-10T03:00:00Z"))).toBe("2026-03-10");
  });
  it("23:30 hora argentina sigue en el mismo día", () => {
    expect(fechaDelDia(new Date("2026-12-22T02:30:00Z"))).toBe("2026-12-21");
  });
});
