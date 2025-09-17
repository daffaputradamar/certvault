CREATE TABLE "vault_meta" (
	"id" text PRIMARY KEY NOT NULL,
	"salt" text NOT NULL,
	"verification_iv" text NOT NULL,
	"verification_data" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
