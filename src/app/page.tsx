'use client';

import { useState, useEffect } from 'react';
import { useCredentials } from '@/hooks/use-credentials';
import { MasterPasswordForm } from '@/components/cert-vault/MasterPasswordForm';
import { Vault } from '@/components/cert-vault/Vault';
import { ShieldCheck } from 'lucide-react';

export default function Home() {
  const {
    isLocked,
    isInitialized,
    credentials,
    unlock,
    lock,
    setInitialPassword,
    addCredential,
    updateCredential,
    deleteCredential,
    isLoading,
  } = useCredentials();
  
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient || isLoading) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-background">
        <div className="flex flex-col items-center gap-4">
          <ShieldCheck className="h-16 w-16 text-primary animate-pulse" />
          <h1 className="text-2xl font-bold font-headline">CertVault</h1>
          <p className="text-foreground/80">Securing your credentials...</p>
        </div>
      </main>
    );
  }

  if (isLocked) {
    return <MasterPasswordForm isInitialized={isInitialized} onUnlock={unlock} onSetInitialPassword={setInitialPassword} />;
  }

  return (
    <Vault
      credentials={credentials}
      onLock={lock}
      onAddCredential={addCredential}
      onUpdateCredential={updateCredential}
      onDeleteCredential={deleteCredential}
    />
  );
}
