---
# Home page. Blocks are in layouts/_partials/hbx/blocks/sc-*; data in data/shop.yaml and data/products.yaml.
title:
type: landing

sections:
  # Holiday banner. To remove it: enable: false. To stop the snow and gift animation: animation: false.
  - block: sc-banner
    content:
      enable: true
      animation: snow
      hide_after: "2027-01-07"   # hidden automatically from this day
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
