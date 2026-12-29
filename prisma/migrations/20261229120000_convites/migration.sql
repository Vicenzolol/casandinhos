-- AlterTable
ALTER TABLE "users" ADD COLUMN     "login" TEXT,
ALTER COLUMN "email" DROP NOT NULL;

-- CreateTable
CREATE TABLE "convites" (
    "id" SERIAL NOT NULL,
    "senha" TEXT NOT NULL,
    "grupo" TEXT NOT NULL,
    "enviadoEm" TIMESTAMP(3),
    "respondidoEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" INTEGER NOT NULL,

    CONSTRAINT "convites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pessoas" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,
    "titular" BOOLEAN NOT NULL DEFAULT false,
    "pedirIdade" BOOLEAN NOT NULL DEFAULT false,
    "idade" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'pendente',
    "conviteId" INTEGER NOT NULL,

    CONSTRAINT "pessoas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "convites_userId_key" ON "convites"("userId");

-- CreateIndex
CREATE INDEX "pessoas_conviteId_idx" ON "pessoas"("conviteId");

-- CreateIndex
CREATE UNIQUE INDEX "users_login_key" ON "users"("login");

-- AddForeignKey
ALTER TABLE "convites" ADD CONSTRAINT "convites_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pessoas" ADD CONSTRAINT "pessoas_conviteId_fkey" FOREIGN KEY ("conviteId") REFERENCES "convites"("id") ON DELETE CASCADE ON UPDATE CASCADE;
