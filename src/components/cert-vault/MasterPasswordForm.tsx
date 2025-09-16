'use client';

import { useState } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { ShieldCheck, KeyRound } from 'lucide-react';

interface MasterPasswordFormProps {
  isInitialized: boolean;
  onUnlock: (password: string) => Promise<void>;
  onSetInitialPassword: (password: string) => Promise<void>;
}

const unlockSchema = z.object({
  password: z.string().min(1, 'Password is required'),
});

const setupSchema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

export function MasterPasswordForm({ isInitialized, onUnlock, onSetInitialPassword }: MasterPasswordFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formSchema = isInitialized ? unlockSchema : setupSchema;
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      password: '',
      ...(isInitialized ? {} : { confirmPassword: '' }),
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsSubmitting(true);
    if (isInitialized) {
      await onUnlock(values.password);
    } else {
      await onSetInitialPassword(values.password);
    }
    setIsSubmitting(false);
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 sm:p-24 bg-background">
      <Card className="w-full max-w-md shadow-2xl shadow-primary/10">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <ShieldCheck className="h-16 w-16 text-primary" />
          </div>
          <CardTitle className="text-3xl font-headline">
            {isInitialized ? 'Welcome Back' : 'Setup Your Vault'}
          </CardTitle>
          <CardDescription>
            {isInitialized ? 'Enter your master password to unlock your vault.' : 'Create a strong master password to secure your new vault.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Master Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {!isInitialized && 'confirmPassword' in form.getValues() && (
                <FormField
                  control={form.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Confirm Master Password</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="••••••••" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                <KeyRound className="mr-2 h-4 w-4" />
                {isSubmitting ? 'Processing...' : (isInitialized ? 'Unlock Vault' : 'Create Vault')}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </main>
  );
}
