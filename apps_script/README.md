# Pedidos por correo (Google Apps Script)

`Code.gs` es un pequeño programa que vive en la cuenta de Google de Sé Café. Cuando alguien toca
**Enviar pedido** en el carrito del sitio, el sitio le manda el pedido y el programa:

1. envía un correo a `leida.marin.urena@gmail.com` con el pedido y el **PDF adjunto**;
2. agrega una fila a la hoja de cálculo **Pedidos Sé Café** (se crea sola en Google Drive con el primer pedido).

No usa servicios externos: todo queda en la cuenta de Google, y el correo de Leida no aparece en el sitio.

## Instalarlo (una sola vez, unos 5 minutos)

Hacerlo con la cuenta de Google de Leida (la que va a enviar y recibir los correos).

1. Abrir <https://script.google.com> y tocar **Nuevo proyecto**.
2. Ponerle de nombre **Pedidos Sé Café** (arriba a la izquierda, donde dice "Proyecto sin título").
3. Borrar lo que hay en el editor (`function myFunction() {...}`), pegar **todo** el contenido de `Code.gs`
   y guardar (ícono del disquete o Ctrl+S).
4. **Dar permisos y probar:** en la barra de arriba elegir la función `probar` y tocar **Ejecutar**.
   - Google pide autorización: **Revisar permisos** › elegir la cuenta.
   - Aparece "Google no verificó esta app" (es normal: la app es de Leida misma). Tocar **Configuración avanzada**
     › **Ir a Pedidos Sé Café (no seguro)** › **Permitir**.
   - Debe llegar un correo "Nuevo pedido SC-000000-0000 · Prueba" y aparecer la hoja **Pedidos Sé Café** en Drive.
5. **Publicarlo:** **Implementar** › **Nueva implementación** › en el engranaje elegir **Aplicación web**.
   - Descripción: `Pedidos del sitio`
   - Ejecutar como: **Yo** (la cuenta de Leida)
   - Quién tiene acceso: **Cualquier usuario**
   - Tocar **Implementar** y copiar la **URL de la aplicación web** (termina en `/exec`).
6. Pegar esa URL en `data/shop.yaml`, en `order_endpoint: "..."`, y subir el cambio. Desde ese momento el sitio
   usa este programa en vez de FormSubmit.

Para comprobar que está activo, abrir la URL `/exec` en el navegador: dice "Sé Café: recepción de pedidos activa."

## Si se cambia `Code.gs`

Pegar la versión nueva, guardar, y en **Implementar** › **Administrar implementaciones** › lápiz ›
**Versión: Nueva versión** › **Implementar**. Así la URL sigue siendo la misma y no hay que tocar el sitio.

## Límites

- Gmail permite unos 100 correos por día en una cuenta personal; el programa se detiene en 60 pedidos por día
  (`MAX_PER_DAY`) por si alguien abusa de la dirección pública.
- La URL `/exec` es pública (cualquiera que la tenga puede mandar un "pedido"), pero solo puede enviar correos a
  Leida, no a otras personas.
