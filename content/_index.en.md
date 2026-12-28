---
# English home page (Spanish master: _index.md). Same blocks; product names refer to data/products_en.yaml.
title:
type: landing

sections:
  # Holiday banner. To remove it: enable: false. To stop the snow and gift animation: animation: false.
  - block: sc-banner
    content:
      enable: true
      animation: snow
      hide_after: "2027-01-07"   # hidden automatically from this day
      eyebrow: "Holiday season"
      title: "Holiday specials"
      text: "Handcrafted coffee-based gifts to share this season. Order early: the boxes fly off the shelf!"
      items: ["Santa suit", "Vanilla cookies", "Brownies"]
      buttons:
        - text: "Order a special"
          url: /en/catalogue/#formulario
        - text: "See gifts"
          url: /en/catalogue/#gifts
    design:
      spacing:
        padding: ["0", "0", "0", "0"]

  - block: sc-hero
    content:
      logo: "logo-se-cafe.png"
      tagline: "Handcrafted coffee-based pastry"
      text: "Chocolates, bread, pastries and vegan options, made by hand in Frailes, Desamparados, Costa Rica."
      image: "products/traje-de-santa.jpg"
      image_alt: "Santa suit holiday gift with cookies, an alfajor and an enamel mug"
      buttons:
        - text: "See the catalogue"
          url: /en/catalogue/
        - text: "Place an order"
          url: /en/catalogue/#pedidos-personalizados

  - block: sc-text
    content:
      title: "Treat yourself and others to coffee flavours"
      text: |-
        At Sé Café we make handcrafted treats with delicious coffee-based flavours: alfajores, filled
        chocolates, brownies, meringues and cookies, as well as custom cakes and dessert tables for your
        special occasions.
    design:
      css_class: sc-band

  - block: sc-products
    content:
      title: "Our favourites"
      text: "A taste of what we make. Order on WhatsApp."
      featured: true
      link:
        text: "See the full catalogue"
        url: /en/catalogue/

  - block: sc-instagram
    content:
      title: "Fresh from the oven"
      text: "See more photos and news on our Instagram."
      count: 6
    design:
      css_class: sc-band

  - block: sc-info
    content:
      title: "Contact"
      map: false
---
