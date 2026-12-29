# Pedidos por correo (Google Apps Script)

`Code.gs` es un pequeño programa que vive en la cuenta de Google de Sé Café. Cuando alguien toca
**Enviar pedido** en el carrito del sitio, el sitio le manda el pedido y el programa:

1. envía un correo a `leida.marin.urena@gmail.com` con el pedido y el **PDF adjunto**;
2. agrega una fila a la hoja de cálculo **Pedidos Sé Café** (se crea sola en Google Drive con el primer pedido);
3. si el cliente puso su correo, le envía una copia del pedido con el PDF, el adelanto (y los datos de SINPE Móvil
   de la hoja), la política de cancelación y enlaces para modificarlo o cancelarlo. Responderla le llega a Leida.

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

## Activar el resumen diario, los recordatorios y las reseñas (una vez)

En el editor de Apps Script elegir la función `instalar` y tocar **Ejecutar**. Google pide permiso otra vez
(ahora también para "ejecutar cuando usted no está presente"): aceptar igual que en el paso 4. Desde ese
momento el programa revisa cada hora si toca enviar el resumen, los recordatorios o los pedidos de reseña.
`probarResumen` envía el resumen de mañana en el momento, para ver cómo se ve.

## La hoja de pedidos: todo se maneja desde ahí

Todo lo de abajo se cambia en la hoja **Pedidos Sé Café**, sin tocar el código ni el sitio. Los cambios se ven
en el sitio en menos de un minuto.

### Pestaña "Configuración"

Cada fila es un ajuste: el nombre en la columna A, el valor en la B y una explicación en la C.

| Ajuste | Al empezar | Qué hace |
| --- | --- | --- |
| Máximo de pedidos por fecha | 7 | Cupo de cada día. Un pedido común cuenta 1; un pastel personalizado 2 y una mesa de dulces 3 (más abajo). 0 = no recibir pedidos. |
| Pausar pedidos (Sí/No) | No | **Sí**: el sitio no deja enviar pedidos y muestra el mensaje de la fila siguiente (vacaciones, enfermedad). |
| Mensaje cuando los pedidos están en pausa | Por ahora no estamos… | Lo que ve el cliente en la página en español (la página en inglés tiene su propia frase). |
| Días de anticipación | 2 | Fecha de entrega más cercana que se puede escoger. |
| Días de anticipación para pedidos personalizados | 5 | Para pasteles y regalos personalizados, mesas de dulces y el formulario de pedidos personalizados. |
| Días sin entregas | (vacío) | Por ejemplo `lunes, domingo`: esos días no se pueden escoger. |
| Horarios de entrega | Mañana, Tarde | Opciones de hora que el cliente escoge. Vacío = no se pregunta. |
| Adelanto para confirmar (%) | 50 | 0 = no se pide adelanto. Los clientes de la pestaña **Clientes de confianza** no pagan adelanto. |
| Adelanto solo para pedidos de más de (₡) | 0 | 0 = todos los pedidos. Con un monto, los pedidos de ese monto o menos no piden adelanto. El envío no cuenta. |
| SINPE Móvil: número / a nombre de | (vacío) | Si están llenos, el carrito, la confirmación y el PDF dicen a dónde enviar el adelanto. Si no, que le mandan los datos por WhatsApp. |
| Horas para pagar el adelanto | (vacío) | Si se llena (por ejemplo 48), un pedido con adelanto que sigue en estado **Nuevo** después de esas horas deja libre su campo. Vacío = nunca. |
| Política de cancelación | (vacío) | Texto que se muestra en el carrito, la confirmación y el PDF. Sugerencia: *Si cancelás con menos de 3 días de anticipación, el adelanto no se devuelve.* |
| Resumen diario por correo: hora (0-23) | 18 | A esa hora llega un correo con los pedidos de mañana y los adelantos pendientes de la semana. Vacío = sin resumen. |
| Recordatorio al cliente el día antes (Sí/No) | Sí | Correo al cliente (si dio su correo) el día antes de la entrega, en la mañana. |
| Enlace para reseñas de Google | (vacío) | El enlace "Pedir reseñas" del Perfil de Empresa de Google. Si está, el cliente recibe un correo pidiendo una reseña. |
| Días después de la entrega para pedir la reseña | 2 | Solo pedidos en estado **Entregado** que tienen correo. |

### Otras pestañas

- **Fechas especiales**: una fecha (`2027-02-14`) con otro máximo, o **0** para cerrar ese día.
- **Clientes de confianza**: teléfonos (como sea que estén escritos: `8888 8888`, `+506 8888-8888`) de clientes que
  no pagan adelanto. Cuando el cliente escribe su teléfono en el carrito, el sitio le pregunta al programa solo por
  ese número y recibe sí o no: la lista y los nombres nunca salen de la hoja. El carrito le dice "Como cliente
  frecuente, no necesitás pagar adelanto" y la columna Adelanto queda en "No: cliente de confianza".
- **Zonas de envío**: zona y costo, para "Envío por mensajero". El cliente escoge su zona y el costo se suma al
  total; si su zona no está, escoge "Otra zona" y el costo se confirma por WhatsApp. Vacía = no se pregunta.
- **Próximos**: se llena sola con los pedidos de hoy en adelante, ordenados por fecha y hora: la lista de trabajo.

### Columna "Estado" de cada pedido

Lista desplegable con colores: **Nuevo** › **Adelanto pagado** › **Pagado completo** › **Entregado**, o
**Cancelado**. Cancelado libera el campo de ese día. Entregado hace que, unos días después, se pida la reseña.

Cuentan para el cupo los pedidos que llegan con la columna "Fecha (AAAA-MM-DD)" llena (desde que se instaló el
máximo por fecha). Si dos personas piden el último campo al mismo tiempo, o algo llega contra las reglas, el
pedido igual llega: el asunto del correo dice **REVISAR** con el motivo, también anotado en la columna **Aviso**,
para que Leida decida.

### En el sitio (no en la hoja)

Cuánto cupo ocupa cada producto (`points:`) y cuáles piden la anticipación de personalizados (`custom: true`)
están en `data/products.yaml`. Qué forma de entrega pregunta la zona (`zones: true`) está en `data/shop.yaml`.

## Si se cambia `Code.gs`

Pegar la versión nueva y guardar. Si el cambio usa permisos nuevos, ejecutar `instalar` una vez para
aceptarlos. Después: **Implementar** › **Administrar implementaciones** › lápiz › **Versión: Nueva versión** ›
**Implementar**. Así la URL sigue siendo la misma y no hay que tocar el sitio.

Cuando sube `SETUP_VERSION`, la hoja se vuelve a preparar sola con el próximo pedido o visita al carrito (columnas,
pestañas, colores y formato). Para hacerlo en el momento, ejecutar `instalar`.

## Límites

- Gmail permite unos 100 correos por día en una cuenta personal (pedidos, resumen, recordatorios y reseñas
  juntos); el programa se detiene en 45 pedidos por día (`MAX_PER_DAY`) por si alguien abusa de la dirección pública,
  y envía como máximo 30 copias a clientes por día (`MAX_CUSTOMER_PER_DAY`), una por dirección, y ninguna si
  quedan menos de 10 correos del día, para que siempre lleguen los pedidos a Leida.
- La hoja guarda teléfonos, correos y cédulas de clientes: compartirla solo con quien la necesite.
- La URL `/exec` es pública (cualquiera que la tenga puede mandar un "pedido"). Además de los correos a Leida, puede
  enviar la copia del pedido al correo que se escriba en el carrito: un texto fijo, sin las notas del cliente, con
  los límites de arriba.
