# Proposal: license-plate-scanner (backend)

> Change compartido con `fe-taller/openspec/changes/license-plate-scanner/`. Este documento cubre la API; el frontend (cámara, OCR y flujo) consume el contrato definido aquí. Se implementa primero.

## Objective

El frontend suma un escáner de patentes: lee la patente, busca el vehículo y, según el resultado, abre su historial, ofrece reactivarlo si está dado de baja o permite darlo de alta. Para eso la API tiene que:

1. Encontrar un vehículo por patente **aunque esté dado de baja**. Hoy la búsqueda los oculta, pero su patente bloquea el alta.
2. Dar de alta un vehículo junto con un **cliente nuevo** en una sola operación atómica.
3. **Reactivar** un vehículo dado de baja y asociarlo a un cliente existente, a uno nuevo o a ninguno, en una sola operación.

## Impacto

- **Backend.** El frontend se cubre en su propio change.
- **Contrato de API:**
  - `GET /vehicles/get`: nuevo query opcional `includeInactive`.
  - `POST /vehicles/create`: nuevo campo opcional `client` en el body.
  - `POST /vehicles/reactivate`: endpoint nuevo.
- **Autenticación y autorización:** los tres usan `authenticate` + `authorize("ADMIN","USER_OWNER")`. Sigue el problema conocido: no se filtra por dueño.
- **Prisma:** sin cambios de schema ni migraciones.

## Scope

- `GET /vehicles/get?includeInactive=true`: incluye vehículos con `isActive: false`. Sin el parámetro, o con `false`, el comportamiento no cambia. La respuesta incluye `client`.
- `POST /vehicles/create`: acepta `client` con los mismos campos y validaciones que `POST /clients/create`. Si viene, crea cliente y vehículo juntos. `clientId` y `client` son excluyentes.
- `POST /vehicles/reactivate` `{ id, clientId? | client? }`: reactiva y asigna cliente (existente, nuevo o ninguno).
- El chequeo de cliente duplicado de `createClient` se reutiliza sin cambiar su comportamiento.
- Swagger de los tres endpoints.

## Out of Scope

- Normalizar patentes ya guardadas con espacios o guiones (se revisa antes de implementar; si hay casos se decide aparte).
- Quitar espacios internos o guiones en `normalizePlate`.
- Validar el formato de patente en el backend.
- Editar datos del vehículo al reactivarlo.
- Filtro de datos por usuario dueño.

## Non-goals

- No se agrega un endpoint único de "registro" que resuelva búsqueda, alta y reactivación.
- No se cambia `POST /clients/create` ni `POST /vehicles/assign`.
- No se modifica el comportamiento de `DELETE /vehicles/delete`.

## Functional Flow

1. El frontend busca `GET /vehicles/get?number=sba1234&includeInactive=true`.
   - Vehículo activo: el frontend abre el historial.
   - Vehículo inactivo: el frontend ofrece reactivar.
   - Lista vacía: el frontend ofrece el alta.
2. Alta: `POST /vehicles/create` con los datos del vehículo y `clientId`, `client` o ninguno.
3. Reactivación: `POST /vehicles/reactivate` con `id` y `clientId`, `client` o ninguno.
4. Si cualquier validación falla, no se crea ni se modifica nada.

## Acceptance Criteria

- `GET /vehicles/get?number=<patente>&includeInactive=true` devuelve el vehículo dado de baja con `isActive: false` y `client`.
- Sin `includeInactive`, `GET /vehicles/get` responde igual que antes.
- `POST /vehicles/create` con `client` crea cliente y vehículo asociados; si la patente existe, responde 400 y no crea el cliente.
- `POST /vehicles/create` y `POST /vehicles/reactivate` responden 400 si llegan `clientId` y `client` a la vez.
- `POST /vehicles/reactivate` reactiva y asigna el cliente pedido, o lo deja sin cliente; responde 400 si el vehículo ya está activo y 404 si no existe o si el `clientId` no existe o está inactivo.
- Cliente nuevo con nombre y apellido de un cliente activo: 400 "Ya existe un cliente con ese nombre y apellido".
- Swagger actualizado. Sin `any`. `yarn type-check` y `yarn build` pasan. `openspec validate license-plate-scanner`.
