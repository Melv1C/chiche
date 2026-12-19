import { RadioField } from '@/components/radio-field';

export function VisibilityField({ defaultValue }: { defaultValue?: 'private' | 'public' }) {
  return (
    <RadioField
      name="visibility"
      legend="Qui peut le voir ?"
      options={[
        { value: 'private', label: 'Juste moi' },
        { value: 'public', label: 'Mes amis aussi' },
      ]}
      defaultValue={defaultValue}
    />
  );
}
