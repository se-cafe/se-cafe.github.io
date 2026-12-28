---
# English home page (Spanish master: _index.md). Same blocks; product names refer to data/products_en.yaml.
title:
type: landing

sections:
  # Holiday banner. To remove it: enable: false. To stop the snow and gift animation: animation: false.
  # Seasonal banners (see content/_index.md). Preview with /en/?banner=<style>.
  - block: sc-banner
    content:
      enable: true
      style: graduacion
      when: { from: "11-01", until: "11-30" }
      eyebrow: "Graduations · elementary, middle and high school"
      title: "Congratulations, graduates!"
      text: "Celebrate your graduate from elementary, middle or high school with coffee-based treats, gift boxes or a dessert table for the party. Order early: November fills up fast."
      items: ["Alfajores", "Filled chocolates", "Coffee meringues"]
      buttons:
        - text: "Order for the graduation"
          url: /en/catalogue/#formulario
        - text: "See events"
          url: /en/catalogue/#for-your-events
    design:
      spacing:
        padding: ["0", "0", "0", "0"]

  - block: sc-banner
    content:
      enable: true
      style: navidad
      when: { from: "11-24", until: "01-06" }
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

  - block: sc-banner
    content:
      enable: true
      style: valentin
      when: { date: "02-14", from: "01-15" }
      eyebrow: "Love and friendship"
      title: "Valentine's specials"
      text: "Filled chocolates, alfajores and coffee-based gift boxes for that special someone. Order early: the 14th fills up!"
      items: ["Filled chocolates", "Alfajores", "Brownies"]
      buttons:
        - text: "Order a special"
          url: /en/catalogue/#formulario
        - text: "See gifts"
          url: /en/catalogue/#gifts
    design:
      spacing:
        padding: ["0", "0", "0", "0"]

  - block: sc-banner
    content:
      enable: true
      style: padre
      when: { date: "third-sunday-06", days_before: 21 }
      eyebrow: "Father's Day"
      title: "For the best dad"
      text: "Brownies, meringues and chocolates made with coffee: the perfect gift for a dad who always has a mug in hand."
      items: ["Brownies", "Coffee meringues", "Filled chocolates"]
      buttons:
        - text: "Order a gift"
          url: /en/catalogue/#formulario
        - text: "See gifts"
          url: /en/catalogue/#gifts
    design:
      spacing:
        padding: ["0", "0", "0", "0"]

  - block: sc-banner
    content:
      enable: true
      style: madre
      when: { date: "08-15", days_before: 21 }
      eyebrow: "Mother's Day · 15 August"
      title: "Thank you, mum"
      note: "a handmade treat"
      text: "Coffee-based gifts, wrapped with care and with a personal card."
      items: ["Vanilla cookies", "Filled chocolates", "Alfajores"]
      buttons:
        - text: "Order a gift"
          url: /en/catalogue/#formulario
        - text: "See gifts"
          url: /en/catalogue/#gifts
    design:
      spacing:
        padding: ["0", "0", "0", "0"]

  - block: sc-banner
    content:
      enable: true
      style: nino
      when: { date: "09-09", days_before: 21 }
      eyebrow: "Children's Day · 9 September"
      title: "Let's celebrate!"
      text: "Treat bags, cookies and dessert tables for school or the party. Tell us how many kids and we will put it together."
      items: ["Alfajores", "Vanilla cookies"]
      buttons:
        - text: "Order treats"
          url: /en/catalogue/#formulario
        - text: "See events"
          url: /en/catalogue/#for-your-events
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
      eyebrow: "November · graduation season"
      title: "You did it!"
      tags: ["Elementary","Middle school","High school"]
      text: "Treats for the party, gift boxes for the graduate and dessert tables to celebrate with the family. Order early: November fills up fast."
      items: ["Alfajores", "Filled chocolates"]
      buttons:
        - text: "Order for the graduation"
          url: /en/catalogue/#formulario
        - text: "See events"
          url: /en/catalogue/#for-your-events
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
      eyebrow: "For a very special day"
      title: "First Communion"
      note: "Handmade treats and keepsakes"
      text: "Dessert tables, keepsake boxes and custom cakes in white and gold for the celebration. Tell us the date and how many guests."
      items: ["Coffee meringues", "Alfajores", "Filled chocolates"]
      buttons:
        - text: "Get a quote"
          url: /en/catalogue/#formulario
        - text: "See events"
          url: /en/catalogue/#for-your-events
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
