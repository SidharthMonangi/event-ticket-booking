-- CreateEnum
CREATE TYPE "event_category" AS ENUM ('concert', 'conference', 'sports', 'theatre');

-- CreateTable
CREATE TABLE "events" (
    "id" UUID NOT NULL,
    "event_code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "venue" TEXT NOT NULL,
    "category" "event_category" NOT NULL,
    "date_time" TIMESTAMPTZ(3) NOT NULL,
    "ticket_price" INTEGER NOT NULL,
    "seats_available" INTEGER NOT NULL,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

