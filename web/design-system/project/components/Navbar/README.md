# Navbar

Barra mínima: fondo `bg-primary` y borde inferior `line-subtle`. Mide 64px de alto en mobile y tablet, y 72px en desktop.

## Comportamiento

- **Desktop (≥1025px):** marca, links en fila y botón compacto.
- **Mobile y tablet:** marca, botón compacto y toggle de menú (48×48). El toggle abre un panel bajo la barra; `Escape` lo cierra y devuelve el foco al toggle. Actualiza `aria-expanded`.
- **Links:** 48px de alto (objetivo táctil). Hover: subrayado de 2px. Pressed: color `brand-green-dark`. Página actual: `aria-current="page"`, con subrayado verde y peso 600, visible sin hover.
- Agenda queda fuera de la v1 y se suma cuando haya contenido.
