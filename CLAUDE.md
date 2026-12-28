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
  `assets/css/custom.css`; the `--sc-*` colour variables are not in that file (see Palettes).
- Holiday banner `sc-banner` (first block of `content/_index.md`): `enable: false` removes it, `animation: false`
  stops the snow and hopping gift, `hide_after` hides it in the browser from that date. Visitors get a pause
  button (localStorage `sc-anim-paused`); `prefers-reduced-motion` disables the animation. Its festive red and gold
  are fixed, the same in every palette.
- Data: `data/shop.yaml` (contact, delivery, hours, map) and `data/products.yaml` (categories and items). Read with
  `hugo.Data` (not the deprecated `site.Data`).
- Images go in `assets/media/` and are resized by the blocks; missing images show a drawn placeholder.
- Palettes: each has a theme pack `data/themes/<name>.yaml` (header, footer, Tailwind primary) and an entry in
  `data/palettes.yaml` (the `--sc-*` block colours, light and dark). Default `rojo` (C · Rojo y blanco, the
  Instagram look) via `hugoblox.theme.pack`; seasonal `menta` (D · Menta navideña) via `params.season`
  (24 Nov to 6 Jan). `layouts/_partials/hooks/head-end/sc-palette.html` writes the default variables, the other
  palettes under `[data-theme-pack=<name>]`, and a script that sets that attribute on the season's dates in the
  visitor's browser (so no rebuild is needed each year). Preview with `?paleta=rojo` or `?paleta=menta`.
- Fonts `data/fonts/obrador.yaml` (Fraunces + Nunito Sans). Site icon `assets/media/icon.png`, the logo heart, rendered by `figure_src/icon.html`.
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
