import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import prisma from "../prisma";
import { createClientSchema } from "../validators/client.validator";
import { getVehicleSchema } from "../validators/vehicle.validator";
import { findActiveClientByName } from "./client.controller";

const DUPLICATED_PLATE_ERROR = "La patente ya existe";
const DUPLICATED_CLIENT_ERROR = "Ya existe un cliente con ese nombre y apellido";

const normalizePlate = (value: string) => value.trim().toLowerCase();

const isUniqueConstraintError = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === "P2002";

const newClientData = (
  client: z.infer<typeof createClientSchema>,
  now: string,
) => ({
  ...client,
  surname: client.surname ?? "",
  createdOn: now,
  modifiedOn: now,
});

export const createVehicle = async (req: Request, res: Response) => {
  try {
    const { clientId, client: newClient, ...vehicleData } = req.body;
    const number = normalizePlate(req.body.number);

    const existingVehicle = await prisma.vehicle.findFirst({
      where: { number },
    });

    if (existingVehicle) {
      res.status(400).json({ isError: true, error: DUPLICATED_PLATE_ERROR });
      return;
    }

    if (clientId !== undefined) {
      const client = await prisma.client.findFirst({
        where: { id: clientId, isActive: true },
      });

      if (!client) {
        res.status(404).json({ isError: true, error: "Cliente no encontrado" });
        return;
      }
    }

    if (
      newClient &&
      (await findActiveClientByName(newClient.name, newClient.surname))
    ) {
      res.status(400).json({ isError: true, error: DUPLICATED_CLIENT_ERROR });
      return;
    }

    const now = new Date().toISOString();

    const newVehicle = await prisma.vehicle.create({
      data: {
        ...vehicleData,
        number,
        ...(clientId !== undefined && { clientId }),
        ...(newClient && {
          client: { create: newClientData(newClient, now) },
        }),
        createdOn: now,
        modifiedOn: now,
      },
      include: { client: true },
    });

    res.status(201).json({ isError: false, data: newVehicle });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      res.status(400).json({ isError: true, error: DUPLICATED_PLATE_ERROR });
      return;
    }

    console.error("Error al crear vehiculo:", error);
    res.status(500).json({ isError: true, error: "Error al crear vehiculo" });
  }
};

export const getVehicles = async (req: Request, res: Response) => {
  try {
    const { id, number, clientId, search } = req.query;
    // Express 5: req.query se re-parsea en cada acceso, lo que asigna validate() se pierde
    const { includeInactive } = getVehicleSchema.parse(req.query);
    const searchTerm = typeof search === "string" ? normalizePlate(search) : "";
    const hasSearch = searchTerm !== "";

    const vehicles = await prisma.vehicle.findMany({
      where: {
        ...(!includeInactive && { isActive: true }),
        ...(id && { id: Number(id) }),
        ...(number && { number: normalizePlate(String(number)) }),
        ...(clientId && { clientId: Number(clientId) }),
        ...(hasSearch && { number: { contains: searchTerm } }),
      },
      include: {
        client: true,
      },
      ...(hasSearch && { orderBy: { number: "asc" as const }, take: 20 }),
    });

    res.status(200).json({ isError: false, data: vehicles });
  } catch (error) {
    console.error("Error al obtener vehiculos:", error);
    res
      .status(500)
      .json({ isError: true, error: "Error al obtener vehiculos" });
  }
};

export const editVehicle = async (req: Request, res: Response) => {
  try {
    // El schema de edit descarta clientId: el dueño cambia solo por assign/unassign
    const { id, ...data } = req.body;

    const existingVehicle = await prisma.vehicle.findFirst({
      where: { id, isActive: true },
    });

    if (!existingVehicle) {
      res.status(404).json({ isError: true, error: "Vehiculo no encontrado" });
      return;
    }

    if (data.number) {
      data.number = normalizePlate(data.number);

      const duplicatedVehicle = await prisma.vehicle.findFirst({
        where: {
          id: { not: id },
          number: data.number,
        },
      });

      if (duplicatedVehicle) {
        res.status(400).json({ isError: true, error: DUPLICATED_PLATE_ERROR });
        return;
      }
    }

    const now = new Date().toISOString();

    const vehicleUpdated = await prisma.vehicle.update({
      where: { id },
      data: {
        ...data,
        modifiedOn: now,
      },
    });

    res.status(200).json({ isError: false, data: vehicleUpdated });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      res.status(400).json({ isError: true, error: DUPLICATED_PLATE_ERROR });
      return;
    }

    console.error("Error al editar vehiculo:", error);
    res.status(500).json({ isError: true, error: "Error al editar vehiculo" });
  }
};

