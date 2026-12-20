import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';

import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/** A link, to copy or to scan. */
export function ShareLink({ link, label }: { link: string; label: string }) {
  const [isCopied, setIsCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(link);

    setIsCopied(true);
  };

  return (
    <div className="grid gap-5">
      <QRCodeSVG
        value={link}
        title="QR code"
        size={200}
        fgColor="currentColor"
        className="mx-auto"
      />
      <FormField id="link" label={label} error={null}>
        <Input id="link" readOnly value={link} />
      </FormField>
      <Button
        size="lg"
        onClick={() => {
          void copy();
        }}
      >
        {isCopied ? 'Copié !' : 'Copier le lien'}
      </Button>
    </div>
  );
}
