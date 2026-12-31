import { Router } from "express";
import {
  createVehicle,
  editVehicle,
  getVehicles,
  deleteVehicle,
  assignVehicle,
  unassignVehicle,
  reactivateVehicle,
} from "../controllers/vehicle.controller";
import { validate } from "../middlewares/validate";
import {
  assignVehicleSchema,
  createVehicleSchema,
  deleteVehicleSchema,
  editVehicleSchema,
  getVehicleSchema,
  reactivateVehicleSchema,
  unassignVehicleSchema,
} from "../validators/vehicle.validator";
import { authenticate } from "../middlewares/auth.middleware";
import { authorize } from "../middlewares/role.middleware";

const router = Router();

/**
 * @swagger
 * /vehicles/get:
 *   get:
 *     summary: Obtener los vehiculos (solo activos, salvo includeInactive=true)
 *     tags: [Vehicles]
 *     parameters:
 *       - in: query
 *         name: id
 *         schema:
 *           type: integer
 *         description: ID del vehículo
 *       - in: query
 *         name: number
 *         schema:
 *           type: string
 *         description: Número de matrícula del vehículo (igualdad exacta)
 *       - in: query
 *         name: clientId
 *         schema:
 *           type: integer
 *         description: ID del cliente
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Búsqueda parcial por patente (sin distinguir mayúsculas). Ordena por patente y devuelve hasta 20 resultados.
 *       - in: query
 *         name: includeInactive
 *         schema:
 *           type: string
 *           enum: ["true", "false"]
 *         description: Con "true" incluye los vehículos dados de baja (isActive false).
 *     responses:
 *       200:
 *         description: Lista de vehiculos (con client, que puede ser null)
 *       400:
 *         description: Error de validacion
 */
router.get(
  "/get",
  authenticate,
  authorize("ADMIN", "USER_OWNER"),
  validate(getVehicleSchema, "query"),
  getVehicles,
);

/**
 * @swagger
 * /vehicles/create:
 *   post:
 *     summary: Crear un nuevo vehiculo
 *     tags: [Vehicles]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - number
 *               - brand
 *               - model
 *               - year
 *               - engineCapacity
 *               - kilometers
 *             properties:
 *               number:
 *                 type: string
 *               brand:
 *                 type: string
 *               model:
 *                 type: string
 *               year:
 *                 type: integer
 *               engineCapacity:
 *                 type: string
 *               clientId:
 *                 type: integer
 *                 description: Opcional. Excluyente con client. Si se omiten ambos el vehículo queda sin cliente.
 *               client:
 *                 type: object
 *                 description: Opcional. Cliente nuevo a crear junto con el vehículo. Excluyente con clientId.
 *                 required:
 *                   - name
 *                   - phone
 *                 properties:
 *                   name:
 *                     type: string
 *                   surname:
 *                     type: string
 *                   phone:
 *                     type: string
 *                   address:
 *                     type: string
 *                   email:
 *                     type: string
 *               kilometers:
 *                 type: string
 *     responses:
 *       201:
 *         description: Vehiculo creado exitosamente. Incluye client.
 *       400:
 *         description: Error de validacion (incluye clientId y client juntos), patente duplicada ("La patente ya existe") o cliente duplicado ("Ya existe un cliente con ese nombre y apellido")
 *       404:
 *         description: Cliente no encontrado o inactivo
 *       500:
 *         description: Error al crear vehiculo
 */
router.post(
  "/create",
  authenticate,
  authorize("ADMIN", "USER_OWNER"),
  validate(createVehicleSchema),
  createVehicle,
);

/**
 * @swagger
 * /vehicles/edit:
 *   put:
 *     summary: Editar un vehiculo existente (no modifica el cliente; usar assign/unassign)
 *     tags: [Vehicles]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - id
 *               - number
 *               - brand
 *               - model
 *               - year
 *               - engineCapacity
 *               - kilometers
 *             properties:
 *               id:
 *                 type: number
 *               number:
 *                 type: string
 *               brand:
 *                 type: string
 *               model:
 *                 type: string
 *               year:
 *                 type: integer
 *               engineCapacity:
 *                 type: string
 *               kilometers:
 *                 type: string
 *     responses:
 *       200:
 *         description: Vehiculo editado exitosamente
 *       400:
 *         description: Error de validacion o patente duplicada ("La patente ya existe")
 *       404:
 *         description: Vehiculo no encontrado
 *       500:
 *         description: Error al editar vehiculo
 */
