-- CreateTable
CREATE TABLE "embeddings" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "owner_type" TEXT NOT NULL,
    "owner_id" UUID,
    "content" TEXT NOT NULL,
    "vector_json" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "embeddings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "embeddings_user_id_idx" ON "embeddings"("user_id");

-- CreateIndex
CREATE INDEX "embeddings_owner_type_idx" ON "embeddings"("owner_type");
