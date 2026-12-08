# ARCHITECTURE.md — GrowMark MVP

Documento vivo de arquitectura y handoff técnico para **GrowMark**, plataforma SaaS web de marketing digital asistido por IA para PYMES en Perú.

---

## 1. Reglas de Producto y Alcance del MVP

- **Idioma y tono:** Español (Perú), lenguaje claro y directo sin tecnicismos de marketing (evitar jerga como *CTR*, *funnel*, *copywriting* o *engagement* en la interfaz).
- **Moneda:** Soles peruanos (`S/`), formateados como `S/ 150.00`.
- **Diseño:** Mobile-first (debe funcionar y verse impecable desde `360px` de ancho), responsive para escritorio y preparado como PWA (`public/manifest.json`).
- **Fuera de alcance del MVP:**
  - **NO** se integra Meta Ads API.
  - **NO** existe publicación automática en Instagram ni Facebook.
  - Todo el flujo es **asistido** (copiar textos/enlaces o descargar reportes listos para usar).

---

## 2. Stack Tecnológico

- **Frontend y Backend (BFF):** Next.js 15 (App Router) + React 19 + TypeScript estricto.
- **Estilos:** Tailwind CSS v4 (mobile-first, tokens de marca en `src/app/globals.css`).
- **Base de datos, Auth y Storage:** Supabase (PostgreSQL + Row Level Security + Storage bucket `brand-logos`).
- **Motor de IA (Fase 2):** Google Gemini API mediante el SDK oficial `@google/genai` (invocado exclusivamente desde Route Handlers en servidor para no exponer `GEMINI_API_KEY`).
- **Mapas (Fase 3):** Leaflet + OpenStreetMap (sin costo de API key).
- **Reportes PDF (Fase 4):** Exportación de reporte mensual de ROI a PDF.

---

## 3. Estructura de Carpetas

```text
GrowMark/
├── .env.example                 # Plantilla de variables de entorno (sin secretos)
├── .gitignore                   # Excluye .env, .env.local, node_modules y .next
├── ARCHITECTURE.md              # Este documento (estructura, SQL, rutas, convenciones)
├── PROGRESS.md                  # Checklist de avance por fase y siguiente paso exacto
├── eslint.config.mjs            # Reglas ESLint para Next.js + TypeScript
├── next.config.ts               # Configuración Next.js (dominios remotos Supabase)
├── package.json                 # Dependencias y scripts (dev, build, lint, typecheck)
├── postcss.config.mjs           # Plugin PostCSS de Tailwind v4
├── tsconfig.json                # Configuración TypeScript estricta con alias @/*
├── public/
│   └── manifest.json            # Manifiesto PWA (es-PE, theme #0B6B57)
├── supabase/
│   └── schema.sql               # Esquema SQL completo (tablas, triggers, RLS y Storage)
└── src/
    ├── app/
    │   ├── layout.tsx           # Layout raíz (lang="es-PE", viewport, metadata PWA)
    │   ├── globals.css          # Tailwind v4 + paleta de marca GrowMark
    │   ├── page.tsx             # Portada / acceso inicial mobile-first
    │   ├── (auth)/              # [Fase 1] /login, /registro
    │   ├── (dashboard)/         # [Fases 1-4] Panel protegido con navegación móvil
    │   │   ├── perfil/          # [Fase 1] Perfil de Marca (logo, colores, rubro, WhatsApp)
    │   │   ├── diagnostico/     # [Fase 2] Diagnóstico rápido del negocio
    │   │   ├── contenido/       # [Fase 2] Generador IA (US19) + Calendario mensual
    │   │   ├── alcance/         # [Fase 3] Enlaces wa.me (US30) + Mapa 5-25 km (US28)
    │   │   └── metricas/        # [Fase 4] Registro manual, Semáforo ROI (US35) y PDF
    │   └── api/                 # Route Handlers de servidor (IA, validaciones, PDF)
    ├── components/
    │   ├── ui/                  # Componentes base accesibles (botones >= 44px altura táctil)
    │   └── layout/              # Navegación inferior móvil (360px+) y barra lateral desktop
    ├── lib/
    │   ├── supabase/            # Clientes browser/server y middleware de sesión (Fase 1)
    │   ├── gemini/              # Prompts y cliente @google/genai (Fase 2)
    │   └── utils/               # Formato S/, normalización WhatsApp Perú (+51), cálculo ROI
    └── types/
        └── database.ts          # Interfaces TypeScript sincronizadas con supabase/schema.sql
```

---

## 4. Esquema de Base de Datos (Supabase PostgreSQL)

