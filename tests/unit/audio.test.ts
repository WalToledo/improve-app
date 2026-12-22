import { describe, expect, it } from "vitest";
import { tipoBase, validarAudio } from "@/lib/audio";

const audio = (bytes: number, type: string) => new File([new Uint8Array(bytes)], "voz", { type });

describe("validarAudio", () => {
  it("acepta los formatos de iPhone y Chrome, con codecs", () => {
    expect(validarAudio(audio(1000, "audio/mp4"))).toBeNull();
    expect(validarAudio(audio(1000, "audio/webm;codecs=opus"))).toBeNull();
    expect(tipoBase("audio/webm;codecs=opus")).toBe("audio/webm");
  });
  it("rechaza vacío, otro tipo o muy pesado", () => {
    expect(validarAudio(audio(0, "audio/mp4"))).toBe("Falta el audio");
    expect(validarAudio(null)).toBe("Falta el audio");
    expect(validarAudio(audio(1000, "video/mp4"))).toMatch(/no soportado/);
    expect(validarAudio(audio(3 * 1024 * 1024 + 1, "audio/mp4"))).toMatch(/largo/);
  });
});
