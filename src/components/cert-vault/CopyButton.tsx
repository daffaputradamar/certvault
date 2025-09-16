'use client';

import { useState } from 'react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Check, Copy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface CopyButtonProps extends ButtonProps {
  textToCopy: string;
  tooltipText?: string;
}

export function CopyButton({ textToCopy, className, tooltipText = 'Copy', ...props }: CopyButtonProps) {
  const [hasCopied, setHasCopied] = useState(false);
  const { toast } = useToast();

  const handleCopy = () => {
    navigator.clipboard.writeText(textToCopy);
    setHasCopied(true);
    toast({
      title: 'Copied to clipboard!',
    });
    setTimeout(() => {
      setHasCopied(false);
    }, 2000);
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleCopy}
      className={cn('h-7 w-7 text-primary hover:text-primary hover:bg-primary/10', className)}
      {...props}
    >
      <span className="sr-only">{tooltipText}</span>
      {hasCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
    </Button>
  );
}
