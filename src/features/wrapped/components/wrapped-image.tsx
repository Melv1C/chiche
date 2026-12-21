import { useEffect, useState } from 'react';

import { Failure } from '@/components/failure';
import { Button } from '@/components/ui/button';
import type { fetchWrapped } from '@/features/wrapped/actions/wrapped';
import { drawImage } from '@/features/wrapped/lib/draw-image';
import { wrappedTexts } from '@/features/wrapped/lib/labels';

type Wrapped = NonNullable<Awaited<ReturnType<typeof fetchWrapped>>['toShare']>;

/** The image of a wrapped, to share, or to save on a device that cannot share a file. The complete one is only to save. */
export function WrappedImage({
  wrapped,
  isComplete = false,
}: {
  wrapped: Wrapped;
  isComplete?: boolean;
}) {
  const [file, setFile] = useState<File>();
  const [url, setUrl] = useState<string>();
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    const draw = async () => {
      try {
        const drawn = await drawImage(wrappedTexts(wrapped, isComplete));

        const response = await fetch(drawn);

        const name = `chiche-${wrapped.month.slice(0, 7)}${isComplete ? '-complet' : ''}.png`;

        setFile(new File([await response.blob()], name, { type: 'image/png' }));

        setUrl(drawn);
      } catch {
        setHasFailed(true);
      }
    };

    void draw();
  }, [wrapped, isComplete]);

  const share = async (files: File[]) => {
    setHasFailed(false);

    try {
      await navigator.share({ files });
    } catch (error) {
      setHasFailed(!(error instanceof DOMException && error.name === 'AbortError'));
    }
  };

  return (
    <>
      <div className="aspect-4/5 overflow-hidden rounded-xl border">
        {url && (
          <img src={url} alt={wrappedTexts(wrapped, isComplete).alt} width={1080} height={1350} />
        )}
      </div>
      {hasFailed && <Failure />}
      {file && isComplete && (
        <SaveButton file={file} url={url}>
          Enregistrer
        </SaveButton>
      )}
      {file && !isComplete && <ShareButton file={file} url={url} onShare={share} />}
    </>
  );
}

function ShareButton({
  file,
  url,
  onShare,
}: {
  file: File;
  url?: string;
  onShare: (files: File[]) => Promise<void>;
}) {
  const canShare = 'canShare' in navigator && navigator.canShare({ files: [file] });

  return canShare ? (
    <Button
      size="lg"
      onClick={() => {
        void onShare([file]);
      }}
    >
      Partager
    </Button>
  ) : (
    <SaveButton file={file} url={url}>
      Enregistrer l’image
    </SaveButton>
  );
}

function SaveButton({ file, url, children }: { file: File; url?: string; children: string }) {
  return (
    <Button asChild size="lg">
      <a href={url} download={file.name}>
        {children}
      </a>
    </Button>
  );
}
