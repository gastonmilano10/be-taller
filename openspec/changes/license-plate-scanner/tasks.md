> Se implementa antes que `fe-taller/openspec/changes/license-plate-scanner/`. Sin migraciones.

## 0. Preparación

- [x] 0.1 Revisar patentes con caracteres que no sean letras o números (consulta en design.md, Riesgos). Si hay, decidir con el usuario si se normalizan antes. Sin casos (14 vehículos, 2026-12-30).

## 1. Validadores

- [x] 1.1 `src/validators/vehicle.validator.ts`: `includeInactive` en `getVehicleSchema`; `client?: createClientSchema` en `createVehicleSchema` con `refine` excluyente; nuevo `reactivateVehicleSchema`.

## 2. Controllers

- [x] 2.1 `src/controllers/client.controller.ts`: extraer el chequeo de cliente duplicado a una función exportada; `createClient` la usa sin cambiar su respuesta.
- [x] 2.2 `src/controllers/vehicle.controller.ts`: `getVehicles` respeta `includeInactive` e incluye `client`. Verificar que el valor transformado llegue al controller (bug conocido 6).
- [x] 2.3 `src/controllers/vehicle.controller.ts`: `createVehicle` con `client` (create anidado, chequeo de duplicado, respuesta con `client`).
- [x] 2.4 `src/controllers/vehicle.controller.ts`: nuevo `reactivateVehicle` con los códigos de design.md (decisión 3).

## 3. Rutas y Swagger

- [x] 3.1 `src/routes/vehicles.ts`: `POST /reactivate` con `authenticate`, `authorize("ADMIN","USER_OWNER")` y `validate(reactivateVehicleSchema)`.
- [x] 3.2 JSDoc `@swagger` de `GET /vehicles/get` (`includeInactive`), `POST /vehicles/create` (`client`) y `POST /vehicles/reactivate`.

## 4. Verificación

- [x] 4.1 Revisar que no haya `any` ni `ts-ignore` en los archivos del change.
- [x] 4.2 `yarn type-check` y `yarn build`.
- [ ] 4.3 Probar con Swagger o curl cada escenario de la spec: búsqueda con y sin `includeInactive`, alta con cliente nuevo, patente duplicada con cliente nuevo (no crea el cliente), cliente duplicado, `clientId` y `client` juntos, reactivar con cada opción de cliente, reactivar activo (400) e inexistente (404), sin token (401).
- [x] 4.4 `openspec validate license-plate-scanner`.
