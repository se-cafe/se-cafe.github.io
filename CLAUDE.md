# CLAUDE.md

Website for Sé Café (a café and bakery), in Spanish (default, at the root) and English (under `/en/`), built on Hugo Blox Kit (`blox` module, Tailwind v4)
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
  `sc-instagram`, `sc-info`, `sc-order`); shared partials in `layouts/_partials/sc/`. The custom-order form
  (`sc/order-form.html`, `form: true` in `sc-order`) sends nothing to a server: its script writes the answers into
  a wa.me link to the shop's WhatsApp (`data/shop.yaml`); product options come from `data/products.yaml`. Styles: `.sc-*` in
  `assets/css/custom.css`; the `--sc-*` colour variables are not in that file (see Palettes).
- Seasonal banners: one `sc-banner` block per occasion at the top of `content/_index.md` (and `_index.en.md`),
  each with `style` (graduacion, navidad, valentin, padre, madre, nino: colours, layout, decoration) and a yearly
  `when` window worked out in the visitor's browser (`date` MM-DD or e.g. `third-sunday-06`, `days_before`
  default 21 or `from`, `days_after` default 1 or `until`; from/until alone may cross New Year). Windows:
  graduaciones 1-30 Nov, Navidad 24 Nov-6 Jan, San Valentín 15 Jan-15 Feb, Padre 21 days before the third Sunday of
  June to the Monday after, Madre 25 Jul-16 Aug, Niño 19 Aug-10 Sep; graduaciones and Navidad overlap 24-30 Nov and
  both show (page order). `preview_only: true` keeps a block off the page except with `?banner=<style>`: used for
  `graduacion-pizarra` (alternative graduation look, kept for later) and `comunion` (Primera Comunión, no fixed date;
  Leida turns it on). `?banner=<style>` previews one on any day. Animations (snow, hearts, steam, play,
  confetti, light for comunion; madre and graduacion-pizarra none) have a pause button (localStorage `sc-anim-paused`) and stop under
  `prefers-reduced-motion`. Banner colours are fixed, the same in every palette. `enable: false` removes one.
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
- English: each page has an `index.en.md` twin with an English `slug:` (catalogue, orders, about, contact);
  menus in `config/_default/menus.es.yaml` and `menus.en.yaml`; English identity and header CTA in
  `languages.yaml`; template strings in `i18n/es.yaml` and `i18n/en.yaml` (`sc_*` keys). Data is read with
  `partial "sc/data.html" "shop"` (or `"products"`), which merges `data/shop_en.yaml` / `products_en.yaml`
  over the Spanish file on English pages: keep their lists in the same order as the Spanish ones. The order
  form always sends its WhatsApp message in Spanish (option values are the Spanish names).
- Decoration: `sc/deco-hero.html` (blob, dashed ring, dot grid, beans and a turning "hecho a mano" badge
  around the hero photo), an ornament under `.sc-h2` titles, wavy edges and a sparse bean pattern on
  `band` sections, and a bean watermark on product cards. All are CSS masks coloured with `--sc-*`, so they
  follow the palette and dark mode.
