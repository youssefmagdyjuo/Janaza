-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('USER', 'MODERATOR', 'ADMIN');
CREATE TYPE "AuthProvider" AS ENUM ('EMAIL', 'GOOGLE');
CREATE TYPE "MosqueStatus" AS ENUM ('VERIFIED', 'PENDING_MOSQUE');
CREATE TYPE "DeceasedType" AS ENUM ('MALE', 'FEMALE', 'GENERAL');
CREATE TYPE "FuneralStatus" AS ENUM ('PUBLISHED', 'DELETED');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "password_hash" TEXT,
    "google_id" TEXT,
    "avatar_url" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "provider" "AuthProvider" NOT NULL DEFAULT 'EMAIL',
    "notif_enabled" BOOLEAN NOT NULL DEFAULT true,
    "notif_radius_km" INTEGER NOT NULL DEFAULT 5,
    "notif_city_ids" JSONB NOT NULL DEFAULT '["alexandria"]',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "mosques" (
    "id" TEXT NOT NULL,
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "city_id" TEXT NOT NULL,
    "district_ar" TEXT NOT NULL,
    "district_en" TEXT NOT NULL,
    "address_ar" TEXT NOT NULL,
    "address_en" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "status" "MosqueStatus" NOT NULL DEFAULT 'VERIFIED',
    "created_by_user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "mosques_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "cemeteries" (
    "id" TEXT NOT NULL,
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "city_id" TEXT NOT NULL,
    "address_ar" TEXT NOT NULL,
    "address_en" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    CONSTRAINT "cemeteries_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "funeral_notices" (
    "id" TEXT NOT NULL,
    "is_name_hidden" BOOLEAN NOT NULL DEFAULT false,
    "deceased_name" TEXT,
    "deceased_type" "DeceasedType" NOT NULL DEFAULT 'MALE',
    "city_id" TEXT NOT NULL,
    "death_date" TIMESTAMP(3),
    "notes" VARCHAR(1000),
    "prayer_time" TIMESTAMP(3) NOT NULL,
    "prayer_slot" TEXT NOT NULL DEFAULT 'custom',
    "mosque_id" TEXT NOT NULL,
    "burial_time" TIMESTAMP(3),
    "cemetery_name" TEXT,
    "cemetery_lat" DOUBLE PRECISION,
    "cemetery_lng" DOUBLE PRECISION,
    "info_source" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "status" "FuneralStatus" NOT NULL DEFAULT 'PUBLISHED',
    "created_by_user_id" TEXT NOT NULL,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "funeral_notices_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "funeral_confirmations" (
    "id" TEXT NOT NULL,
    "funeral_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "funeral_confirmations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "funeral_claims" (
    "id" TEXT NOT NULL,
    "funeral_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "relationship" TEXT NOT NULL,
    "note" VARCHAR(500),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "funeral_claims_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "funeral_reports" (
    "id" TEXT NOT NULL,
    "funeral_id" TEXT NOT NULL,
    "reported_by_user_id" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "details" VARCHAR(500),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "funeral_reports_pkey" PRIMARY KEY ("id")
);

-- Indexes & Foreign Keys
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX "users_google_id_key" ON "users"("google_id");
CREATE INDEX "mosques_city_id_status_idx" ON "mosques"("city_id", "status");
CREATE INDEX "cemeteries_city_id_idx" ON "cemeteries"("city_id");
CREATE INDEX "funeral_notices_city_id_status_expires_at_idx" ON "funeral_notices"("city_id", "status", "expires_at");
CREATE INDEX "funeral_notices_mosque_id_prayer_time_idx" ON "funeral_notices"("mosque_id", "prayer_time");
CREATE INDEX "funeral_notices_created_by_user_id_status_idx" ON "funeral_notices"("created_by_user_id", "status");
CREATE UNIQUE INDEX "funeral_confirmations_funeral_id_user_id_key" ON "funeral_confirmations"("funeral_id", "user_id");
CREATE UNIQUE INDEX "funeral_claims_funeral_id_user_id_key" ON "funeral_claims"("funeral_id", "user_id");
CREATE UNIQUE INDEX "funeral_reports_funeral_id_reported_by_user_id_key" ON "funeral_reports"("funeral_id", "reported_by_user_id");

ALTER TABLE "mosques" ADD CONSTRAINT "mosques_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "funeral_notices" ADD CONSTRAINT "funeral_notices_mosque_id_fkey" FOREIGN KEY ("mosque_id") REFERENCES "mosques"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "funeral_notices" ADD CONSTRAINT "funeral_notices_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "funeral_confirmations" ADD CONSTRAINT "funeral_confirmations_funeral_id_fkey" FOREIGN KEY ("funeral_id") REFERENCES "funeral_notices"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "funeral_confirmations" ADD CONSTRAINT "funeral_confirmations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "funeral_claims" ADD CONSTRAINT "funeral_claims_funeral_id_fkey" FOREIGN KEY ("funeral_id") REFERENCES "funeral_notices"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "funeral_claims" ADD CONSTRAINT "funeral_claims_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "funeral_reports" ADD CONSTRAINT "funeral_reports_funeral_id_fkey" FOREIGN KEY ("funeral_id") REFERENCES "funeral_notices"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "funeral_reports" ADD CONSTRAINT "funeral_reports_reported_by_user_id_fkey" FOREIGN KEY ("reported_by_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
