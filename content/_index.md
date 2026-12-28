---
# Home page. Blocks are in layouts/_partials/hbx/blocks/sc-*; data in data/shop.yaml and data/products.yaml.
title:
type: landing

sections:
  # Holiday banner. To remove it: enable: false. To stop the snow and gift animation: animation: false.
  # Seasonal banners: each one shows itself only in its own window every year (worked out in the visitor's browser).
  # Order here is the order on the page when two overlap (graduaciones and Navidad, 24-30 Nov).
  # Preview any of them on any day with ?banner=<style>, for example /?banner=madre. Options: layouts/_partials/hbx/blocks/sc-banner/block.html
  - block: sc-banner
    content:
      enable: true
      style: graduacion
      when: { from: "11-01", until: "11-30" }
      eyebrow: "Graduaciones · escuela, noveno y colegio"
      title: "¡Felicidades, graduados!"
      text: "Celebrá a tu graduado de la escuela, de noveno o del colegio con dulces a base de café, cajas de regalo o una mesa de dulces para la fiesta. Pedilos con tiempo: noviembre se llena."
      items: ["Alfajores", "Chocolates rellenos", "Suspiros de café"]
      buttons:
        - text: "Pedir para la graduación"
          url: /catalogo/#formulario
        - text: "Ver para eventos"
          url: /catalogo/#para-tus-eventos
    design:
      spacing:
        padding: ["0", "0", "0", "0"]

  - block: sc-banner
    content:
      enable: true
      style: navidad
      when: { from: "11-24", until: "01-06" }
      eyebrow: "Temporada navideña"
      title: "Especiales navideños"
      text: "Regalos artesanales a base de café para compartir estas fiestas. Pedilos con tiempo: ¡las cajas vuelan!"
      items: ["Traje de Santa", "Galletas de vainilla", "Brownies"]
      buttons:
        - text: "Pedir un especial"
          url: /catalogo/#formulario
        - text: "Ver regalos"
          url: /catalogo/#regalos
    design:
      spacing:
        padding: ["0", "0", "0", "0"]

  - block: sc-banner
    content:
      enable: true
      style: valentin
      when: { date: "02-14", from: "01-15" }
      eyebrow: "Amor y amistad"
      title: "Especiales de San Valentín"
      text: "Chocolates rellenos, alfajores y cajas de regalo a base de café para esa persona especial. Pedilos con tiempo: ¡el 14 se llena!"
      items: ["Chocolates rellenos", "Alfajores", "Brownies"]
      buttons:
        - text: "Pedir un especial"
          url: /catalogo/#formulario
        - text: "Ver regalos"
          url: /catalogo/#regalos
    design:
      spacing:
        padding: ["0", "0", "0", "0"]

  - block: sc-banner
    content:
      enable: true
      style: padre
      when: { date: "third-sunday-06", days_before: 21 }
      eyebrow: "Día del Padre"
      title: "Para el mejor papá"
      text: "Brownies, suspiros y chocolates a base de café: el regalo perfecto para papá, que siempre anda con su taza en la mano."
      items: ["Brownies", "Suspiros de café", "Chocolates rellenos"]
      buttons:
        - text: "Pedir un regalo"
          url: /catalogo/#formulario
        - text: "Ver regalos"
          url: /catalogo/#regalos
    design:
      spacing:
        padding: ["0", "0", "0", "0"]

  - block: sc-banner
    content:
      enable: true
      style: madre
      when: { date: "08-15", days_before: 21 }
      eyebrow: "Día de la Madre · 15 de agosto"
      title: "Gracias, mamá"
      note: "un detalle hecho a mano"
      text: "Regalos a base de café, empacados con cariño y con tarjeta personalizada."
      items: ["Galletas de vainilla", "Chocolates rellenos", "Alfajores"]
      buttons:
        - text: "Pedir un regalo"
          url: /catalogo/#formulario
        - text: "Ver regalos"
          url: /catalogo/#regalos
    design:
      spacing:
        padding: ["0", "0", "0", "0"]

  - block: sc-banner
    content:
      enable: true
      style: nino
      when: { date: "09-09", days_before: 21 }
      eyebrow: "Día del Niño · 9 de setiembre"
      title: "¡A celebrar!"
      text: "Bolsitas de dulces, galletas y mesas de dulces para la escuela o la fiesta. Contanos cuántos son y lo armamos."
      items: ["Alfajores", "Galletas de vainilla"]
      buttons:
        - text: "Pedir dulces"
          url: /catalogo/#formulario
        - text: "Ver para eventos"
          url: /catalogo/#para-tus-eventos
    design:
      spacing:
        padding: ["0", "0", "0", "0"]

  # Alternative graduation look, kept for later: off the page (preview with ?banner=graduacion-pizarra).
  # To use it instead, set preview_only: false here and enable: false on the graduacion block above.
  - block: sc-banner
    content:
      enable: true
      preview_only: true
      style: graduacion-pizarra
      when: { from: "11-01", until: "11-30" }
      eyebrow: "Noviembre · temporada de graduaciones"
      title: "¡Lo lograste!"
      tags: ["Escuela","Noveno","Colegio"]
      text: "Dulces para la fiesta, cajitas de regalo para el graduado y mesas de dulces para celebrar en familia. Pedilos con tiempo: noviembre se llena."
      items: ["Alfajores", "Chocolates rellenos"]
      buttons:
        - text: "Pedir para la graduación"
          url: /catalogo/#formulario
        - text: "Ver para eventos"
          url: /catalogo/#para-tus-eventos
    design:
      spacing:
        padding: ["0", "0", "0", "0"]

  # Primera Comunión: no fixed date, so it stays off the page (preview with ?banner=comunion).
  # To show it, set preview_only: false; add a when: { from: "MM-DD", until: "MM-DD" } to limit it to some weeks.
  - block: sc-banner
    content:
      enable: true
      preview_only: true
      style: comunion
      eyebrow: "Para un día muy especial"
      title: "Primera Comunión"
      note: "Dulces y recuerdos hechos a mano"
      text: "Mesas de dulces, cajitas de recuerdo y pasteles personalizados en blanco y dorado para la celebración. Contanos la fecha y cuántos invitados son."
      items: ["Suspiros de café", "Alfajores", "Chocolates rellenos"]
      buttons:
        - text: "Cotizar mi pedido"
          url: /catalogo/#formulario
        - text: "Ver para eventos"
          url: /catalogo/#para-tus-eventos
    design:
      spacing:
        padding: ["0", "0", "0", "0"]

  - block: sc-hero
    content:
      logo: "logo-se-cafe.png"
      tagline: "Repostería artesanal a base de café"
      text: "Chocolatería, panadería, repostería y opciones veganas, hechas a mano en Frailes, Desamparados."
      image: "products/traje-de-santa.jpg"
      image_alt: "Regalo navideño Traje de Santa con galletas, alfajor y jarra de losa"
      buttons:
        - text: "Ver el catálogo"
          url: /catalogo/
        - text: "Hacer un pedido"
          url: /catalogo/#pedidos-personalizados

  - block: sc-text
    content:
      title: "Regalate y regalá sabores a base de café"
      text: |-
        En Sé Café preparamos productos artesanales con sabores deliciosos a base de café: alfajores,
        chocolates rellenos, brownies, suspiros y galletas, además de pasteles personalizados y mesas
        de dulces para tus eventos especiales.
    design:
      css_class: sc-band

  - block: sc-products
    content:
      title: "Nuestros favoritos"
      text: "Una muestra de lo que preparamos. Pedilos por WhatsApp."
      featured: true
      link:
        text: "Ver todo el catálogo"
        url: /catalogo/

  - block: sc-instagram
    content:
      title: "Recién salido del horno"
      text: "Mirá más fotos y novedades en nuestro Instagram."
      count: 6
    design:
      css_class: sc-band

  - block: sc-info
    content:
      title: "Contacto"
      map: false
---
