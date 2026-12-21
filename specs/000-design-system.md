# 000 — Design system

**Estado**: en progreso
**Depende de**: 001

## Objetivo

Una identidad visual propia y un set chico de componentes que todas las pantallas reusan, para que la app se sienta instalada (no una web en el navegador) y los números del día se lean de un vistazo.

## Alcance

**Incluye**
- Tokens de color (claro y oscuro por `prefers-color-scheme`), tipografía, radios y utilidades.
- Ajustes de plataforma móvil: áreas seguras, inputs de 16 px, sin flash al tocar, feedback al presionar, `theme-color` por esquema, movimiento reducido.
- Componentes base en `src/components/ui/`.
- Página de muestra protegida `/design`.
- Login, registro y home con el estilo nuevo.

**No incluye**
- Íconos de la PWA nuevos (siguen los de 001), modo oscuro manual (solo el del sistema), animaciones de pantalla.

## Diseño

**Dirección**: berenjena como color de marca sobre un fondo blanco lavanda frío; los macros toman el color del alimento que los representa (proteína = tomate/carne, carbohidratos = mostaza/trigo, grasas = oliva/palta). Lo memorable es el anillo de kcal con el número grande en tipografía angosta; todo lo demás es tranquilo.

**Color** (`src/app/globals.css`, variables `--c-*`, expuestas a Tailwind como `bg-*`/`text-*`)

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `bg` | `#f6f4f7` | `#17111b` | fondo de la app, `theme-color` |
| `surface` | `#ffffff` | `#221a27` | tarjetas, inputs, nav |
| `surface-2` | `#efeaf1` | `#2d2333` | botón secundario, pistas de barras |
| `line` | `#e2dbe5` | `#3a2f41` | bordes |
| `ink` / `muted` | `#241a2b` / `#6e6475` | `#f1ecf3` / `#a99fae` | texto |
| `brand` = `kcal` | `#5a2a6b` | `#c99bdb` | acción principal, anillo de kcal |
| `proteina` | `#c8432f` | `#f07a66` | macro proteína |
| `carbos` | `#c99206` | `#f2c14e` | macro carbohidratos |
| `grasa` | `#66812a` | `#a9c35a` | macro grasas |
| `ok` / `error` | `#2f7d4f` / `#b3261e` | `#6fcf97` / `#ff8a80` | estados |

Los colores de macros son fijos: el mismo macro tiene el mismo color en toda la app.

**Tipografía**: una sola familia, Bricolage Grotesque (variable, ejes `opsz` y `wdth`) vía `next/font`. Los números grandes usan la utilidad `num` (ancho 75, peso 700, cifras tabulares). Escala: 60 px número · 30 px título de pantalla · 18 px sección · 16 px texto · 14 px secundario.

**Forma**: radios jerárquicos `rounded-card` (20 px) > `rounded-control` (14 px) > `rounded-full` (chips, FAB). Sin sombras salvo el FAB y los avisos.

**Utilidades**: `num`, `pressable` (escala 0,97 al presionar, 120 ms), `pt-safe` / `pb-safe` (`env(safe-area-inset-*)`).

**Componentes** (`src/components/ui/`)

| Componente | Notas |
|---|---|
| `Button` | `primary` / `secondary` / `ghost` / `danger`, `loading`, alto mínimo 48 px |
| `Field` | label + input + ayuda o error asociado (`aria-describedby`, `aria-invalid`) |
| `Card` | superficie con `rounded-card` |
| `Segmented` | control segmentado con radios nativos (teclado y formularios) |
| `KcalRing` | SVG consumidas vs meta; pasado de la meta se pinta de `error` y dice "N de más" |
| `MacroBar` | gramos consumidos vs meta, `role="meter"` |
| `BottomNav` | Hoy · botón central "+" (`/agregar`) · Perfil, fija con área segura |
| `Toast` | `error` (`role="alert"`) u `ok` (`role="status"`), se cierra solo |

## Criterios de aceptación

1. `/design` (con sesión) muestra todos los componentes y estados, en claro y oscuro según el sistema.
2. Ningún input hace zoom en iOS; todos los controles tocables miden al menos 44 px.
3. La barra de estado del celular coincide con el fondo en ambos temas.
4. Login, registro y home usan los componentes; los E2E de 002 siguen pasando.
5. Con "reducir movimiento" activo no hay transiciones.

## Tests

- **Playwright**: los E2E existentes pasan con la UI nueva.
- **Manual en el celular**: tap sin flash gris, feedback al presionar, área segura con la PWA instalada, modo oscuro.

## Tareas

- [x] Tokens y utilidades en `globals.css`; fuente en `layout.tsx`; `theme-color` por esquema; `viewport-fit=cover`.
- [x] Componentes base.
- [x] Página `/design`.
- [x] Login, registro y home con el estilo nuevo.
- [ ] Verificar en el celular (PWA instalada, claro y oscuro).
