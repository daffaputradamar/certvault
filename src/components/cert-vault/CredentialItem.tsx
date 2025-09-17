'use client';

import { useState } from 'react';
import type { Credential } from '@/lib/types';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Globe, User, Eye, EyeOff, Edit, Trash2 } from 'lucide-react';
import { CopyButton } from './CopyButton';
import { CredentialForm } from './CredentialForm';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

interface CredentialItemProps {
  credential: Credential;
  onUpdate: (data: Credential) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function CredentialItem({ credential, onUpdate, onDelete }: CredentialItemProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [isEditFormOpen, setIsEditFormOpen] = useState(false);

  return (
    <>
      <Card className="flex flex-col">
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
      <div className="flex items-center gap-2 overflow-hidden">
        <Globe className="h-5 w-5 text-primary flex-shrink-0" />
        <CardTitle
          className="truncate text-lg"
          title={credential.label || (credential.type === 'website' ? credential.url : credential.type === 'api' ? credential.service : credential.type === 'ssh' ? credential.host : 'Credential')}>
          {credential.label || (credential.type === 'website' ? credential.url : credential.type === 'api' ? credential.service : credential.type === 'ssh' ? credential.host : 'Credential')}
        </CardTitle>
      </div>
          </div>
        </CardHeader>
        <CardContent className="flex-grow space-y-4">
          {/* Fields vary by type; render common details */}
          {credential.type === 'website' && (
            <>
              <div className="flex items-center gap-2">
                <User className="h-5 w-5 text-accent flex-shrink-0" />
                <div className="flex-grow flex items-center justify-between">
                  <p className="truncate font-mono text-sm">{credential.username}</p>
                  <CopyButton textToCopy={credential.username} tooltipText="Copy username" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="h-7 w-7 text-accent hover:text-accent hover:bg-accent/10" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </Button>
                <div className="flex-grow flex items-center justify-between">
                  <p className="truncate font-mono text-sm">
                    {showPassword ? credential.password : '••••••••••••'}
                  </p>
                  <CopyButton textToCopy={credential.password} tooltipText="Copy password" />
                </div>
              </div>
            </>
          )}

          {credential.type === 'api' && (
            <>
              <div className="flex items-center justify-between">
                <p className="truncate font-mono text-sm">{credential.service}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="h-7 w-7 text-accent hover:text-accent hover:bg-accent/10" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </Button>
                <div className="flex-grow flex items-center justify-between">
                  <p className="truncate font-mono text-sm">{showPassword ? credential.apiKey : '••••••••••••'}</p>
                  <CopyButton textToCopy={credential.apiKey} tooltipText="Copy API key" />
                </div>
              </div>
            </>
          )}

          {credential.type === 'ssh' && (
            <>
              <div className="flex items-center justify-between">
                <p className="truncate font-mono text-sm">{credential.host}:{credential.port || 22}</p>
              </div>
              <div className="flex items-center gap-2">
                <User className="h-5 w-5 text-accent flex-shrink-0" />
                <div className="flex-grow flex items-center justify-between">
                  <p className="truncate font-mono text-sm">{credential.username}</p>
                  <CopyButton textToCopy={credential.username} tooltipText="Copy username" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="h-7 w-7 text-accent hover:text-accent hover:bg-accent/10" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </Button>
                <div className="flex-grow flex items-center justify-between">
                  <p className="truncate font-mono text-sm">{showPassword ? credential.password : '••••••••••••'}</p>
                  <CopyButton textToCopy={credential.password} tooltipText="Copy password" />
                </div>
              </div>
            </>
          )}

          {Array.isArray(credential.tags) && credential.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-2">
              {credential.tags.map((t) => (
                <span key={t} className="text-xs bg-muted px-2 py-0.5 rounded">{t}</span>
              ))}
            </div>
          )}
        </CardContent>
        <CardFooter className="justify-end gap-2">
           <Button variant="outline" size="icon" onClick={() => setIsEditFormOpen(true)}>
            <Edit className="h-4 w-4" />
            <span className="sr-only">Edit</span>
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="icon">
                <Trash2 className="h-4 w-4" />
                <span className="sr-only">Delete</span>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete this credential.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => onDelete(credential.id)}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardFooter>
      </Card>
      <CredentialForm
        isOpen={isEditFormOpen}
        onOpenChange={setIsEditFormOpen}
        onSave={(data) => onUpdate(data as Credential)}
        credential={credential}
      />
    </>
  );
}
