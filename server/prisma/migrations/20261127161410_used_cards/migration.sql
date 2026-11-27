-- CreateTable
CREATE TABLE "used_cards" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "network" TEXT NOT NULL,
    "last4" TEXT NOT NULL,
    "cardType" TEXT,
    "issuer" TEXT,
    "useCount" INTEGER NOT NULL DEFAULT 1,
    "lastUsedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "used_cards_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "used_cards_userId_lastUsedAt_idx" ON "used_cards"("userId", "lastUsedAt");

-- CreateIndex
CREATE UNIQUE INDEX "used_cards_userId_network_last4_key" ON "used_cards"("userId", "network", "last4");

-- AddForeignKey
ALTER TABLE "used_cards" ADD CONSTRAINT "used_cards_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
