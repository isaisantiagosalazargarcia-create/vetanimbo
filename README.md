# VetaNimbo

[**Abrir el taller**](https://vetanimbo.pages.dev/) · [**Probar el avión en 3D**](https://vetanimbo.pages.dev/?modelo=avion) · [Reportar un problema](https://github.com/isaisantiagosalazargarcia-create/vetanimbo/issues)

[![Del chat al 3D. Veta S-9 en el visor de VetaNimbo](./portada.png)](https://vetanimbo.pages.dev/?modelo=avion)

VetaNimbo es un taller creativo en español que funciona en el navegador. La beta pública se puede probar sin crear cuenta.

### Tres pruebas rápidas

- **Estudio 3D**. Abre el avión del catálogo, cambia el color, activa Huesos y descarga el GLB. También puedes pedir en el chat «Genera el modelo 3D de un deportivo verde con alerón». En este caso el motor propone un plano y el navegador construye la geometría.
- **Imágenes**. Prueba «Crea una imagen de un barco de papel azul sobre un lago en acuarela». Descarga el PNG o abre la biblioteca.
- **Código**. Pide una página HTML autocontenida, abre su vista previa y edita el código. El contenido se ejecuta en un iframe aislado. Revisa los archivos antes de usarlos fuera del visor.

También incluye complementos, proyectos, conversaciones simultáneas y un sintetizador de música instrumental.

### Qué procesa cada parte

Los perfiles Flash, Plus y Pro usan Llama 3.1 8B, Gemma 4 26B y Llama 3.3 70B en Workers AI. Las imágenes usan FLUX.2 Klein 4B. El servicio comparte la cuota gratuita de Cloudflare. La disponibilidad y los resultados pueden variar. El catálogo y las herramientas locales funcionan sin inferencia.

El historial se guarda en IndexedDB en el perfil actual del navegador. El motor recibe la solicitud y el contexto necesario para responder. Las búsquedas opcionales utilizan términos breves en Wikipedia, Sketchfab y Openverse. Puedes desactivarlas desde el botón de conexión. Evita subir datos confidenciales.

La base D1 solo registra contadores, identificadores temporales derivados de la red con una sal diaria y solicitudes en curso. Las entradas vencidas se limpian al procesar nuevas peticiones. El proyecto web no da acceso a los dispositivos del autor, al puente de Roblox Studio ni a su instalación privada.

### Compilación

Usa Node.js 22 o posterior. Ejecuta `node build.mjs` para crear `dist/`. No necesitas dependencias para compilar.

Para desplegar tu propia instancia en Cloudflare Pages con Wrangler 4, usa una cuenta propia y un nombre de proyecto disponible. Ajusta el nombre y las URL en el código. Crea una base con `wrangler d1 create vetanimbo-cuota` y guarda su identificador en la variable de entorno `VETA_DB_ID`. Vuelve a ejecutar `node build.mjs` para generar la configuración local. Inicializa las tablas con `wrangler d1 execute vetanimbo-cuota --remote --file=cuota.sql` y despliega con `wrangler pages deploy dist --project-name TU_PROYECTO --branch main`. Comprueba primero el plan y las cuotas de tu cuenta.

La configuración de despliegue se genera por separado. Mantén fuera del repositorio los archivos de configuración local, historiales, credenciales y archivos de trabajo. El código publicado corresponde a la edición web de VetaNimbo.
