import z from "zod";

const vehicleFieldsSchema = z.object({
  number: z.string().min(1, "La matricula es requerida"),
  brand: z.string().min(1, "La marca es requerida"),
  model: z.string().min(1, "El modelo es requerido"),
  year: z.number().int().min(1, "El año es requerido"),
  engineCapacity: z.string().min(1, "Las cilindradas son requeridas"),
  kilometers: z.string().min(0, "Los kilómetros son requeridos"),
});

export const createVehicleSchema = vehicleFieldsSchema.extend({
  clientId: z.number().int().min(1, "El cliente es inválido").optional(),
});

export const editVehicleSchema = vehicleFieldsSchema.extend({
  id: z.number().min(1, "El ID del vehículo es requerido"),
});

export const deleteVehicleSchema = z.object({
  id: z.number().min(1, "El ID del vehículo es requerido"),
});

export const assignVehicleSchema = z.object({
  vehicleId: z.number().int().min(1, "El ID del vehículo es requerido"),
  clientId: z.number().int().min(1, "El ID del cliente es requerido"),
});

export const unassignVehicleSchema = z.object({
  vehicleId: z.number().int().min(1, "El ID del vehículo es requerido"),
});

export const getVehicleSchema = z.object({
  id: z.coerce.number().int().optional(),
  clientId: z.coerce.number().int().optional(),
  number: z.string().optional(),
  search: z.string().optional(),
});
