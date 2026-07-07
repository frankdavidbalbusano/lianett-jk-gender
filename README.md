# Gender Reveal — Lianett & Juan Carlos 🤍

Invitación digital con RSVP (**toda la página en inglés**). Los invitados abren el link, eligen **Team Boy 🩵 o Team Girl 🩷**, confirman con nombre y apellido, pueden agregar **1 acompañante máximo**, y todo cae en un Google Sheet en tiempo real. Costo: $0.

**Evento:** Domingo 26 de julio de 2026 · 5:00 PM · La Esttancia Farms, 21111 SW 216th Street, Miami, FL 33170 · Dress code: White Casual

## Archivos

- `index.html` — la invitación completa
- `ciguena.png` — la ilustración de la cigüeña (¡debe subirse a Vercel junto al index!)
- `admin.html` — panel privado para ver confirmaciones
- `apps-script.gs` — backend para Google Apps Script (NO subir a Vercel; `.vercelignore` ya lo excluye)
- `.vercelignore` — excluye del deploy los archivos internos (apps-script.gs, README, ci.jpg)

---

## Paso 1 — Crear el Sheet y el backend (5 min)

1. Ve a [sheets.new](https://sheets.new) y crea un Sheet llamado **"Gender Reveal RSVPs"**.
2. Menú **Extensiones → Apps Script**. Borra el código de ejemplo y pega TODO el contenido de `apps-script.gs`. Guarda (💾).
3. En el editor, selecciona la función **`testPost`** en el menú de arriba y presiona **▶ Ejecutar**:
   - Te pedirá permisos → **Revisar permisos → tu cuenta → Avanzado → Ir a... (no seguro) → Permitir**. Es tu propio script, es seguro.
   - Al terminar, revisa el Sheet: debe aparecer la hoja **RSVPs** con una fila "Prueba Test" y la hoja **Resumen** con los totales. ✅ Eso confirma que guarda bien. (Borra la fila de prueba cuando quieras.)
4. **Implementar → Nueva implementación → ⚙️ tipo: Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario** ← importante, si no, los invitados no podrán confirmar
5. **Implementar** y copia la URL que termina en `/exec`.
6. Prueba: pega esa URL en el navegador → debes ver *"OK ✔ El endpoint del Gender Reveal está funcionando"*.

## Paso 2 — Conectar la invitación

En `index.html`, busca al inicio del `<script>`:

```js
const SCRIPT_URL = "PEGAR_AQUI_URL_DEL_APPS_SCRIPT";
```

y reemplázala por tu URL `/exec`. Guarda.

## Paso 3 — Subir a Vercel

1. Entra a [vercel.com](https://vercel.com) (crea cuenta gratis con Google/GitHub si no tienes).
2. **Add New → Project** o simplemente arrastra la carpeta en el dashboard (Vercel también acepta drag & drop en vercel.com/new).
3. Sin configuración extra — es un archivo estático. Deploy y listo.
4. Te dará un link tipo `https://tu-proyecto.vercel.app`. Puedes renombrarlo en Settings → Domains (ej. `genderreveal-lianett.vercel.app`).

> ⚠️ Sube la versión de `index.html` que YA tiene la URL del Apps Script pegada. Si la cambias después, haz redeploy.

## Paso 4 — Probar de punta a punta (antes de compartir)

1. Abre tu link de Vercel en el teléfono.
2. Elige un team, confirma con un nombre de prueba y un acompañante.
3. Abre el Google Sheet → hoja **RSVPs**: debe aparecer la fila con fecha, nombre, apellido, team, acompañantes y total. La hoja **Resumen** se actualiza sola.
4. Borra las filas de prueba y comparte el link por WhatsApp. 🎉

## ¿Cómo veo a los invitados?

**Opción A — Panel web con contraseña (`admin.html`):**

El panel queda en `https://tu-proyecto.vercel.app/admin.html`. Las credenciales ya están configuradas en el Apps Script como **hash SHA-256** (la contraseña nunca aparece en texto plano en ningún archivo). Al entrar verás las 4 tarjetas (RSVPs, total de personas, 🩵 vs 🩷) y la tabla completa con botón Refresh.

Para cambiar usuario/contraseña: genera el SHA-256 de `usuario:contraseña` (por ejemplo en https://emn178.github.io/online-tools/sha256.html) y reemplaza `ADMIN_HASH` en el Apps Script.

*(Cada vez que cambies el código del Apps Script: Implementar → Administrar implementaciones → ✏️ → Versión: Nueva → Implementar. La URL no cambia.)*

**Opción B — El Google Sheet directamente** (desde la app de Sheets en el teléfono):

- **Hoja RSVPs** — cada confirmación: fecha/hora, nombre, apellido, team elegido, acompañantes y total de personas de ese grupo.
- **Hoja Resumen** — totales automáticos: confirmaciones, total de personas, cuántos van 🩵 Team Boy vs 🩷 Team Girl, y hora de la última confirmación.

## Notas

- Si un invitado vuelve a abrir el link tras confirmar, ve "You already RSVP'd ✔" con opción de confirmar a otra persona.
- **Máximo 1 acompañante** por confirmación (limitado en la página y también en el servidor).
- Si cambias fecha/hora, actualiza `EVENT_DATE` en `index.html` (ej. `2026-07-26T17:00:00-04:00`, hora Miami).
- La URL del Apps Script ya está pegada en `index.html` y `admin.html`.
- Si ya habías creado las hojas con encabezados en español, bórralas y ejecuta `testPost` de nuevo para que se creen en inglés (Timestamp, First name, …).