El archivo ejecutable completo se encuentra en [`supabase/schema.sql`](./supabase/schema.sql). Todas las tablas tienen **Row Level Security (RLS)** habilitado con políticas estrictas `auth.uid() = user_id`.

| Tabla | Fase | Propósito | Reglas y restricciones clave |
| --- | --- | --- | --- |
| `brand_profiles` | Fase 1 | Perfil de marca del emprendimiento | 1 perfil por usuario (`unique(user_id)`), colores HEX válidos, WhatsApp numérico (`9-15` dígitos), `logo_url` desde Storage. |
| `business_diagnostics` | Fase 2 | Respuestas del diagnóstico rápido | Presupuesto mensual en Soles (`monthly_budget_pen >= 0`), objetivo principal, público y frecuencia sugerida. |
| `content_items` | Fase 2 | Generador IA (**US19**) y calendario mensual | `proposals` en `jsonb` (3 opciones en español con hashtags), `selected_copy <= 2200` caracteres, `scheduled_date` y estado (`borrador`, `listo`, `copiado`). |
| `whatsapp_links` | Fase 3 | Enlaces directos a WhatsApp (**US30**) | Valida formato `https://wa.me/<numero>...` y guarda mensaje predeterminado reutilizable. |
| `delivery_zones` | Fase 3 | Zona de entrega en mapa (**US28**) | 1 zona activa por marca (`unique(brand_id)`), coordenadas válidas y radio estricto `CHECK (radius_km >= 5 AND radius_km <= 25)`. |
| `roi_records` | Fase 4 | Registro mensual y Semáforo ROI (**US35**) | 1 registro por mes y marca (`unique(brand_id, period_month)`), montos en Soles (`>= 0`), columna generada `roi_percentage` y estado `rentable` (Verde), `equilibrio` (Ámbar) o `perdida` (Rojo). |

### Storage Bucket
- **Bucket:** `brand-logos` (público para lectura, subida/edición/eliminación restringida a la carpeta `<auth.uid()>/...`).
- **Restricciones:** máximo `5 MB` (`5242880` bytes), solo `image/png` e `image/jpeg`.

---

## 5. Mapa de Rutas Previsto

| Ruta | Fase | Acceso | Descripción |
| --- | --- | --- | --- |
| `/` | Base | Público | Portada y redirección al panel si hay sesión activa. |
| `/login`, `/registro` | Fase 1 | Público | Autenticación con correo y contraseña en Supabase Auth. |
| `/perfil` | Fase 1 | Protegido | Formulario de Perfil de Marca y carga de logo (PNG/JPG máx. 5 MB). |
| `/diagnostico` | Fase 2 | Protegido | Cuestionario rápido de 4 pasos para personalizar la IA. |
| `/contenido` | Fase 2 | Protegido | Generador de 3 propuestas con Gemini (US19) + vista de calendario mensual. |
| `/alcance` | Fase 3 | Protegido | Generador `wa.me` (US30) + mapa Leaflet/OSM con radio 5-25 km (US28). |
| `/metricas` | Fase 4 | Protegido | Carga manual de inversión/pedidos, Semáforo ROI (US35) y descarga PDF. |
| `/api/ai/generate-copy` | Fase 2 | Protegido | Invoca Gemini API y retorna exactamente 3 propuestas (<= 2,200 caracteres) con hashtags. |
| `/api/ai/calendar` | Fase 2 | Protegido | Sugiere un calendario mensual adaptado al diagnóstico y rubro. |

---

## 6. Convenciones de Desarrollo y Handoff

1. **Una fase a la vez:** No mezclar entregables de fases posteriores antes de cerrar y validar la fase actual.
2. **Actualización obligatoria de handoff:** Al terminar cada tarea relevante o fase, actualizar `PROGRESS.md` (y `ARCHITECTURE.md` si cambia una tabla, ruta o variable de entorno).
3. **Secretos:** Nunca commitear `.env` ni `.env.local`. Toda nueva variable debe documentarse primero en `.env.example`.
4. **UI Mobile-first:** Diseñar primero para `360px` (sin desbordamientos horizontales, botones táctiles >= `44px`, formularios de una columna) y escalar con `sm:`, `md:`, `lg:`.
5. **Paleta de marca base:**
   - Primario: `#0B6B57` (`brand-primary`)
   - Oscuro: `#073F35` (`brand-dark`)
   - Acento: `#E87A48` (`brand-accent`)
   - Fondo cálido: `#FDF6E9` (`brand-cream`)
   - Superficie suave: `#DCEFE6` (`brand-sage`)
