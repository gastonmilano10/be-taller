/*
  Escrita a mano (vehicle-ownership-transfer).

  Warnings:

  - Si hay patentes duplicadas despues de normalizar con lower(trim("number")),
    la creacion del indice unico "Vehicle_number_key" FALLA. Antes de aplicar,
    correr esta consulta y resolver los duplicados a mano:

      SELECT lower(trim("number")) AS patente, count(*) FROM "Vehicle"
      GROUP BY 1 HAVING count(*) > 1;

  - "Vehicle"."clientId" pasa a ser opcional (NULL = vehiculo sin cliente).
  - "Service"."clientId" se completa con el clientId actual del vehiculo
    (aproximacion: no hay transferencias registradas hasta ahora).
*/
-- AlterTable
ALTER TABLE "Vehicle" ALTER COLUMN "clientId" DROP NOT NULL;

-- Normalize plates before the unique index
UPDATE "Vehicle" SET "number" = lower(trim("number"));

-- CreateIndex
CREATE UNIQUE INDEX "Vehicle_number_key" ON "Vehicle"("number");

-- CreateIndex
CREATE INDEX "Vehicle_clientId_idx" ON "Vehicle"("clientId");

-- AlterTable
ALTER TABLE "Service" ADD COLUMN     "clientId" INTEGER;

-- Backfill Service.clientId from the current owner of the vehicle
UPDATE "Service" s SET "clientId" = v."clientId" FROM "Vehicle" v WHERE s."vehicleId" = v."id";

-- CreateIndex
CREATE INDEX "Service_clientId_idx" ON "Service"("clientId");

-- AddForeignKey
ALTER TABLE "Service" ADD CONSTRAINT "Service_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
