import { RadioField } from '@/components/radio-field';

export function MembershipField() {
  return (
    <RadioField
      name="membership"
      legend="Avec qui ?"
      options={[
        { value: 'solo', label: 'Seul' },
        { value: 'group', label: 'En groupe' },
      ]}
    />
  );
}
