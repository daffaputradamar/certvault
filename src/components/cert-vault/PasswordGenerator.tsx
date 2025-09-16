'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { CopyButton } from './CopyButton';
import { Sparkles, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { generateStrongPassword } from '@/ai/flows/generate-strong-password';

interface PasswordGeneratorProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onPasswordGenerated: (password: string) => void;
}

export function PasswordGenerator({ isOpen, onOpenChange, onPasswordGenerated }: PasswordGeneratorProps) {
  const [length, setLength] = useState(16);
  const [includeNumbers, setIncludeNumbers] = useState(true);
  const [includeSymbols, setIncludeSymbols] = useState(true);
  const [generatedPassword, setGeneratedPassword] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const result = await generateStrongPassword({ length, includeNumbers, includeSymbols });
      if (result.password) {
        setGeneratedPassword(result.password);
      } else {
        throw new Error('AI did not return a password.');
      }
    } catch (error) {
      console.error('Password generation failed:', error);
      toast({
        variant: 'destructive',
        title: 'Generation Failed',
        description: 'Could not generate a password. Please try again.',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUsePassword = () => {
    if (generatedPassword) {
        onPasswordGenerated(generatedPassword);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Strong Password Generator</DialogTitle>
          <DialogDescription>
            Use AI to generate a secure, random password. Customize the options below.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-6 py-4">
          <div className="space-y-2">
            <Label htmlFor="length-slider">Password Length: {length}</Label>
            <Slider
              id="length-slider"
              min={8}
              max={64}
              step={1}
              value={[length]}
              onValueChange={(value) => setLength(value[0])}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="numbers-switch">Include Numbers (e.g. 123)</Label>
            <Switch
              id="numbers-switch"
              checked={includeNumbers}
              onCheckedChange={setIncludeNumbers}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="symbols-switch">Include Symbols (e.g. @$!)</Label>
            <Switch
              id="symbols-switch"
              checked={includeSymbols}
              onCheckedChange={setIncludeSymbols}
            />
          </div>
          
          <Button onClick={handleGenerate} disabled={isGenerating} className="w-full">
            {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
            Generate Password
          </Button>

          {generatedPassword && (
            <div className="space-y-2">
              <Label>Generated Password</Label>
              <div className="flex gap-2">
                <Input readOnly value={generatedPassword} className="font-mono"/>
                <CopyButton textToCopy={generatedPassword} />
              </div>
            </div>
          )}

        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Close</Button>
          <Button onClick={handleUsePassword} disabled={!generatedPassword}>Use this Password</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
