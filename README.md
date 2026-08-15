# Sistema de Generación, Consulta y Auditoría de Pagarés

**Producto 3 — Integración de componentes de software para app web**
Universidad Tecnológica de Puebla · Ingeniería en Desarrollo y Gestión de Software
Materia: Desarrollo Web Integral · Profesor: Javier Nolasco Hernández
Alumno: Rojas Juárez Gilberto

Este proyecto es la implementación funcional del caso de estudio documentado en el **Producto 1**
(despacho de abogados, automatización de pagarés conforme al Artículo 170 de la LGTOC, formato
"Formitec", metodología Scrum) y del **Producto 2** (Git/GitHub, consumo de servicios SOAP).

## Cumplimiento de la lista de cotejo del Producto 3

| Requisito | Cómo se cumple |
|---|---|
| **Mecanismos de seguridad (25%)** | Autenticación JWT (HS256), hashing de contraseñas con scrypt, control de acceso por rol (RBAC), límite de peticiones (anti fuerza bruta / anti DoS), cabeceras HTTP seguras, CORS, validación estricta de campos y protección contra inyección SQL. Ver [`backend/src/middleware`](backend/src/middleware) y [`backend/src/lib`](backend/src/lib). |
| **Web Services de terceros (25%)** | Consumo del servicio público SOAP `NumberConversion` de DataAccess (el mismo explorado en el Producto 2) para la conversión numérica-literal del monto del pagaré. Ver [`backend/src/services/numberConversionService.js`](backend/src/services/numberConversionService.js). |
| **Web Services propios (25%)** | API REST propia (`/api/auth`, `/api/pagares`, `/api/auditoria`) construida sobre Node.js. Ver [`backend/src/routes`](backend/src/routes). |
| **Enlace del repositorio en funcionamiento (25%)** | Este repositorio, con instrucciones de despliegue reproducibles vía Docker Compose (ver abajo) y flujo GitHub Flow documentado. |

## Arquitectura (heredada del Producto 1)

Arquitectura web de 3 niveles (cliente-servidor, API RESTful):

```
Cliente Web (frontend/) --> API REST propia (backend/, Node.js) --> PostgreSQL (persistencia)
                                     |
                                     +--> Web Service de terceros (SOAP NumberConversion)
```

- **Nivel de Cliente**: SPA ligera en HTML/CSS/JavaScript puro (sin build), en [`frontend/`](frontend).
- **Nivel de Lógica de Negocio**: API REST en Node.js, en [`backend/`](backend). Implementa los
  patrones de diseño **Repository** (`backend/src/models`) y **Factory Method**
  (`backend/src/services/pagareFactory.js`), tal como se justificó en el Producto 1.
- **Nivel de Persistencia**: PostgreSQL 16, esquema en [`db/init.sql`](db/init.sql).

### Nota de implementación (importante)

El backend usa deliberadamente los **módulos nativos de Node.js** (`http`, `crypto`,
`child_process`) para el servidor HTTP, la autenticación JWT y el hashing de contraseñas, en
lugar de Express/jsonwebtoken/bcryptjs — y usa el cliente `psql` (PostgreSQL) como capa de acceso
a datos, encapsulada detrás del patrón Repository. Esto elimina dependencias externas en tiempo de
ejecución (útil en entornos con acceso restringido a internet) sin renunciar a la arquitectura de
3 niveles, los mecanismos de seguridad ni los patrones de diseño descritos en el Producto 1. La
única dependencia npm real del proyecto es `pdf-lib` (generación de PDF).

Si se prefiere la pila original 100% justificada en el Producto 1 (Express, `pg`, `jsonwebtoken`,
`bcryptjs`, PDFKit, Passport-JWT), el código está organizado exactamente para permitir ese cambio
sin tocar controladores ni rutas: basta con sustituir `backend/src/config/db.js` por una
implementación con el driver `pg`, y `backend/src/lib/httpKit.js` por Express.

## Requisitos

- Docker y Docker Compose (opción recomendada), **o**
- Node.js 18+ y PostgreSQL 16 con el cliente `psql` instalado (ejecución manual).

## Puesta en marcha con Docker Compose (recomendado)

```bash
docker compose up --build -d
docker compose exec backend npm run seed   # crea el usuario administrador semilla
```

- Backend disponible en `http://localhost:8080/api` (health check: `/api/health`).
- Abrir `frontend/index.html` con cualquier servidor estático, por ejemplo:
  `npx serve frontend` o `python3 -m http.server 8080 -d frontend` (ajustar `frontend/config.js`
  si el backend no corre en `http://localhost:3000/api`).

Usuario administrador semilla: `admin@despacho.com` / `Admin#2026` (cámbiese en producción).

## Puesta en marcha manual (sin Docker)

```bash
# 1. Base de datos
createdb db_pagares_auditoria
psql -d db_pagares_auditoria -f db/init.sql

# 2. Backend
cd backend
cp .env.example .env      # ajustar credenciales si es necesario
npm install                # instala pdf-lib
npm run seed                # usuario admin semilla
npm start                   # http://localhost:3000

# 3. Frontend (en otra terminal)
cd ../frontend
python3 -m http.server 8080
# abrir http://localhost:8080/index.html
```

## Pruebas

```bash
cd backend
npm test
```

Incluye pruebas unitarias (validación del Artículo 170 LGTOC, Factory Method, JWT, hashing de
contraseñas), pruebas de integración contra PostgreSQL real, y una prueba de integración end-to-end
que levanta el servidor y ejerce el flujo completo (registro → login → generación de pagaré →
consulta → auditoría → descarga de PDF).

## Endpoints principales

| Método | Ruta | Descripción | Auth |
|---|---|---|---|
| GET | `/api/health` | Estado del servicio | No |
| POST | `/api/auth/registrar` | Alta de abogado | No |
| POST | `/api/auth/login` | Autenticación (JWT) | No |
| POST | `/api/pagares` | Genera un pagaré (valida Art. 170, consulta el WS de terceros, genera PDF) | Sí |
| GET | `/api/pagares` | Lista/filtra pagarés | Sí |
| GET | `/api/pagares/:id` | Detalle de un pagaré | Sí |
| GET | `/api/pagares/:id/pdf` | Descarga el PDF generado | Sí |
| GET | `/api/auditoria` | Bitácora de auditoría | Sí |

## Control de versiones (Git / GitHub)

Se sigue el mismo flujo **GitHub Flow** documentado en el Producto 2 (rama `main` siempre
desplegable, ramas descriptivas `feature/*` por funcionalidad, Pull Request antes de fusionar).

Para publicar este repositorio en GitHub bajo la cuenta del despacho:

```bash
git remote add origin https://github.com/<tu-usuario>/despacho-pagares-app.git
git branch -M main
git push -u origin main
```

(Usar la misma configuración global de Git documentada en el Producto 2:
`git config --global user.name` / `user.email`, autenticación por SSH o Personal Access Token.)
