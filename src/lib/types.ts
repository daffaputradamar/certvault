export interface Credential {
  id: string;
  url: string;
  username: string;
  password: string;
}

export interface EncryptedCredential {
  id: string;
  iv: string; // Stored as Base64
  data: string; // Stored as Base64
}
