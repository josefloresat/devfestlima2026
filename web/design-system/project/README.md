# DevFest Open Lima 2026 — design system

Sistema visual de la web oficial del **DevFest Open Lima 2026**, organizado por **GDG Open Lima** y **GDG Cloud Lima**. El evento es el sábado 19 de diciembre de 2026, de 9:00 a. m. a 6:00 p. m. (GMT-5), en la Casa de la Juventud y la Cultura (Av. Argentina 2430, Callao). El registro es gratuito en https://gdg.community.dev/e/m87s7r/.

## Dirección visual

Neo-brutalismo suave con vectores planos, siguiendo los brand guides de Google Developer Groups, con identidad de Lima y Callao y un toque navideño ligero.

- **Regla de oro:** predomina el fondo claro (`bg-primary`) y el verde GDG (`brand-green`) es el ancla. Proporción en pantalla: 60% off-white y blanco, 22% verde, 12% `ink-primary` y 6% acentos.
- **Bordes, no sombras difusas:** contornos de 2px en `ink-primary` y sombras sólidas (`shadow-flat`). Sin blur, sin texturas fotográficas y sin degradados complejos.
- **La píldora es la firma:** botones, badges y el subtítulo del logo usan `radius-pill`. Las cards usan `radius-card`.

## Voz y contenido

- Español cercano y comunitario, en tuteo: "Únete", "Regístrate", "Pasa la voz".
- Lema oficial: *"Crea, protege y escala: desarrolladores y creadores en la era de los agentes."*
- Copy base: *"Las ideas también se programan y cerramos el año construyendo en comunidad."*
- Los tracks se nombran solo así: IA, Web, Cloud, Mobile, Cybersecurity, Tech Skills & No Code.
- Mayúsculas solo en botones, badges y el nombre del lugar.

## Tipografía

Dos familias de Google Fonts:

- **Outfit** (`--font-display`): geométrica y redonda, cercana al logo. Para el Hero, títulos, botones y badges. Pesos 500, 700 y 800.
- **Inter** (`--font-body`): para texto corrido, descripciones y metadatos. Pesos 400, 500 y 600.

Escala por breakpoint (tamaño/interlineado en px). Todo interlineado es múltiplo de 4:

| Rol | Mobile | Tablet | Desktop |
| --- | --- | --- | --- |
| `display` | 48/48 | 60/64 | 72/72 |
| `h2` | 32/40 | 40/48 | 48/56 |
| `h3` | 24/32 | 28/36 | 32/40 |
| `title` | 20/28 | 20/28 | 24/32 |
| `label` | 20/24 | 20/24 | 20/24 |
| `body` | 16/24 | 16/24 | 16/24 |
| `meta` | 14/20 | 14/20 | 14/20 |

En CSS se consumen como `--fs-*` y `--lh-*`, que cambian solos en cada breakpoint. No escribas tamaños sueltos.

## Ritmo y espaciado

Grid de 8pt, con 4pt solo para tipografía y ajustes finos. Los espacios se eligen por **rol**, y cada rol es estrictamente mayor que el anterior (proximidad: lo cercano se lee como relacionado):

| Rol | Mobile | Tablet | Desktop |
| --- | --- | --- | --- |
| `inline` (ícono ↔ texto) | 8 | 8 | 8 |
| `stack-related` (eyebrow → título → texto) | 8 | 8 | 8 |
| `inset` (padding de componente) | 16 | 16 | 24 |
| `stack-group` (texto ↔ acciones) | 16 | 24 | 24 |
| `gutter` (entre cards) | 16 | 24 | 24 |
| `block` (título de sección ↔ contenido) | 32 | 40 | 48 |
| `section-y` (padding de sección) | 64 | 80 | 96 |
| `page-x` (margen lateral) | 16 | 32 | 32 |

Alturas de control: `control-sm` 40, `control-md` 48 y `control-lg` 56. Íconos: 16, 20, 24 y 32.

## Interacción

- **La sombra significa "accionable".** Solo la llevan botones y cards con enlace. Badges, píldora, sticker, banner y cards estáticas van sin sombra.
- **Patrón de presión:** en hover el elemento sube 2px y la sombra crece de 4 a 6px. Al presionar baja 4px y la sombra queda en 0, así la huella no se mueve. Dura 120ms.
- **Foco:** anillo de 3px en `ink-primary` con 3px de separación en todo link y botón.
- **Objetivo táctil:** 48px mínimo, salvo el botón compacto del navbar (40px).
- **`prefers-reduced-motion`:** se elimina el desplazamiento y se mantienen el color y la sombra.

## Color y contraste

- Blanco sobre `brand-green` da 3.05:1, así que solo vale como texto grande: 20px en negrita (estilo `label`). Para texto más pequeño sobre verde usa `brand-green-dark` (4.67:1).
- `accent-yellow`, `accent-pink` y los tints nunca se usan como color de texto.
- Los acentos son decorativos (luces, estrellas, símbolos) y marcan el color de cada track.

## Layout y breakpoints

Mobile-first, con tres layouts:

| Layout | Rango | Margen lateral | Tracks | Navbar |
| --- | --- | --- | --- | --- |
| Mobile | ≤640px | 16 | 1 columna | Menú desplegable |
| Tablet | 641–1024px | 32 | 2 columnas | Menú desplegable |
| Desktop | ≥1025px | 32, máx. `content-max` | 3×2 | Links en fila |

Solo light mode: no hay tema oscuro.

## Iconografía y vectores

Íconos de línea de 2px, puntas redondeadas y `currentColor`. Los vectores decorativos están en el componente **Decor**: símbolos de código y elementos navideños, solo en márgenes. Prohibido `</>`, el mar y los faros.

## Marca y mascota

- **Logo:** componente **Logo** (inline SVG) y arte de corchetes en `assets/Logos/devfest-brackets-festive.svg`. Se usa la versión de corchetes verdes con gorro y lazo, no la de corchetes amarillos.
- **Co-organizadores:** usa los logos oficiales de GDG Open y GDG Cloud Lima tal como vienen, sin recolorearlos.
- **Mascota:** el tricerátops pixel simple estilo dinosaurio de Chrome, con gorro de Santa (`assets/Mascota/dino-pixel.svg`). Una sola pose quieta. Ver el componente **Mascot**.

## Estructura de la landing v1

Navbar → Hero (logo, lema, fecha, lugar, CTA e ilustración de la Catedral con loma verde) → Sticker de registrados → Banner del Call for Speakers (hasta el 06/12) → Tracks → Ubicación → Pasa la voz → Footer.
