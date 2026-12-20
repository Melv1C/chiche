import { RadioField } from '@/components/radio-field';

export function VisibilityField({
  defaultValue,
  isGroup = false,
}: {
  defaultValue?: 'private' | 'public';
  isGroup?: boolean;
}) {
  return (
    <RadioField
      name="visibility"
      legend="Qui peut le voir ?"
      options={[
        { value: 'private', label: isGroup ? 'Juste le groupe' : 'Juste moi' },
        { value: 'public', label: 'Mes amis aussi' },
      ]}
      defaultValue={defaultValue}
    />
  );
}
