## ADDED Requirements

### Requirement: Búsqueda de vehículos incluyendo dados de baja
`GET /vehicles/get` SHALL aceptar el query opcional `includeInactive` para incluir vehículos dados de baja.

#### Scenario: Patente de un vehículo dado de baja
- **WHEN** se llama a `GET /vehicles/get?number=sba1234&includeInactive=true` y el vehículo `sba1234` está dado de baja
- **THEN** el backend SHALL responder 200 `{ isError: false, data: [Vehicle] }` con `isActive: false` y `client`

#### Scenario: Sin `includeInactive`
- **WHEN** se llama a `GET /vehicles/get?number=sba1234` y el vehículo está dado de baja
- **THEN** el backend SHALL responder 200 con `data: []`, como hasta ahora

#### Scenario: Patente inexistente
- **WHEN** se llama con `includeInactive=true` y una patente que no existe
- **THEN** el backend SHALL responder 200 con `data: []`

#### Scenario: Valor inválido
- **WHEN** `includeInactive` no es `true` ni `false`
- **THEN** el backend SHALL responder 400 con el formato de validación

### Requirement: Alta de vehículo con cliente nuevo
`POST /vehicles/create` SHALL aceptar un cliente nuevo en el campo `client` y crear cliente y vehículo en una sola operación.

#### Scenario: Alta con cliente nuevo
- **WHEN** el body trae los datos del vehículo y `client: { name: "Ana", phone: "099123456" }`
- **THEN** el backend SHALL responder 201 con el vehículo y su `client` creado y asociado

#### Scenario: Patente duplicada con cliente nuevo
- **WHEN** el body trae `client` y una patente que ya existe, activa o dada de baja
- **THEN** el backend SHALL responder 400 "La patente ya existe"
- **AND** SHALL NOT crear el cliente

#### Scenario: Cliente nuevo duplicado
- **WHEN** `client` tiene el mismo nombre y apellido que un cliente activo
- **THEN** el backend SHALL responder 400 "Ya existe un cliente con ese nombre y apellido" y SHALL NOT crear nada

#### Scenario: Cliente nuevo inválido
- **WHEN** `client` no trae `name` o `phone`
- **THEN** el backend SHALL responder 400 con el formato de validación

#### Scenario: `clientId` y `client` a la vez
- **WHEN** el body trae `clientId` y `client`
- **THEN** el backend SHALL responder 400 con el formato de validación

#### Scenario: Comportamiento existente
- **WHEN** el body trae solo `clientId`, o ninguno de los dos
- **THEN** el backend SHALL crear el vehículo como hasta ahora

### Requirement: Reactivar vehículo dado de baja
`POST /vehicles/reactivate` SHALL reactivar un vehículo dado de baja y asignarle el cliente pedido en una sola operación.

#### Scenario: Reactivar con cliente existente
- **WHEN** se envía `{ id: 5, clientId: 2 }`, el vehículo 5 está dado de baja y el cliente 2 está activo
- **THEN** el backend SHALL responder 200 con el vehículo `isActive: true` y `client` igual al cliente 2

#### Scenario: Reactivar con cliente nuevo
- **WHEN** se envía `{ id: 5, client: {...} }` con datos válidos
- **THEN** el backend SHALL crear el cliente, reactivar el vehículo asociado a él y responder 200

#### Scenario: Reactivar sin cliente
- **WHEN** se envía `{ id: 5 }`
- **THEN** el backend SHALL reactivar el vehículo con `client: null` y responder 200

#### Scenario: Vehículo activo
- **WHEN** el vehículo ya está activo
- **THEN** el backend SHALL responder 400 "El vehículo ya está activo" y SHALL NOT modificarlo

#### Scenario: Vehículo inexistente
- **WHEN** el `id` no existe
- **THEN** el backend SHALL responder 404 "Vehiculo no encontrado"

#### Scenario: Cliente inexistente o inactivo
- **WHEN** el `clientId` no existe o está inactivo
- **THEN** el backend SHALL responder 404 "Cliente no encontrado" y el vehículo SHALL seguir dado de baja

#### Scenario: Cliente nuevo duplicado
- **WHEN** `client` tiene el mismo nombre y apellido que un cliente activo
- **THEN** el backend SHALL responder 400 "Ya existe un cliente con ese nombre y apellido" y el vehículo SHALL seguir dado de baja

#### Scenario: `clientId` y `client` a la vez
- **WHEN** el body trae `clientId` y `client`
- **THEN** el backend SHALL responder 400 con el formato de validación

#### Scenario: Reactivado aparece en los listados
- **WHEN** un vehículo se reactiva
- **THEN** `GET /vehicles/get` sin `includeInactive` SHALL volver a devolverlo

### Requirement: Autorización y tipado
Los endpoints del change SHALL exigir sesión válida y un rol permitido, y el código SHALL ser estricto.

#### Scenario: Sin sesión
- **WHEN** se llama a `GET /vehicles/get`, `POST /vehicles/create` o `POST /vehicles/reactivate` sin token válido
- **THEN** el backend SHALL responder 401

#### Scenario: Rol no permitido
- **WHEN** el token tiene un rol distinto de `ADMIN` o `USER_OWNER`
- **THEN** el backend SHALL responder 403

#### Scenario: Tipado estricto
- **WHEN** se revisan los archivos del change
- **THEN** SHALL NOT existir `any` ni `ts-ignore`
