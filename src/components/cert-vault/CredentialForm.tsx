'use client';

import { useEffect, useState } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Credential, CredentialType } from '@/lib/types';
import { Sparkles, Save } from 'lucide-react';
import { PasswordGenerator } from './PasswordGenerator';

interface CredentialFormProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSave: (data: Credential | Omit<Credential, 'id'>) => Promise<void>;
  credential?: Credential;
}

// Discriminated union form schema for all credential types

const websiteSchema = z.object({
  type: z.literal('website'),
  label: z.string().optional(),
  tagsStr: z.string().optional(),
  url: z.string().url('Please enter a valid URL'),
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

const apiSchema = z.object({
  type: z.literal('api'),
  label: z.string().optional(),
  tagsStr: z.string().optional(),
  service: z.string().min(1, 'Service name is required'),
  apiKey: z.string().min(1, 'API key is required'),
  description: z.string().optional(),
});

const sshSchema = z.object({
  type: z.literal('ssh'),
  label: z.string().optional(),
  tagsStr: z.string().optional(),
  host: z.string().min(1, 'Host/IP is required'),
  port: z.coerce.number().int().positive().max(65535).optional(),
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
  description: z.string().optional(),
});

const otherSchema = z.object({
  type: z.literal('other'),
  label: z.string().optional(),
  tagsStr: z.string().optional(),
  description: z.string().optional(),
  secret: z.string().optional(),
});

const credentialSchema = z.discriminatedUnion('type', [websiteSchema, apiSchema, sshSchema, otherSchema]);

export function CredentialForm({ isOpen, onOpenChange, onSave, credential }: CredentialFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPasswordGeneratorOpen, setIsPasswordGeneratorOpen] = useState(false);
  
  type FormValues = z.infer<typeof credentialSchema>;

  const form = useForm<FormValues>({
    resolver: zodResolver(credentialSchema),
    defaultValues: (() => {
      if (credential) {
        const base = { label: credential.label, tagsStr: (credential.tags ?? []).join(', ') };
        switch (credential.type) {
          case 'website':
            return { type: 'website', ...base, url: credential.url, username: credential.username, password: credential.password } satisfies FormValues;
          case 'api':
            return { type: 'api', ...base, service: credential.service, apiKey: credential.apiKey, description: credential.description } satisfies FormValues;
          case 'ssh':
            return { type: 'ssh', ...base, host: credential.host, port: credential.port, username: credential.username, password: credential.password, description: credential.description } satisfies FormValues;
          case 'other':
            return { type: 'other', ...base, description: credential.description, secret: credential.secret } satisfies FormValues;
        }
      }
      return { type: 'website', label: '', tagsStr: '', url: '', username: '', password: '' } satisfies FormValues;
    })(),
  });

  useEffect(() => {
    if (credential) {
      const base = { label: credential.label, tagsStr: (credential.tags ?? []).join(', ') };
      switch (credential.type) {
        case 'website':
          form.reset({ type: 'website', ...base, url: credential.url, username: credential.username, password: credential.password });
          break;
        case 'api':
          form.reset({ type: 'api', ...base, service: credential.service, apiKey: credential.apiKey, description: credential.description });
          break;
        case 'ssh':
          form.reset({ type: 'ssh', ...base, host: credential.host, port: credential.port, username: credential.username, password: credential.password, description: credential.description });
          break;
        case 'other':
          form.reset({ type: 'other', ...base, description: credential.description, secret: credential.secret });
          break;
      }
    } else {
      form.reset({ type: 'website', label: '', tagsStr: '', url: '', username: '', password: '' });
    }
  }, [credential, form, isOpen]);

  const onSubmit = async (values: z.infer<typeof credentialSchema>) => {
    setIsSubmitting(true);
    const tags = values.tagsStr ? values.tagsStr.split(',').map((t) => t.trim()).filter(Boolean) : [];
    let dataToSave: Credential | Omit<Credential, 'id'>;
    switch (values.type) {
      case 'website':
        dataToSave = credential
          ? { id: credential.id, type: 'website', label: values.label, tags, url: values.url, username: values.username, password: values.password }
          : { type: 'website', label: values.label, tags, url: values.url, username: values.username, password: values.password };
        break;
      case 'api':
        dataToSave = credential
          ? { id: credential.id, type: 'api', label: values.label, tags, service: values.service, apiKey: values.apiKey, description: values.description }
          : { type: 'api', label: values.label, tags, service: values.service, apiKey: values.apiKey, description: values.description };
        break;
      case 'ssh':
        dataToSave = credential
          ? { id: credential.id, type: 'ssh', label: values.label, tags, host: values.host, port: values.port, username: values.username, password: values.password, description: values.description }
          : { type: 'ssh', label: values.label, tags, host: values.host, port: values.port, username: values.username, password: values.password, description: values.description };
        break;
      case 'other':
        dataToSave = credential
          ? { id: credential.id, type: 'other', label: values.label, tags, description: values.description, secret: values.secret }
          : { type: 'other', label: values.label, tags, description: values.description, secret: values.secret };
        break;
    }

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
            <div className="max-h-[70vh] overflow-auto pr-2">{/* scrollable area for long forms */}
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              {/* Type selector */}
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <FormControl>
                      <select className="w-full border rounded px-3 py-2 bg-background" {...field}>
                        <option value="website">Website credential</option>
                        <option value="api">API key</option>
                        <option value="ssh">SSH</option>
                        <option value="other">Other</option>
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Label */}
              <FormField
                control={form.control}
                name="label"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Label (optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Work GitHub" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Tags */}
              <FormField
                control={form.control}
                name="tagsStr"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tags (comma separated)</FormLabel>
                    <FormControl>
                      <Input placeholder="github, personal, api" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="type"
                render={({ field }) => {
                  const type = field.value as CredentialType;
                  return (
                    <>
                      {type === 'website' && (
                        <>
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
                        </>
                      )}

                      {type === 'api' && (
                        <>
                          <FormField
                            control={form.control}
                            name="service"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Service</FormLabel>
                                <FormControl>
                                  <Input placeholder="e.g., GitHub, Gemini" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="apiKey"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>API Key</FormLabel>
                                <FormControl>
                                  <Input placeholder="••••••••" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Description (optional)</FormLabel>
                                <FormControl>
                                  <Input placeholder="Notes" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </>
                      )}

                      {type === 'ssh' && (
                        <>
                          <FormField
                            control={form.control}
                            name="host"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Host / IP</FormLabel>
                                <FormControl>
                                  <Input placeholder="192.168.1.2" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="port"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Port (optional)</FormLabel>
                                <FormControl>
                                  <Input type="number" placeholder="22" {...field} />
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
                                <FormLabel>Username</FormLabel>
                                <FormControl>
                                  <Input placeholder="root" {...field} />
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
                          <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Description (optional)</FormLabel>
                                <FormControl>
                                  <Input placeholder="Notes" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </>
                      )}

                      {type === 'other' && (
                        <>
                          <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Description (optional)</FormLabel>
                                <FormControl>
                                  <Input placeholder="Notes" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="secret"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Secret (optional)</FormLabel>
                                <FormControl>
                                  <Input placeholder="••••••••" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </>
                      )}
                    </>
                  );
                }}
              />
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>
                  <Save className="h-4 w-4 mr-2"/>
                  {isSubmitting ? 'Saving...' : 'Save'}
                </Button>
              </DialogFooter>
              </form>
            </div>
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
