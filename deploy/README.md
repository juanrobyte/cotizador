# HTTPS del cotizador

Apache termina TLS usando el certificado de IP existente de Let's Encrypt.

| Servicio | URL pública | Puerto interno (loopback) |
| --- | --- | --- |
| Web | https://93.127.197.94:50575 | 51575 |
| Backoffice | https://93.127.197.94:50576 | 51576 |
| API | https://93.127.197.94:9345/api | 19345 |

`cotizador-https.conf` se instala en `/etc/apache2/sites-available/`.
`ecosystem.config.cjs` describe únicamente los tres procesos del cotizador.
Los servidores Vite mantienen su modo de desarrollo existente, detrás de Apache.
El proxy `/api` de la web usa `API_PROXY_TARGET=http://127.0.0.1:19345`.

Variables locales necesarias (archivos `.env` excluidos de Git):

- FRONTEND: `VITE_API_URL=https://93.127.197.94:9345`.
- BACKOFFICE: `VITE_API_URL=https://93.127.197.94:9345/api`.
- BACKEND: `FRONTEND_URL=https://93.127.197.94:50575`.
- PM2 configura `HOST=127.0.0.1` y `PORT=19345` para la API.

La API confía en las cabeceras de proxy únicamente desde loopback para generar
enlaces HTTPS. Los puertos internos no requieren apertura del firewall.
Las entradas HTTP antiguas redirigen a la raíz HTTPS del puerto correspondiente.

El certificado compartido se renueva con `aula-certificate.timer` cada seis horas;
su hook valida y recarga Apache. No cambiar ni eliminar ese certificado al
mantener el cotizador: también lo usan otros sitios.

Verificar `apache2ctl configtest`, certificados sin ignorar errores TLS, carga
en navegador y respuesta 401 de `/api/auth/me` sin token tras cambios operativos.
No ejecutar `pm2 save` sin revisar el estado global: guarda todos los proyectos.

Activación del 27/11/2026: HTTPS activo y configuración Apache habilitada. El
guardado global de PM2 fue autorizado y ejecutado; se verificó que conserva los
tres procesos del cotizador activos y los dos procesos de nómina detenidos.
Respaldo previo privado en
`/tmp/cotizador-https-backup/` (ubicación temporal, no respaldo permanente).
