'use client';

import { useState, useEffect, useCallback } from 'react';
import { Credential, EncryptedCredential } from '@/lib/types';
import { encryptData, decryptData, getKeyFromPassword, generateSalt } from '@/lib/crypto';
import { useToast } from '@/hooks/use-toast';

const SALT_KEY = 'certvault-salt';
const VAULT_KEY = 'certvault-data';
const VERIFICATION_KEY = 'certvault-verification';

// Enhancements: remote sync with Neon (via /api/credentials)

export const useCredentials = () => {
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [isLocked, setIsLocked] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [masterKey, setMasterKey] = useState<CryptoKey | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    try {
      const salt = localStorage.getItem(SALT_KEY);
      setIsInitialized(!!salt);
    } catch (error) {
      console.error('Could not access localStorage:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Attempt to pull salt + verification token from server if not present locally (cross-device init)
  useEffect(() => {
    const hydrateFromServer = async () => {
      try {
        const localSalt = localStorage.getItem(SALT_KEY);
        const localVerification = localStorage.getItem(VERIFICATION_KEY);
        if (localSalt && localVerification) return; // already initialized locally

        const res = await fetch('/api/vault-meta', { cache: 'no-store' });
        if (!res.ok) return;
        const meta = await res.json();
        if (meta && meta.salt && meta.verificationIv && meta.verificationData) {
          localStorage.setItem(SALT_KEY, meta.salt as string);
          localStorage.setItem(VERIFICATION_KEY, JSON.stringify({ iv: meta.verificationIv, encryptedData: meta.verificationData }));
          setIsInitialized(true);
        }
      } catch {
        // Silent: server meta may not exist yet
      }
    };
    void hydrateFromServer();
  }, []);

  const fetchRemoteVault = useCallback(async (): Promise<EncryptedCredential[]> => {
    try {
      const res = await fetch('/api/credentials', { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to fetch remote credentials');
      return await res.json();
    } catch (e) {
      console.warn('Remote fetch failed, falling back to local only', e);
      return [];
    }
  }, []);

  // Normalize legacy/plain objects into the new Credential union shape
  function normalizeCredential(raw: unknown): Credential {
    const r = raw as Record<string, unknown>;
    const id = typeof r.id === 'string' && r.id ? r.id : crypto.randomUUID();
    const label = typeof r.label === 'string' ? r.label : undefined;
    const tags = Array.isArray(r.tags) ? (r.tags.filter((t): t is string => typeof t === 'string')) : undefined;
    const base = { id, label, tags } as const;

    const t = typeof r.type === 'string' ? r.type : undefined;
    if (t === 'website') {
      return {
        ...base,
        type: 'website',
        url: typeof r.url === 'string' ? r.url : '',
        username: typeof r.username === 'string' ? r.username : '',
        password: typeof r.password === 'string' ? r.password : ''
      };
    }
    if (t === 'api') {
      return {
        ...base,
        type: 'api',
        service: typeof r.service === 'string' ? r.service : '',
        apiKey: typeof r.apiKey === 'string' ? r.apiKey : '',
        description: typeof r.description === 'string' ? r.description : undefined
      };
    }
    if (t === 'ssh') {
      const portRaw = r.port;
      const portNum = typeof portRaw === 'number' ? portRaw : (typeof portRaw === 'string' && portRaw ? Number(portRaw) : undefined);
      return {
        ...base,
        type: 'ssh',
        host: typeof r.host === 'string' ? r.host : '',
        port: Number.isFinite(portNum as number) ? (portNum as number) : undefined,
        username: typeof r.username === 'string' ? r.username : '',
        password: typeof r.password === 'string' ? r.password : '',
        description: typeof r.description === 'string' ? r.description : undefined
      };
    }
    // Legacy data: if it looks like a website credential (url+username+password)
    if (typeof r.url === 'string' && typeof r.username === 'string' && typeof r.password === 'string') {
      return { ...base, type: 'website', url: r.url, username: r.username, password: r.password } as Credential;
    }
    // Fallback to other
    return {
      ...base,
      type: 'other',
      description: typeof r.description === 'string' ? r.description : undefined,
      secret: typeof r.secret === 'string' ? r.secret : undefined
    } as Credential;
  }

  const loadCredentials = useCallback(async (key: CryptoKey) => {
    try {
      // First check remote; if remote empty fallback to local
      const remote = await fetchRemoteVault();
      let encryptedCredentials: EncryptedCredential[] = remote;
      if (!remote.length) {
        const encryptedVault = localStorage.getItem(VAULT_KEY);
        if (encryptedVault) {
            encryptedCredentials = JSON.parse(encryptedVault);
        }
      } else {
        // Store remote copy locally for offline capability
        localStorage.setItem(VAULT_KEY, JSON.stringify(remote));
      }

      const decryptedCredentials: Credential[] = await Promise.all(
        encryptedCredentials.map(async (cred) => {
          const decryptedData = await decryptData(key, cred.iv, cred.data);
          const parsed = JSON.parse(decryptedData);
          return normalizeCredential(parsed);
        })
      );
      setCredentials(decryptedCredentials);
    } catch (error) {
      console.error('Failed to load credentials:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to load credentials. The data might be corrupted.',
      });
      setCredentials([]);
    }
  }, [toast, fetchRemoteVault]);

  const persistCredentials = useCallback(async (key: CryptoKey, creds: Credential[]) => {
    try {
      const encryptedCredentials: EncryptedCredential[] = await Promise.all(
        creds.map(async (cred) => {
          const { iv, encryptedData } = await encryptData(key, JSON.stringify(cred));
          return { id: cred.id, iv, data: encryptedData };
        })
      );
      localStorage.setItem(VAULT_KEY, JSON.stringify(encryptedCredentials));

      // Sync remote (fire and forget sequence: naive full sync currently)
      setIsSyncing(true);
      // Strategy: delete all then reinsert (could optimize later)
      try {
        await fetch('/api/credentials', { method: 'DELETE' });
        await Promise.all(encryptedCredentials.map(ec =>
          fetch('/api/credentials', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(ec)
          })
        ));
      } catch {
        console.warn('Remote sync failed, will retry on next change');
      } finally {
        setIsSyncing(false);
      }
    } catch (error) {
      console.error('Failed to persist credentials:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to save credentials.',
      });
    }
  }, [toast]);

  const setInitialPassword = useCallback(async (password: string) => {
    setIsLoading(true);
    try {
      const salt = generateSalt();
      localStorage.setItem(SALT_KEY, salt);
      const key = await getKeyFromPassword(password, salt);
      const { iv, encryptedData } = await encryptData(key, 'verified');
      localStorage.setItem(VERIFICATION_KEY, JSON.stringify({ iv, encryptedData }));

      // Persist salt + verification to server for cross-device unlock (never store plaintext)
      try {
        await fetch('/api/vault-meta', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ salt, verificationIv: iv, verificationData: encryptedData })
        });
      } catch {
        console.warn('Failed to sync vault meta to server; device will remain local-only until next attempt');
      }

      setMasterKey(key);
      setIsInitialized(true);
      setIsLocked(false);
      setCredentials([]);
      localStorage.setItem(VAULT_KEY, JSON.stringify([]));
      toast({
        title: 'Success',
        description: 'Master password set and vault created.',
      });
    } catch (error) {
      console.error('Failed to set initial password:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not create vault. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const unlock = useCallback(async (password: string) => {
    setIsLoading(true);
    try {
      let salt = localStorage.getItem(SALT_KEY);
      let verificationData = localStorage.getItem(VERIFICATION_KEY);

      // If not initialized locally, attempt to fetch server meta once
      if (!salt || !verificationData) {
        try {
          const res = await fetch('/api/vault-meta', { cache: 'no-store' });
          if (res.ok) {
            const meta = await res.json();
            if (meta && meta.salt && meta.verificationIv && meta.verificationData) {
              salt = meta.salt as string;
              verificationData = JSON.stringify({ iv: meta.verificationIv, encryptedData: meta.verificationData });
              localStorage.setItem(SALT_KEY, salt);
              localStorage.setItem(VERIFICATION_KEY, verificationData);
              setIsInitialized(true);
            }
          }
        } catch {
          // ignore; will fail below if still missing
        }
      }

      if (!salt || !verificationData) {
        throw new Error('Vault is not initialized.');
      }

      const key = await getKeyFromPassword(password, salt);
      const { iv, encryptedData } = JSON.parse(verificationData);

      const verificationText = await decryptData(key, iv, encryptedData);

      if (verificationText !== 'verified') {
        throw new Error('Incorrect password.');
      }

      setMasterKey(key);
      await loadCredentials(key);
      setIsLocked(false);
      toast({
        title: 'Vault unlocked',
        description: 'Welcome back!',
      });
    } catch (error) {
      console.error('Failed to unlock:', error);
      toast({
        variant: 'destructive',
        title: 'Unlock Failed',
        description: 'Incorrect master password. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [loadCredentials, toast]);

  const lock = useCallback(() => {
    setMasterKey(null);
    setCredentials([]);
    setIsLocked(true);
    toast({
      title: 'Vault Locked',
      description: 'Your credentials are now secure.',
    });
  }, [toast]);

  const addCredential = useCallback(async (credentialData: Omit<Credential, 'id'>) => {
    if (!masterKey) return;
    const newCredential = { ...credentialData, id: crypto.randomUUID() } as Credential;
    const newCredentials = [...credentials, newCredential] as Credential[];
    setCredentials(newCredentials);
    await persistCredentials(masterKey, newCredentials);
    toast({ title: 'Success', description: 'Credential added.' });
  }, [credentials, masterKey, persistCredentials, toast]);

  const updateCredential = useCallback(async (updatedCredential: Credential) => {
    if (!masterKey) return;
    const newCredentials = credentials.map((c) =>
      c.id === updatedCredential.id ? updatedCredential : c
    ) as Credential[];
    setCredentials(newCredentials);
    await persistCredentials(masterKey, newCredentials);
    toast({ title: 'Success', description: 'Credential updated.' });
  }, [credentials, masterKey, persistCredentials, toast]);

  const deleteCredential = useCallback(async (id: string) => {
    if (!masterKey) return;
    const newCredentials = credentials.filter((c) => c.id !== id);
    setCredentials(newCredentials);
    await persistCredentials(masterKey, newCredentials);
    toast({ title: 'Success', description: 'Credential deleted.' });
  }, [credentials, masterKey, persistCredentials, toast]);

  return {
    credentials,
    isLocked,
    isInitialized,
    isLoading,
    isSyncing,
    lock,
    unlock,
    setInitialPassword,
    addCredential,
    updateCredential,
    deleteCredential,
  };
};
