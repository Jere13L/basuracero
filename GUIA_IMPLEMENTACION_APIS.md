# Guía de Implementación de APIs y Servicios Externos — Basura Cero Argentina

Este documento resume los pasos necesarios para conectar los servicios externos que hoy funcionan en modo demo local (`localStorage`) y llevar la plataforma a producción.

---

## 1. Base de datos y almacenamiento con Supabase

### Pasos en Supabase
1. Crear un proyecto gratuito en [supabase.com](https://supabase.com/).
2. Ir a **SQL Editor → New Query**, copiar el contenido de [supabase/schema.sql](supabase/schema.sql) y ejecutarlo.
3. Ir a **Storage → Create a new bucket**, crear un bucket público llamado `material-photos` (para fotos de lotes y logos de empresas).
4. Ir a **Project Settings → API** y copiar:
   - `Project URL` (`SUPABASE_URL`)
   - `anon public key` (`SUPABASE_ANON_KEY`)
5. Completar esos valores en [js/supabase-config.js](js/supabase-config.js) y cambiar `USE_SUPABASE: true`.

### Qué falta conectar en el frontend
- Cargar el SDK de Supabase en `index.html`:
  ```html
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
  ```
- Reemplazar las lecturas/escrituras de `localStorage` en `js/app.js` por llamadas a `supabase.from('providers')`, `supabase.from('materials')` y `supabase.from('demands')`.
- Subir las fotos del Paso 3 y de **Mi Cuenta** a `supabase.storage.from('material-photos')` en lugar de guardarlas en Base64.
- Reemplazar el PIN demo de **Admin** (`basuracero2026`) por **Supabase Auth** con un rol/tabla `admin_users` para que solo administradores reales puedan aprobar o pausar membresías.

---

## 2. Inicio de Sesión con Google (OAuth 2.0)

### Opción recomendada: Google OAuth directo dentro de Supabase Auth
1. En [Google Cloud Console](https://console.cloud.google.com/):
   - Crear un proyecto (ej. `basura-cero-argentina`).
   - Configurar **APIs y servicios → Pantalla de consentimiento de OAuth** (tipo *Externo*, nombre de la app y correo de soporte).
   - Ir a **Credenciales → Crear credenciales → ID de cliente de OAuth** (tipo *Aplicación web*).
   - En **Orígenes autorizados de JavaScript**, agregar:
     - `http://localhost:5555` (pruebas locales)
     - Tu dominio final en producción (ej. `https://basuraceroargentina.org`)
   - En **URIs de redireccionamiento autorizados**, pegar la URL de callback que te da Supabase (`https://<TU-PROYECTO>.supabase.co/auth/v1/callback`).
2. Copiar el **Client ID** y **Client Secret** generados por Google y pegarlos en Supabase (**Authentication → Providers → Google**).
3. En `js/app.js`, conectar el botón `#btnGoogleSignup` del Paso 1 con:
   ```js
   await supabase.auth.signInWithOAuth({ provider: 'google' });
   ```
   Una vez autenticado, el usuario pasa automáticamente al **Paso 2 (Datos de empresa)** y luego al **Paso 3 (Publicar materiales)**.

---

## 3. Google Maps Interactivo (Mapa de Cooperativas y Cercanía)

### Pasos en Google Cloud Console
1. En el mismo proyecto de Google Cloud, habilitar:
   - **Maps JavaScript API** (para mostrar el mapa con pines en `#buscador`).
   - **Places API** (opcional, para autocompletar la dirección exacta en el Paso 2 del registro y obtener `lat` y `lng` reales).
2. Activar la cuenta de facturación en Google Cloud (incluye crédito mensual gratuito suficiente para comenzar).
3. Ir a **Credenciales → Crear credenciales → Clave de API** (`API Key`).
4. **Importante (Seguridad):** Restringir la API Key por **Referentes HTTP** agregando únicamente `http://localhost:5555/*` y tu dominio final.

### Qué conectar en la web
- Agregar el script de Google Maps en `index.html`:
  ```html
  <script async defer src="https://maps.googleapis.com/maps/api/js?key=TU_API_KEY&callback=initMap"></script>
  ```
- Insertar un contenedor `<div id="map"></div>` dentro de `#supplyView` en `index.html` y sincronizar los marcadores con `getFilteredProviders()` en `js/app.js`.

---

## 4. Logos reales de Cooperativas y Empresas en el Carrusel
- Actualmente el carrusel infinito muestra las iniciales de cada organización (o `logoUrl` si está cargado).
- Al conectar Supabase Storage, se puede agregar un campo opcional **"Logo de la empresa (PNG/JPG)"** en el Paso 2 del registro y en **Mi Cuenta**, guardando la URL pública en `providers.logo_url`.

---

## 5. Despliegue a Producción (Hosting gratuito)
Al ser una web estática (HTML + CSS + JS) sin servidor Node obligatorio, podés publicarla gratis con HTTPS automático en:
- **Vercel** o **Netlify** (conectando directamente tu repositorio `https://github.com/Jere13L/basuracero` para que cada `git push` actualice la web solo).
- **GitHub Pages** (activándolo desde *Settings → Pages → Branch: main* en tu repositorio).
