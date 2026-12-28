---
title: Catálogo
type: landing
# The old Pedidos page now lives at the end of this page (section id pedidos-personalizados).
aliases: [/pedidos/]
sections:
  - block: sc-products
    content:
      title: "Nuestro catálogo"
      # Products and prices are in data/products.yaml.
      text: "Productos artesanales hechos a mano. Precios en colones; pueden variar según la temporada. Agregalos al carrito o pedí algo a tu medida."
      chips_extra:
        - text: "Pedidos personalizados"
          url: "#pedidos-personalizados"

  - block: sc-order
    id: pedidos-personalizados
    content:
      title: "Pedidos personalizados"
      text: "Pasteles personalizados, mesas de dulces y regalos para tus eventos especiales, de acuerdo a tus necesidades y las de tus invitados."
      steps:
        - title: "Completá el formulario"
          text: "Contanos qué querés, para cuándo y para cuántas personas."
        - title: "Envialo por WhatsApp"
          text: "Se abre WhatsApp con tu pedido ya escrito: solo tenés que enviarlo. Ahí mismo podés mandar una foto o diseño de referencia."
        - title: "Coordinamos la entrega"
          text: "Te confirmamos precio y detalles. Entrega personal en Frailes y alrededores, retiro personal o envío por mensajero."
      note: "Los pasteles esculpidos a mano llevan muchas horas de trabajo, así que aceptamos pocos por mes: pedilos con tiempo."
      form: true
      form_title: "Formulario de pedido"
      whatsapp_message: "Hola Sé Café, quisiera hacer un pedido personalizado."
    design:
      css_class: sc-band
---
