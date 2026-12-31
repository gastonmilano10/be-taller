import z from "zod";
import { createClientSchema } from "./client.validator";

const vehicleFieldsSchema = z.object({
  number: z.string().min(1, "La matricula es requerida"),
  brand: z.string().min(1, "La marca es requerida"),
  model: z.string().min(1, "El modelo es requerido"),
  year: z.number().int().min(1, "El año es requerido"),
  engineCapacity: z.string().min(1, "Las cilindradas son requeridas"),
  kilometers: z.string().min(0, "Los kilómetros son requeridos"),
});

const ownerFieldsSchema = z.object({
  clientId: z.number().int().min(1, "El cliente es inválido").optional(),
  client: createClientSchema.optional(),
});

const hasSingleOwner = ({ clientId, client }: z.infer<typeof ownerFieldsSchema>) =>
  clientId === undefined || client === undefined;

const singleOwnerError = {
  message: "Enviar clientId o client, no ambos",
  path: ["client"],
};

export const createVehicleSchema = vehicleFieldsSchema
  .merge(ownerFieldsSchema)
  .refine(hasSingleOwner, singleOwnerError);

export const reactivateVehicleSchema = ownerFieldsSchema
  .extend({
    id: z.number().int().min(1, "El ID del vehículo es requerido"),
  })
  .refine(hasSingleOwner, singleOwnerError);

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
  includeInactive: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});
