import { FormField } from '@/components/form-field';
import { Input } from '@/components/ui/input';

export function EmailField({
  error,
  ...props
}: React.ComponentProps<typeof Input> & { id: string; error: React.ReactNode }) {
  return (
    <FormField id={props.id} label="E-mail" error={error}>
      <Input
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        {...props}
      />
    </FormField>
  );
}
