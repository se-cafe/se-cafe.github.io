---
title: Catalogue
slug: catalogue
type: landing
aliases: [/orders/]   # becomes /en/orders/
sections:
  - block: sc-products
    content:
      title: "Our catalogue"
      # Products and prices are in data/products_en.yaml (English) and data/products.yaml (Spanish).
      text: "Handcrafted treats made by hand. Prices in Costa Rican colones; they may change with the season. Add them to your cart or ask for something made just for you."
      chips_extra:
        - text: "Custom orders"
          url: "#pedidos-personalizados"

  - block: sc-order
    id: pedidos-personalizados
    content:
      title: "Custom orders"
      text: "Custom cakes, dessert tables and gifts for your special occasions, tailored to your needs and your guests'."
      steps:
        - title: "Fill in the form"
          text: "Tell us what you'd like, when, and for how many people."
        - title: "Send it on WhatsApp"
          text: "WhatsApp opens with your order already written: just press send. You can share a reference photo or design in the same chat."
        - title: "We arrange delivery"
          text: "We confirm the price and details. Personal delivery in Frailes and nearby, pick-up, or courier."
      note: "Hand-sculpted cakes take many hours of work, so we only take a few each month: order early."
      form: true
      form_title: "Order form"
      whatsapp_message: "Hola Sé Café, quisiera hacer un pedido personalizado. (Escribo desde la versión en inglés de la página.)"
    design:
      css_class: sc-band
---
