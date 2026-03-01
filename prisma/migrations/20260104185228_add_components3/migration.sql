/*
  Warnings:

  - You are about to drop the `AppVersion` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Comment` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Component` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Discussion` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Project` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "Comment" DROP CONSTRAINT "Comment_authorId_fkey";

-- DropForeignKey
ALTER TABLE "Comment" DROP CONSTRAINT "Comment_discussionId_fkey";

-- DropForeignKey
ALTER TABLE "Component" DROP CONSTRAINT "Component_supplierId_fkey";

-- DropForeignKey
ALTER TABLE "Discussion" DROP CONSTRAINT "Discussion_authorId_fkey";

-- DropForeignKey
ALTER TABLE "Project" DROP CONSTRAINT "Project_userId_fkey";

-- DropTable
DROP TABLE "AppVersion";

-- DropTable
DROP TABLE "Comment";

-- DropTable
DROP TABLE "Component";

-- DropTable
DROP TABLE "Discussion";

-- DropTable
DROP TABLE "Project";

-- DropEnum
DROP TYPE "ComponentStatus";

-- DropEnum
DROP TYPE "ComponentType";
