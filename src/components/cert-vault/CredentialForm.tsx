'use client';

import { useEffect, useState } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Credential } from '@/lib/types';
import { Sparkles, Save } from 'lucide-react';
import { PasswordGenerator } from './PasswordGenerator';

interface CredentialFormProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSave: (data: Credential | Omit<Credential, 'id'>) => Promise<void>;
  credential?: Credential;
}

const credentialSchema = z.object({
  url: z.string().url('Please enter a valid URL'),
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

export function CredentialForm({ isOpen, onOpenChange, onSave, credential }: CredentialFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPasswordGeneratorOpen, setIsPasswordGeneratorOpen] = useState(false);
  
  const form = useForm<z.infer<typeof credentialSchema>>({
    resolver: zodResolver(credentialSchema),
    defaultValues: credential || {
      url: '',
      username: '',
      password: '',
    },
  });

  useEffect(() => {
    if (credential) {
      form.reset(credential);
    } else {
      form.reset({ url: '', username: '', password: '' });
    }
  }, [credential, form, isOpen]);

  const onSubmit = async (values: z.infer<typeof credentialSchema>) => {
    setIsSubmitting(true);
    const dataToSave = credential ? { ...credential, ...values } : values;
    await onSave(dataToSave);
    setIsSubmitting(false);
    onOpenChange(false);
    form.reset();
  };

  const onPasswordGenerated = (password: string) => {
    form.setValue('password', password, { shouldValidate: true });
    setIsPasswordGeneratorOpen(false);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{credential ? 'Edit Credential' : 'Add New Credential'}</DialogTitle>
            <DialogDescription>
              Enter the details for the credential. All information is encrypted locally.
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>URL</FormLabel>
                    <FormControl>
                      <Input placeholder="https://example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Username or Email</FormLabel>
                    <FormControl>
                      <Input placeholder="user@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <div className="flex gap-2">
                        <FormControl>
                        <Input type="password" placeholder="••••••••" {...field} />
                        </FormControl>
                        <Button type="button" variant="outline" onClick={() => setIsPasswordGeneratorOpen(true)}>
                            <Sparkles className="h-4 w-4 mr-2"/>
                            Generate
                        </Button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>
                  <Save className="h-4 w-4 mr-2"/>
                  {isSubmitting ? 'Saving...' : 'Save'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      <PasswordGenerator
        isOpen={isPasswordGeneratorOpen}
        onOpenChange={setIsPasswordGeneratorOpen}
        onPasswordGenerated={onPasswordGenerated}
      />
    </>
  );
}
