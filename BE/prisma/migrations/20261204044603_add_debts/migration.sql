-- CreateEnum
CREATE TYPE "DebtDirection" AS ENUM ('I_OWE', 'OWED_TO_ME');

-- AlterTable
ALTER TABLE "transactions" ADD COLUMN     "debt_record_id" UUID;

-- CreateTable
CREATE TABLE "people" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "archived_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "people_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "debt_records" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "person_id" UUID NOT NULL,
    "direction" "DebtDirection" NOT NULL,
    "due_date" DATE,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "debt_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "people_user_id_idx" ON "people"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "people_user_id_name_key" ON "people"("user_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "people_id_user_id_key" ON "people"("id", "user_id");

-- CreateIndex
CREATE INDEX "debt_records_user_id_idx" ON "debt_records"("user_id");

-- CreateIndex
CREATE INDEX "debt_records_person_id_idx" ON "debt_records"("person_id");

-- CreateIndex
CREATE UNIQUE INDEX "debt_records_id_user_id_key" ON "debt_records"("id", "user_id");

-- AddForeignKey
ALTER TABLE "people" ADD CONSTRAINT "people_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debt_records" ADD CONSTRAINT "debt_records_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debt_records" ADD CONSTRAINT "debt_records_person_id_user_id_fkey" FOREIGN KEY ("person_id", "user_id") REFERENCES "people"("id", "user_id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_debt_record_id_user_id_fkey" FOREIGN KEY ("debt_record_id", "user_id") REFERENCES "debt_records"("id", "user_id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- Extra rules enforced by the database itself.
ALTER TABLE "people"
  ADD CONSTRAINT "people_name_not_blank" CHECK (length(btrim(name)) > 0);
