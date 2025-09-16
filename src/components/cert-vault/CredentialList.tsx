'use client';

import type { Credential } from '@/lib/types';
import { CredentialItem } from './CredentialItem';
import { ShieldCheck } from 'lucide-react';

interface CredentialListProps {
  credentials: Credential[];
  onUpdateCredential: (data: Credential) => Promise<void>;
  onDeleteCredential: (id: string) => Promise<void>;
}

export function CredentialList({ credentials, onUpdateCredential, onDeleteCredential }: CredentialListProps) {
  if (credentials.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center text-foreground/70 mt-20">
        <ShieldCheck className="h-24 w-24 mb-4 text-primary/50" />
        <h2 className="text-2xl font-semibold">Your vault is empty</h2>
        <p className="mt-2 max-w-sm">Click the plus button to add your first credential and keep it safe.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {credentials.map(credential => (
        <CredentialItem
          key={credential.id}
          credential={credential}
          onUpdate={onUpdateCredential}
          onDelete={onDeleteCredential}
        />
      ))}
    </div>
  );
}
