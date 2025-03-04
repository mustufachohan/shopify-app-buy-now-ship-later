/*
  Warnings:

  - You are about to drop the column `RedirectUrl` on the `session` table. All the data in the column will be lost.
  - You are about to drop the column `carrierServiceId` on the `session` table. All the data in the column will be lost.
  - You are about to drop the `shippingmethodsetup` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterTable
ALTER TABLE `session` DROP COLUMN `RedirectUrl`,
    DROP COLUMN `carrierServiceId`;

-- DropTable
DROP TABLE `shippingmethodsetup`;
