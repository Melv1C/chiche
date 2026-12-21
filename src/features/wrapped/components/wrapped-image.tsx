import { useEffect, useState } from 'react';

import { Failure } from '@/components/failure';
import { Button } from '@/components/ui/button';
import type { fetchWrapped } from '@/features/wrapped/actions/wrapped';
import { drawImage } from '@/features/wrapped/lib/draw-image';
import { wrappedTexts } from '@/features/wrapped/lib/labels';

type Wrapped = Awaited<ReturnType<typeof fetchWrapped>>;

/** The image of a wrapped, to share, or to save on a device that cannot share a file. */
export function WrappedImage({ wrapped }: { wrapped: Wrapped }) {
  const [file, setFile] = useState<File>();
  const [url, setUrl] = useState<string>();
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    const draw = async () => {
      try {
        const drawn = await drawImage(wrappedTexts(wrapped));

        const response = await fetch(drawn);

        const name = `chiche-${wrapped.month.slice(0, 7)}.png`;

        setFile(new File([await response.blob()], name, { type: 'image/png' }));

        setUrl(drawn);
      } catch {
        setHasFailed(true);
      }
    };

    void draw();
  }, [wrapped]);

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
        {url && <img src={url} alt={wrappedTexts(wrapped).alt} width={1080} height={1350} />}
      </div>
      {hasFailed && <Failure />}
      {file && <ShareButton file={file} url={url} onShare={share} />}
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
    <Button asChild size="lg">
      <a href={url} download={file.name}>
        Enregistrer l’image
      </a>
    </Button>
  );
}
