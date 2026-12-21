import { describe, expect, it } from "vitest";
import { dimensionesReducidas, validarImagen } from "@/lib/imagen";

describe("dimensionesReducidas", () => {
  it("horizontal: el ancho queda en 1024", () => {
    expect(dimensionesReducidas(4032, 3024)).toEqual({ ancho: 1024, alto: 768 });
  });
  it("vertical: el alto queda en 1024", () => {
    expect(dimensionesReducidas(3024, 4032)).toEqual({ ancho: 768, alto: 1024 });
  });
  it("una imagen chica no se agranda", () => {
    expect(dimensionesReducidas(800, 600)).toEqual({ ancho: 800, alto: 600 });
  });
});

describe("validarImagen", () => {
  const archivo = (bytes: number, type: string) => new File([new Uint8Array(bytes)], "x", { type });
  it("acepta JPEG, PNG y WebP de hasta 2 MB", () => {
    for (const t of ["image/jpeg", "image/png", "image/webp"]) expect(validarImagen(archivo(1000, t))).toBeNull();
    expect(validarImagen(archivo(2 * 1024 * 1024, "image/jpeg"))).toBeNull();
  });
  it("rechaza lo que no es imagen, lo que pesa más de 2 MB y la falta de archivo", () => {
    expect(validarImagen(archivo(1000, "application/pdf"))).toMatch(/JPEG, PNG o WebP/);
    expect(validarImagen(archivo(2 * 1024 * 1024 + 1, "image/jpeg"))).toMatch(/2 MB/);
    expect(validarImagen(null)).toBe("Falta la imagen");
    expect(validarImagen("texto")).toBe("Falta la imagen");
    expect(validarImagen(archivo(0, "image/jpeg"))).toBe("Falta la imagen");
  });
});
