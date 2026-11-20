-- CreateTable
CREATE TABLE "budgets" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "monthlyLimit" DECIMAL(14,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "budgets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "budgets_userId_category_key" ON "budgets"("userId", "category");

-- AddForeignKey
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Database khud enforce karega
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_limit_positive" CHECK ("monthlyLimit" > 0);
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_category_valid" CHECK ("category" IN ('ALL','FOOD','GROCERIES','TRANSPORT','SHOPPING','BILLS','RENT','ENTERTAINMENT','HEALTH','EDUCATION','TRAVEL','SUBSCRIPTIONS','OTHER_EXPENSE'));
