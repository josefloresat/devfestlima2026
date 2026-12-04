# Button

Píldora accionable con contorno negro de 2px y sombra sólida. La sombra significa "se puede presionar".

## Tamaños

| Clase | Alto | Padding lateral | Ícono | Uso |
| --- | --- | --- | --- | --- |
| `df-btn--lg` | `control-lg` 56 | `space-8` | `icon-lg` | CTA del Hero (con `df-snow`) |
| `df-btn` | `control-md` 48 | `space-6` | `icon-md` | CTA en secciones |
| `df-btn--sm` | `control-sm` 40 | `space-4` | `icon-sm` | Solo en el Navbar |

## Estados

- **Reposo:** sombra `shadow-rest` (4px).
- **Hover:** sube 2px y la sombra crece a 6px (`shadow-hover`). El fondo pasa a `brand-green-dark` (outline: `tint-green`).
- **Pressed:** baja 4px y se hunde en su sombra (`shadow-press`). La huella del botón nunca se mueve, porque desplazamiento + sombra siempre suman 4px.
- **Focus-visible:** anillo de 3px en `ink-primary` con 3px de separación (WCAG 2.4.13).
- **Disabled:** `aria-disabled="true"`, con fondo `bg-disabled`, texto y borde `ink-secondary`, sin sombra ni movimiento. Úsalo cuando cierre el Call for Speakers.
- **Movimiento:** 120ms. Con `prefers-reduced-motion` se elimina el desplazamiento, pero se mantienen el color y la sombra.

## Reglas

- El label va en mayúsculas, a 20px en negrita en todos los breakpoints. Es el mínimo para que el blanco sobre `brand-green` cumpla como texto grande.
- Solo hay un botón verde por vista, y siempre lleva al registro (`https://gdg.community.dev/e/m87s7r/`). Las demás acciones usan `df-btn--outline`.
- La nieve (`df-snow`) va solo en el CTA del Hero.