router.put(
  "/edit",
  authenticate,
  authorize("ADMIN", "USER_OWNER"),
  validate(editVehicleSchema),
  editVehicle,
);

/**
 * @swagger
 * /vehicles/assign:
 *   post:
 *     summary: Asignar un vehiculo a un cliente (transfiere si ya tenia otro cliente)
 *     tags: [Vehicles]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - vehicleId
 *               - clientId
 *             properties:
 *               vehicleId:
 *                 type: integer
 *               clientId:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Vehiculo asignado (idempotente si ya pertenecia al cliente). Incluye client.
 *       400:
 *         description: Error de validacion
 *       404:
 *         description: Vehiculo o cliente no encontrado o inactivo
 *       500:
 *         description: Error al asignar vehiculo
 */
router.post(
  "/assign",
  authenticate,
  authorize("ADMIN", "USER_OWNER"),
  validate(assignVehicleSchema),
  assignVehicle,
);

/**
 * @swagger
 * /vehicles/unassign:
 *   post:
 *     summary: Quitar el cliente de un vehiculo
 *     tags: [Vehicles]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - vehicleId
 *             properties:
 *               vehicleId:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Vehiculo sin cliente (idempotente si ya estaba libre). client es null.
 *       400:
 *         description: Error de validacion
 *       404:
 *         description: Vehiculo no encontrado o inactivo
 *       500:
 *         description: Error al desasignar vehiculo
 */
router.post(
  "/unassign",
  authenticate,
  authorize("ADMIN", "USER_OWNER"),
  validate(unassignVehicleSchema),
  unassignVehicle,
);

/**
 * @swagger
 * /vehicles/delete:
 *   delete:
 *     summary: Dar de baja un vehiculo (baja logica)
 *     tags: [Vehicles]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - id
 *             properties:
 *               id:
 *                 type: number
 *     responses:
 *       200:
 *         description: Vehiculo dado de baja
 *       400:
 *         description: Error de validacion
 *       404:
 *         description: Vehiculo no encontrado
 *       500:
 *         description: Error al eliminar vehiculo
 */
router.delete(
  "/delete",
  authenticate,
  authorize("ADMIN", "USER_OWNER"),
  validate(deleteVehicleSchema),
  deleteVehicle,
);

/**
 * @swagger
 * /vehicles/reactivate:
 *   post:
 *     summary: Reactivar un vehiculo dado de baja y asignarle cliente (existente, nuevo o ninguno)
 *     tags: [Vehicles]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - id
 *             properties:
 *               id:
 *                 type: integer
 *               clientId:
 *                 type: integer
 *                 description: Opcional. Excluyente con client. Si se omiten ambos el vehículo queda sin cliente.
 *               client:
 *                 type: object
 *                 description: Opcional. Cliente nuevo a crear. Excluyente con clientId.
 *                 required:
 *                   - name
 *                   - phone
 *                 properties:
 *                   name:
 *                     type: string
 *                   surname:
 *                     type: string
 *                   phone:
 *                     type: string
 *                   address:
 *                     type: string
 *                   email:
 *                     type: string
 *     responses:
 *       200:
 *         description: Vehiculo reactivado. Incluye client (puede ser null).
 *       400:
 *         description: Error de validacion, vehiculo ya activo ("El vehículo ya está activo") o cliente duplicado
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Rol no permitido
 *       404:
 *         description: Vehiculo no encontrado, o cliente no encontrado o inactivo
 *       500:
 *         description: Error al reactivar vehiculo
 */
router.post(
  "/reactivate",
  authenticate,
  authorize("ADMIN", "USER_OWNER"),
  validate(reactivateVehicleSchema),
  reactivateVehicle,
);

export default router;
