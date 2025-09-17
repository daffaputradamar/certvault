CREATE TABLE "credentials" (
	"id" text PRIMARY KEY NOT NULL,
	"iv" text NOT NULL,
	"data" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