export const assignVehicle = async (req: Request, res: Response) => {
  try {
    const { vehicleId, clientId } = req.body;

    const existingVehicle = await prisma.vehicle.findFirst({
      where: { id: vehicleId, isActive: true },
      include: { client: true },
    });

    if (!existingVehicle) {
      res.status(404).json({ isError: true, error: "Vehiculo no encontrado" });
      return;
    }

    const client = await prisma.client.findFirst({
      where: { id: clientId, isActive: true },
    });

    if (!client) {
      res.status(404).json({ isError: true, error: "Cliente no encontrado" });
      return;
    }

    if (existingVehicle.clientId === clientId) {
      res.status(200).json({ isError: false, data: existingVehicle });
      return;
    }

    const now = new Date().toISOString();

    const vehicleUpdated = await prisma.vehicle.update({
      where: { id: vehicleId },
      data: { clientId, modifiedOn: now },
      include: { client: true },
    });

    res.status(200).json({ isError: false, data: vehicleUpdated });
  } catch (error) {
    console.error("Error al asignar vehiculo:", error);
    res.status(500).json({ isError: true, error: "Error al asignar vehiculo" });
  }
};

export const unassignVehicle = async (req: Request, res: Response) => {
  try {
    const { vehicleId } = req.body;

    const existingVehicle = await prisma.vehicle.findFirst({
      where: { id: vehicleId, isActive: true },
      include: { client: true },
    });

    if (!existingVehicle) {
      res.status(404).json({ isError: true, error: "Vehiculo no encontrado" });
      return;
    }

    if (existingVehicle.clientId === null) {
      res.status(200).json({ isError: false, data: existingVehicle });
      return;
    }

    const now = new Date().toISOString();

    const vehicleUpdated = await prisma.vehicle.update({
      where: { id: vehicleId },
      data: { clientId: null, modifiedOn: now },
      include: { client: true },
    });

    res.status(200).json({ isError: false, data: vehicleUpdated });
  } catch (error) {
    console.error("Error al desasignar vehiculo:", error);
    res
      .status(500)
      .json({ isError: true, error: "Error al desasignar vehiculo" });
  }
};

export const deleteVehicle = async (req: Request, res: Response) => {
  try {
    const { id } = req.body;

    const existingVehicle = await prisma.vehicle.findFirst({
      where: { id, isActive: true },
    });

    if (!existingVehicle) {
      res.status(404).json({ isError: true, error: "Vehiculo no encontrado" });
      return;
    }

    const now = new Date().toISOString();

    const deletedVehicle = await prisma.vehicle.update({
      where: { id },
      data: {
        isActive: false,
        modifiedOn: now,
      },
    });

    res.status(200).json({ isError: false, data: deletedVehicle });
  } catch (error) {
    console.error("Error al eliminar vehiculo:", error);
    res
      .status(500)
      .json({ isError: true, error: "Error al eliminar vehiculo" });
  }
};

export const reactivateVehicle = async (req: Request, res: Response) => {
  try {
    const { id, clientId, client: newClient } = req.body;

    const existingVehicle = await prisma.vehicle.findFirst({
      where: { id },
    });

    if (!existingVehicle) {
      res.status(404).json({ isError: true, error: "Vehiculo no encontrado" });
      return;
    }

    if (existingVehicle.isActive) {
      res
        .status(400)
        .json({ isError: true, error: "El vehículo ya está activo" });
      return;
    }

    if (clientId !== undefined) {
      const client = await prisma.client.findFirst({
        where: { id: clientId, isActive: true },
      });

      if (!client) {
        res.status(404).json({ isError: true, error: "Cliente no encontrado" });
        return;
      }
    }

    if (
      newClient &&
      (await findActiveClientByName(newClient.name, newClient.surname))
    ) {
      res.status(400).json({ isError: true, error: DUPLICATED_CLIENT_ERROR });
      return;
    }

    const now = new Date().toISOString();

    const vehicleReactivated = await prisma.vehicle.update({
      where: { id },
      data: {
        isActive: true,
        modifiedOn: now,
        client: newClient
          ? { create: newClientData(newClient, now) }
          : clientId !== undefined
            ? { connect: { id: clientId } }
            : { disconnect: true },
      },
      include: { client: true },
    });

    res.status(200).json({ isError: false, data: vehicleReactivated });
  } catch (error) {
    console.error("Error al reactivar vehiculo:", error);
    res
      .status(500)
      .json({ isError: true, error: "Error al reactivar vehiculo" });
  }
};
