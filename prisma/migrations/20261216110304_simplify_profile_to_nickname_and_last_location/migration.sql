/*
  Warnings:

  - You are about to drop the column `hostel` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `roomNo` on the `User` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "User" DROP COLUMN "hostel",
DROP COLUMN "roomNo",
ADD COLUMN     "lastLocation" TEXT;
