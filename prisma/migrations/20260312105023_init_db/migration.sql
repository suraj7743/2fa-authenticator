-- CreateTable
CREATE TABLE "two_factor_credentials" (
    "id" TEXT NOT NULL,
    "service_key" TEXT NOT NULL,
    "subject_type" TEXT NOT NULL,
    "subject_id" TEXT NOT NULL,
    "method" TEXT NOT NULL DEFAULT 'totp',
    "is_enabled" BOOLEAN NOT NULL DEFAULT false,
    "secret_encrypted" TEXT,
    "enabled_at" TIMESTAMP(3),
    "disabled_at" TIMESTAMP(3),
    "last_verified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "two_factor_credentials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "two_factor_recovery_codes" (
    "id" TEXT NOT NULL,
    "credential_id" TEXT NOT NULL,
    "code_hash" TEXT NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "two_factor_recovery_codes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_2fa_credential_subject" ON "two_factor_credentials"("service_key", "subject_type", "subject_id");

-- CreateIndex
CREATE INDEX "idx_2fa_recovery_credential_id" ON "two_factor_recovery_codes"("credential_id");

-- AddForeignKey
ALTER TABLE "two_factor_recovery_codes" ADD CONSTRAINT "two_factor_recovery_codes_credential_id_fkey" FOREIGN KEY ("credential_id") REFERENCES "two_factor_credentials"("id") ON DELETE CASCADE ON UPDATE CASCADE;
