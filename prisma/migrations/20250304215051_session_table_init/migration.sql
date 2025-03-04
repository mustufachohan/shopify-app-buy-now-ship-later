-- AlterTable
ALTER TABLE `session` ADD COLUMN `methodDefinitionId` VARCHAR(191) NULL,
    ADD COLUMN `setupCompleted` BOOLEAN NOT NULL DEFAULT true;
