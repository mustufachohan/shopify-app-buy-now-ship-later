-- AlterTable
ALTER TABLE `session` ADD COLUMN `AfterBilingOrderStatus` VARCHAR(191) NULL DEFAULT 'Shipped',
    ADD COLUMN `OrderStatusAfterShipping` VARCHAR(191) NULL DEFAULT 'Dispatch';
