# PROGRESS.md — GrowMark MVP

Checklist vivo de avance por fases para coordinación y handoff entre desarrolladores.

---

## Estado General

- **Fase actual:** Fase 1 completada (listo para iniciar Fase 2 previa confirmación).
- **Repositorio remoto objetivo:** `https://github.com/Ch3p4sss/GrowMark.git` (rama `main`).

---

## Fase 0: Setup Inicial y Handoff

- [x] Definir estructura de carpetas mobile-first (Next.js App Router + TypeScript + Tailwind CSS).
- [x] Diseñar esquema SQL inicial para Supabase con RLS y bucket `brand-logos` (`supabase/schema.sql`).
- [x] Crear `ARCHITECTURE.md`, `PROGRESS.md` y `.env.example`.
- [x] Inicializar base de Next.js 15 + Tailwind CSS v4 + manifiesto PWA (`public/manifest.json`) + tipos base (`src/types/database.ts`).
- [x] Configurar `.gitignore` incluyendo `.env` y `.env.local`.
- [x] Ejecutar `npm install` y verificar build local (`npm run build`).
- [x] Ejecutar `git init`, commit inicial en `main` y `git push -u origin main`.

### Archivos creados en esta etapa
- `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`
- `.gitignore`, `.env.example`
- `ARCHITECTURE.md`, `PROGRESS.md`
- `public/manifest.json`
- `supabase/schema.sql`
- `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`
- `src/types/database.ts`

---

## Fase 1: Base y Perfil de Marca *(Completada)*

- [x] Instalar `@supabase/supabase-js` y `@supabase/ssr` (y `lucide-react` para iconos).
- [x] Crear clientes de Supabase (`src/lib/supabase/client.ts`, `server.ts`, `middleware.ts` y `src/middleware.ts`).
- [x] Implementar autenticación en español (`/login`, `/registro`, `/auth/callback`, cierre de sesión, redirección en `/` y protección de rutas del panel).
- [x] Implementar `/perfil` con formulario mobile-first de Perfil de Marca conectado a `brand_profiles` y al bucket `brand-logos`:
  - Nombre del negocio y rubro (con rubros comunes en Perú + opción personalizada).
  - Subida de logo PNG/JPG (máximo 5 MB) al bucket `brand-logos` (`<user_id>/logo.<ext>`).
  - Selector de colores de marca primario y secundario (HEX) con vista previa en vivo.
  - Número de WhatsApp con validación y normalización Perú (`+51`).
  - Creación y edición mediante `upsert` por usuario.
- [x] Crear navegación base mobile-first (`DashboardShell`: barra inferior en celular 360px+ y barra lateral en escritorio).
- [x] Verificar `npm run build` y probar en navegador vista móvil (`360px`).

---

## Fase 2: Motor IA *(Pendiente)*

- [ ] Instalar `@google/genai` y configurar cliente servidor en `src/lib/gemini/`.
- [ ] Implementar `/diagnostico` (diagnóstico rápido del negocio).
- [ ] Implementar `/contenido` y `/api/ai/generate-copy` (**US19**: 3 propuestas en español, máx. 2,200 caracteres, con hashtags y botón de copiar en un toque).
- [ ] Implementar calendario mensual sugerido con estados (`borrador`, `listo`, `copiado`).

---

## Fase 3: Alcance y Contacto *(Pendiente)*

- [ ] Implementar generador de enlaces directos `wa.me` con mensaje predeterminado (**US30**) y botón para copiar/probar.
- [ ] Instalar Leaflet + OpenStreetMap e implementar selector de zona de entrega en `/alcance` con radio estricto entre `5 km` y `25 km` (**US28**).

---

## Fase 4: Métricas y Reporte *(Pendiente)*

- [ ] Implementar registro mensual manual de inversión (S/), pedidos e ingresos (S/) en `/metricas`.
- [ ] Implementar Semáforo visual de ROI (**US35**: Verde "Rentable", Ámbar "En equilibrio", Rojo "En pérdida").
- [ ] Implementar exportación de reporte mensual a PDF.

---

## Siguiente Paso Exacto

1. Esperar confirmación del product owner antes de empezar a programar la **Fase 2 (Motor IA: Diagnóstico, Generador de Copys US19 y Calendario)**.
