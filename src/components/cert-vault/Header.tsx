'use client';

import { Button } from '@/components/ui/button';
import { ShieldCheck, Lock } from 'lucide-react';

interface HeaderProps {
  onLock: () => void;
}

export function Header({ onLock }: HeaderProps) {
  return (
    <header className="flex items-center justify-between p-4 border-b">
      <div className="flex items-center gap-2">
        <ShieldCheck className="w-8 h-8 text-primary" />
        <h1 className="text-2xl font-bold text-foreground font-headline">CertVault</h1>
      </div>
      <Button variant="ghost" size="icon" onClick={onLock} aria-label="Lock Vault">
        <Lock className="w-5 h-5 text-primary" />
      </Button>
    </header>
  );
}
