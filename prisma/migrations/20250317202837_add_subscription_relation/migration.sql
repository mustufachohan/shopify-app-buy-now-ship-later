-- CreateTable
CREATE TABLE `AppSubscription` (
    `id` VARCHAR(191) NOT NULL,
    `subscriptionId` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AppSubscription_subscriptionId_key`(`subscriptionId`),
    UNIQUE INDEX `AppSubscription_userId_key`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `AppSubscription` ADD CONSTRAINT `AppSubscription_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `Session`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
