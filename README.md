# Sé Café — sitio web

Sitio de Sé Café hecho con [Hugo](https://gohugo.io/) y [Hugo Blox](https://hugoblox.com/). Se publica en
https://se-cafe.github.io cada vez que se sube un cambio a la rama `main`.

## Cambiar el contenido

- **Dirección, WhatsApp, Instagram, métodos de entrega (y horario, si lo hay):** `data/shop.yaml`
- **Productos y precios:** `data/products.yaml` (`featured: true` lo muestra en la portada)
- **Fotos de productos:** `assets/media/products/` (y el nombre del archivo en `image:` del producto)
- **Logo:** `assets/media/logo-se-cafe.png` · **foto de portada y de Nosotros:** se eligen en `content/_index.md` y `content/nosotros/index.md`
- **Fotos de Instagram en la portada:** cualquier imagen dentro de `assets/media/instagram/`
- **Textos de cada página:** `content/` (`_index.md` es la portada)

Los productos y precios salen del catálogo de temporada (secafe.my.canva.site) y de Instagram.

## Ver el sitio en local

Necesita Hugo Extended 0.169+, Go y Node 22+ con pnpm.

```bash
pnpm install
hugo server --watch=false     # http://localhost:1313
hugo --gc --minify            # build de producción en public/
```

## Publicar

`.github/workflows/hugo.yml` construye y publica en GitHub Pages. En el repositorio, en
Settings › Pages, la fuente debe ser "GitHub Actions".
