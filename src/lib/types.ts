export type CredentialType = 'website' | 'api' | 'ssh' | 'other';

export interface CredentialBase {
  id: string;
  type: CredentialType;
  tags?: string[];
  label?: string; // optional display label
}

export interface WebsiteCredential extends CredentialBase {
  type: 'website';
  url: string;
  username: string;
  password: string;
}

export interface ApiKeyCredential extends CredentialBase {
  type: 'api';
  service: string; // e.g., GitHub, Gemini
  apiKey: string;
  description?: string;
}

export interface SshCredential extends CredentialBase {
  type: 'ssh';
  host: string; // hostname or IP
  port?: number; // default 22 if omitted
  username: string;
  password: string; // consider key-based auth in future
  description?: string;
}

export interface OtherCredential extends CredentialBase {
  type: 'other';
  description?: string;
  secret?: string;
}

export type Credential =
  | WebsiteCredential
  | ApiKeyCredential
  | SshCredential
  | OtherCredential;

export interface EncryptedCredential {
  id: string;
  iv: string; // Stored as Base64
  data: string; // Stored as Base64
}
