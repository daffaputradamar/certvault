'use client';

import { useState } from 'react';
import type { Credential } from '@/lib/types';
import { Header } from './Header';
import { CredentialList } from './CredentialList';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { CredentialForm } from './CredentialForm';

interface VaultProps {
  credentials: Credential[];
  onLock: () => void;
  onAddCredential: (data: Omit<Credential, 'id'>) => Promise<void>;
  onUpdateCredential: (data: Credential) => Promise<void>;
  onDeleteCredential: (id: string) => Promise<void>;
}

export function Vault({ credentials, onLock, onAddCredential, onUpdateCredential, onDeleteCredential }: VaultProps) {
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header onLock={onLock} />
      <main className="p-4 sm:p-6 lg:p-8">
        <CredentialList 
          credentials={credentials} 
          onUpdateCredential={onUpdateCredential}
          onDeleteCredential={onDeleteCredential}
        />
      </main>
      <Button
        className="fixed bottom-8 right-8 h-16 w-16 rounded-full shadow-lg shadow-primary/20"
        onClick={() => setIsAddFormOpen(true)}
        aria-label="Add new credential"
      >
        <Plus className="h-8 w-8" />
      </Button>
      <CredentialForm 
        isOpen={isAddFormOpen}
        onOpenChange={setIsAddFormOpen}
        onSave={onAddCredential}
      />
    </div>
  );
}
