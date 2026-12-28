# CLAUDE.md

Website for Sé Café (a café and bakery), Spanish only, built on Hugo Blox Kit (`blox` module, Tailwind v4)
and published to GitHub Pages at https://se-cafe.github.io by `.github/workflows/hugo.yml` (Hugo 0.169.0
pinned there). Structure and theme fixes follow César's personal site (`profile_documents/website_hugo`).

## Commands

```bash
pnpm install
hugo server --watch=false   # live reload crashes Hugo 0.169 on template edits: restart instead
hugo --gc --minify
```

## Layout

- Pages in `content/` are `type: landing` with `sections:` of custom blocks.
- Custom blocks: `layouts/_partials/hbx/blocks/sc-*/block.html` (`sc-hero`, `sc-text`, `sc-products`,
  `sc-instagram`, `sc-info`, `sc-order`); shared partials in `layouts/_partials/sc/`. The Pedidos order form
  (`sc/order-form.html`, `form: true` in `sc-order`) sends nothing to a server: its script writes the answers into
  a wa.me link to the shop's WhatsApp (`data/shop.yaml`); product options come from `data/products.yaml`. Styles: `.sc-*` in
  `assets/css/custom.css`, with `.dark` overrides of the `--sc-*` variables for dark mode.
- Data: `data/shop.yaml` (contact, hours, map) and `data/products.yaml` (categories and items). Read with
  `hugo.Data` (not the deprecated `site.Data`).
- Images go in `assets/media/` and are resized by the blocks; missing images show a drawn placeholder.
- Theme `data/themes/secafe.yaml` (logo red #a8102a, cream, espresso; light and dark), fonts `data/fonts/obrador.yaml`
  (Fraunces + Nunito Sans). Site icon `assets/media/icon.png`, the logo heart, rendered by `figure_src/icon.html`.
- Theme bug fixes copied from the personal site: `layouts/_partials/functions/build_links.html` (Hugo
  0.161+ nil map), `functions/typography.html` (Google Fonts weights joined with `;`), `site_footer.html`
  (no Hugo Blox credit line). Re-check after `hugo mod get -u`.

## Content source

Content comes from the shop's Instagram (@_se_cafe: bio, Info and delivery highlights, posts) and its seasonal
catalogue at secafe.my.canva.site (products, colón prices, address, WhatsApp). Photos in `assets/media/products/`
(also copied to `assets/media/instagram/`) are from that catalogue; `logo-se-cafe.png` is the shop logo.
Costa Rican Spanish with voseo ("pedilos", "escribinos"), prices in colones (₡).
Pages: Inicio, Catálogo (`/catalogo/`), Pedidos, Nosotros, Contacto. The business works by order, so `hours`
in `data/shop.yaml` is empty and the hours panel is hidden. Products without a photo show a drawn placeholder.
