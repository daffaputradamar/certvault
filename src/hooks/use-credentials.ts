'use client';

import { useState, useEffect, useCallback } from 'react';
import { Credential, EncryptedCredential } from '@/lib/types';
import { encryptData, decryptData, getKeyFromPassword, generateSalt } from '@/lib/crypto';
import { useToast } from '@/hooks/use-toast';

const SALT_KEY = 'certvault-salt';
const VAULT_KEY = 'certvault-data';
const VERIFICATION_KEY = 'certvault-verification';

export const useCredentials = () => {
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [isLocked, setIsLocked] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [masterKey, setMasterKey] = useState<CryptoKey | null>(null);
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

  const loadCredentials = useCallback(async (key: CryptoKey) => {
    try {
      const encryptedVault = localStorage.getItem(VAULT_KEY);
      if (!encryptedVault) {
        setCredentials([]);
        return;
      }
      const encryptedCredentials: EncryptedCredential[] = JSON.parse(encryptedVault);
      const decryptedCredentials: Credential[] = await Promise.all(
        encryptedCredentials.map(async (cred) => {
          const decryptedData = await decryptData(key, cred.iv, cred.data);
          return JSON.parse(decryptedData);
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
  }, [toast]);

  const persistCredentials = useCallback(async (key: CryptoKey, creds: Credential[]) => {
    try {
      const encryptedCredentials: EncryptedCredential[] = await Promise.all(
        creds.map(async (cred) => {
          const { iv, encryptedData } = await encryptData(key, JSON.stringify(cred));
          return { id: cred.id, iv, data: encryptedData };
        })
      );
      localStorage.setItem(VAULT_KEY, JSON.stringify(encryptedCredentials));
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
      const salt = localStorage.getItem(SALT_KEY);
      const verificationData = localStorage.getItem(VERIFICATION_KEY);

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
    const newCredential = { ...credentialData, id: crypto.randomUUID() };
    const newCredentials = [...credentials, newCredential];
    setCredentials(newCredentials);
    await persistCredentials(masterKey, newCredentials);
    toast({ title: 'Success', description: 'Credential added.' });
  }, [credentials, masterKey, persistCredentials, toast]);

  const updateCredential = useCallback(async (updatedCredential: Credential) => {
    if (!masterKey) return;
    const newCredentials = credentials.map((c) =>
      c.id === updatedCredential.id ? updatedCredential : c
    );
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
    lock,
    unlock,
    setInitialPassword,
    addCredential,
    updateCredential,
    deleteCredential,
  };
};
