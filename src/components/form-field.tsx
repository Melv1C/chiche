import type { ReactNode } from 'react';

import { Label } from '@/components/ui/label';

/** A label above its input, and the input's error below it. */
export function FormField({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error}
    </div>
  );
}