- Cart: `sc-add` buttons on the product cards (`sc/product-card.html`) open a dialog (option, quantity, notes)
  from `hooks/body-end/sc-cart.html`, which also draws the floating cart button and keeps the cart in
  localStorage `sc-cart` as `{id, opt, qty, notes}` (id = anchorized Spanish name, opt = option index). Prices
  are the `options:` of `data/products.yaml` (numbers; items without options are "precio a confirmar",
  `cart: false` hides the button); `products_en.yaml` holds only the option labels, same order. The cart page
  (`content/carrito/`, block `sc-cart`) recomputes totals from `sc/cart-catalog.html`; its form asks name, phone (required, 8+ digits), email
  (optional), date, delivery, and factura electrónica (if "Sí": cédula of 9-12 digits and invoice email); it sends a Spanish wa.me
  message, and builds the order PDF in the browser: drawn on A4 canvases and wrapped as JPEG pages by a small
  PDF writer in the block (no library), so all text is an image; its "Modificar pedido" / "Cancelar pedido" buttons
  are PDF link annotations. "Enviar pedido" emails the order with the PDF to the shop, opens wa.me with the text
  (a wa.me link cannot carry a file) after a 10-second countdown on the confirmation, which also has "Abrir WhatsApp ahora" and "No abrirlo todavía" (on a computer in a new tab, or by the button if the browser blocks the pop-up; on a phone in the same tab, which hands over to the app), and swaps
  the cart for a confirmation (#sc-cart-done) with the order summary and a "Descargar el pedido (PDF)" button; the
  cart is then emptied. Order rules live in the orders Google Sheet, not in the site (tabs Configuración, read by
  label; Fechas especiales; Zonas de envío; see `apps_script/README.md`): `sc/date-limit.html` (`window.SCDates`,
  used by the cart and the custom-order form) reads them from the Apps Script `?accion=fechas` and enforces days of
  notice (longer when an item has `custom: true` in products.yaml, and always in the custom-order form), weekdays
  without deliveries, places left per date (in points: `points:` per product, order = sum × qty, at least 1;
  default maximum 7), and a pause switch; it draws a "Ver fechas disponibles" calendar. The cart also asks the
  delivery time (sheet list) and, for a delivery option with `zones: true` in shop.yaml, the zone, whose fee is
  added to the total; it shows the deposit (default 50% of the products, optional minimum total; none for phones in the sheet's
  "Clientes de confianza" tab, checked one number at a time with `?accion=cliente&tel=` so the list is never
  public; SINPE Móvil details) and the
  cancellation policy in the cart, the confirmation and the PDF. The script logs Estado (dropdown: Nuevo,
  Adelanto pagado, Pagado completo, Entregado, Cancelado; Cancelado frees the place), Puntos, Aviso (orders that
  broke a rule still arrive, flagged REVISAR), Hora, Zona and Adelanto; `cadaHora` (trigger made by running
  `instalar` once in the editor) sends the daily summary, customer reminders the day before and review requests. Changes and cancellations: `content/modificar-pedido/` (block `sc-change`, not in the menu)
  takes `?pedido=&nombre=&accion=modificar|cancelar` and writes a WhatsApp message; the PDF and the confirmation
  link to it. The email goes
  through `apps_script/Code.gs`, a Google Apps Script web app in the shop's Google account (setup in
  `apps_script/README.md`; its `/exec` address goes in `order_endpoint` in `data/shop.yaml`), which also logs
  each order in a Google Sheet. The site posts JSON as text/plain with `mode: no-cors`, so it cannot read the
  reply; on phones it waits for the request before opening WhatsApp. While `order_endpoint` is empty, the
  fallback is FormSubmit to `order_email` (hidden multipart form into a hidden iframe).
- Galleries: `data/galleries.yaml` (keyed by product id) lists motifs (`name`, `name_en`) with Instagram posts
  (`post` code, `alt`, `alt_en`) for Pasteles personalizados, Regalos personalizados and Mesas de dulces. The card's
  photo and a "Ver diseños" button open `sc/gallery.html` (a dialog rendered after the card; script in
  `hooks/body-end/sc-gallery.html`): motif chips, a grid, a large view (arrows, keys, swipe). "Quiero uno así" opens
  the cart dialog with the motif and the photo's post link as notes; "Quiero algo diferente" opens the custom-order
  form with the product chosen (on another page via `?producto=`). Photo files go in `assets/media/galeria/<product id>/<post>.jpg`; while one is missing its tile
  is a placeholder linking to the post. Tiles are 4:5, cropped at the photo's `focus` (default Center); the card's
  photo is the one marked `cover: true`. Download the full-size original (`instagram.com/p/<post>/media/?size=l`),
  not the post page's og:image, which is a small square crop.
- Header: frosted translucent bar, pill-shaped menu links, and on phones a floating rounded menu card
  (style taken from leeannvidal/personal_website `navbar_debug.css`). Phone rules are in the "Phone layout"
  part of `custom.css` (header CTA hidden below 1024px, as the menu card has it; the menu button shows the word
  "Menú"/"Menu" instead of the three lines, drawn in CSS by language, so the theme's navbar template is not overridden).
- Theme bug fixes copied from the personal site: `layouts/_partials/functions/build_links.html` (Hugo
  0.161+ nil map), `functions/typography.html` (Google Fonts weights joined with `;`), `site_footer.html`
  (no Hugo Blox credit line). Re-check after `hugo mod get -u`.

## Content source

Content comes from the shop's Instagram (@_se_cafe: bio, Info and delivery highlights, posts) and its seasonal
catalogue at secafe.my.canva.site (products, colón prices, address, WhatsApp). Photos in `assets/media/products/`
(also copied to `assets/media/instagram/`) are from that catalogue; `logo-se-cafe.png` is the shop logo.
Costa Rican Spanish with voseo ("pedilos", "escribinos"), prices in colones (₡).
Pages: Inicio, Catálogo (`/catalogo/`, which ends with the "Pedidos personalizados" section `#pedidos-personalizados` holding the custom-order form `#formulario`; the old `/pedidos/` and `/en/orders/` redirect there through `aliases`, so `disableAliases` is false), Nosotros, Contacto, Carrito (`/carrito/`), Modificar pedido (`/modificar-pedido/`, not in the menu). The business works by order, so `hours`
in `data/shop.yaml` is empty and the hours panel is hidden. Products without a photo show a drawn placeholder.
