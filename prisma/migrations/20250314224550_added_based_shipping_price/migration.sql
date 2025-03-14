/*
  Warnings:

  - A unique constraint covering the columns `[code,userId]` on the table `Countries` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE `countries` DROP FOREIGN KEY `Countries_userId_fkey`;

-- DropIndex
DROP INDEX `Countries_userId_key` ON `countries`;

-- CreateIndex
CREATE UNIQUE INDEX `Countries_code_userId_key` ON `Countries`(`code`, `userId`);

-- AddForeignKey
ALTER TABLE `Countries` ADD CONSTRAINT `Countries_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `Session`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
