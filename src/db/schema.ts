import { pgTable, text, timestamp } from 'drizzle-orm/pg-core';

export const credentials = pgTable('credentials', {
  id: text('id').primaryKey(),
  iv: text('iv').notNull(),
  data: text('data').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export type CredentialRow = typeof credentials.$inferSelect;
export type NewCredentialRow = typeof credentials.$inferInsert;

// Stores salt and encrypted verification token for cross-device unlock
// Note: Do NOT store the plaintext master password or derived key.
export const vaultMeta = pgTable('vault_meta', {
  id: text('id').primaryKey(), // use 'default' for single-tenant demo; replace with user_id in multi-user
  salt: text('salt').notNull(),
  verificationIv: text('verification_iv').notNull(),
  verificationData: text('verification_data').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export type VaultMetaRow = typeof vaultMeta.$inferSelect;
export type NewVaultMetaRow = typeof vaultMeta.$inferInsert;
