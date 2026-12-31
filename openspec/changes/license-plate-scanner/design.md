# Design: license-plate-scanner (backend)

> El diseño del frontend (cámara, OCR, flujo y pantallas) está en `fe-taller/openspec/changes/license-plate-scanner/design.md`.

## Contexto

- `Vehicle.number` es único en la base e incluye a los vehículos dados de baja (`prisma/schema.prisma:30`). `normalizePlate` hace `trim().toLowerCase()` (`vehicle.controller.ts:7`).
- `getVehicles` siempre filtra `isActive: true` (`vehicle.controller.ts:62-89`). Un vehículo dado de baja no aparece, pero `createVehicle` lo encuentra al chequear duplicados (`vehicle.controller.ts:18-20`) y rechaza el alta.
- `deleteVehicle` solo pone `isActive: false` y conserva `clientId`. No hay forma de reactivar.
- `createVehicle` ya acepta `clientId` opcional y valida que el cliente exista y esté activo.
- `createClient` rechaza nombre + apellido duplicados entre clientes activos (`client.controller.ts:6-18`), guardando `surname` como `""` si no viene.

## Límites de responsabilidad

- **Backend:** búsqueda con o sin inactivos, unicidad de patente, alta y reactivación atómicas con su cliente, chequeo de cliente duplicado, códigos de error.
- **Frontend:** cámara, OCR, normalización de la patente leída (sin espacios ni guiones), flujo de pantallas y elección de cliente.

## Decisiones

### 1. `includeInactive` en `GET /vehicles/get`
- `getVehicleSchema` suma `includeInactive: z.enum(["true","false"]).optional().transform((v) => v === "true")`.
- El controller agrega `isActive: true` al `where` solo si `includeInactive` es falso. Vale para cualquier filtro (`id`, `number`, `clientId`, `search`), aunque el frontend solo lo usa con `number`.
- Se agrega `include: { client: true }` si la búsqueda todavía no lo incluye, para mostrar el último dueño.
- **Descartado:** un endpoint `GET /vehicles/getByNumber`. Duplica una búsqueda que ya existe.

### 2. `client` en `POST /vehicles/create`
- `createVehicleSchema` suma `client: createClientSchema.optional()` (reutiliza el schema de `client.validator.ts`) y un `refine`: `!(clientId !== undefined && client !== undefined)`, mensaje "Enviar clientId o client, no ambos".
- Orden en el controller:
  1. Normalizar la patente y chequear duplicado (como hoy).
  2. Si viene `clientId`, validar cliente (como hoy).
  3. Si viene `client`, llamar al chequeo de cliente duplicado (decisión 4).
  4. `prisma.vehicle.create({ data: { ...vehicleData, number, client: { create: { ...client, surname, createdOn, modifiedOn } } }, include: { client: true } })`. Prisma hace el insert anidado en una transacción: si falla el vehículo, no queda el cliente.
- `P2002` (carrera por patente) sigue traduciéndose a 400 "La patente ya existe".
- Respuesta 201 `{ isError: false, data: Vehicle }` con `client`.
- **Descartado:** que el frontend llame a `POST /clients/create` y luego a `POST /vehicles/create`. Si falla el vehículo, queda un cliente huérfano.

### 3. `POST /vehicles/reactivate`
- Validador `reactivateVehicleSchema`: `{ id: z.number().int().min(1), clientId: z.number().int().min(1).optional(), client: createClientSchema.optional() }` con el mismo `refine` excluyente.
- Controller:
  - Vehículo por `id` sin filtrar `isActive`. No existe → 404 "Vehiculo no encontrado".
  - `isActive: true` → 400 "El vehículo ya está activo".
  - `clientId` → cliente activo o 404 "Cliente no encontrado".
  - `client` → chequeo de duplicado (decisión 4).
  - `prisma.vehicle.update` con `isActive: true`, `modifiedOn` y el cliente:
    - `clientId` → `client: { connect: { id } }`.
    - `client` → `client: { create: {...} }`.
    - ninguno → `client: { disconnect: true }`.
  - 200 `{ isError: false, data: Vehicle }` con `client`.
- Ruta `POST /vehicles/reactivate` con `authenticate`, `authorize("ADMIN","USER_OWNER")` y `validate(reactivateVehicleSchema)`, siguiendo el estilo RPC.
- **Descartados:**
  - `PUT /vehicles/edit` con `isActive`: mezcla edición de datos con estado y propiedad.
  - Conservar el último dueño si no llega cliente: el frontend lo precarga, así que "sin cliente" es una elección explícita y el contrato queda sin casos implícitos.

### 4. Chequeo de cliente duplicado reutilizable
- Extraer de `createClient` una función exportada en `client.controller.ts`, por ejemplo `findActiveClientByName(name, surname)`, que aplica `surname ?? ""`. `createClient` la usa sin cambiar su respuesta.
- `createVehicle` y `reactivateVehicle` la usan y responden 400 "Ya existe un cliente con ese nombre y apellido".
- **Riesgo aceptado:** el chequeo no es atómico con el insert (igual que hoy en `createClient`). No hay restricción única de nombre en la base.

### 5. Swagger
- `GET /vehicles/get`: parámetro `includeInactive`.
- `POST /vehicles/create`: `client` opcional (mismo esquema que `POST /clients/create`), exclusión con `clientId` y 400 de cliente duplicado.
- `POST /vehicles/reactivate`: body, respuestas 200, 400, 401, 403 y 404.

## Riesgos

- **Patentes guardadas con espacios o guiones:** la búsqueda exacta del frontend (sin espacios ni guiones) no las encuentra. Antes de implementar:
  ```sql
  SELECT "number" FROM "Vehicle" WHERE "number" ~ '[^a-z0-9]';
  ```
- **Bug conocido 6** (`validate.ts` sobre `req.query` en Express 5): `includeInactive` usa `transform`. Verificar que el valor transformado llegue al controller; si no, parsearlo en el controller con el mismo schema.
