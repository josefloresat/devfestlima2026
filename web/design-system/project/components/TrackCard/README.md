# TrackCard

Card compacta de track: marca de color con un símbolo de código y el nombre del track. Su tamaño responde al contenido, que es mínimo.

## Medidas

- Alto mínimo de 64px en mobile y 72px desde tablet.
- Padding `space-3`×`space-4` en mobile y `space-4` desde tablet.
- Gap `space-3` entre la marca y el texto.
- Marca de 40×40 con `radius-sm`. Título en estilo `title`.
- Grilla `df-grid`: 1 columna en mobile, 2 en tablet y 3×2 en desktop. El gutter (`space-4` / `space-6` / `space-6`) siempre es mayor que el padding interno, así se lee qué pertenece a cada card.

## Variantes

- **Estática** (`<article class="df-card">`): sin sombra ni hover, porque no es accionable. Es la que va en la v1.
- **Con enlace** (`<a class="df-card df-card--link">`): `shadow-rest` y el mismo patrón de botón. En hover sube 2px con sombra de 6px y al presionar se hunde. El foco usa el anillo común. Úsala cuando exista la agenda por track.

## Contenido

- Solo el nombre del track: IA, Web, Cloud, Mobile, Cybersecurity, Tech Skills & No Code.
- Acentos: IA `accent-blue`, Web `tint-green`, Cloud `tint-blue`, Mobile `accent-yellow`, Cybersecurity `accent-red`, Tech Skills & No Code `accent-pink`.
- Nunca `</>` ni emoji en la marca.
