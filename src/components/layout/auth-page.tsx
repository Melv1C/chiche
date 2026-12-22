import type { ReactNode } from 'react';

/** The shell of the signed-out pages: the mascot, a title, a form and the way to the other forms. */
export function AuthPage({
  title,
  children,
  footer,
  bottom,
}: {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  bottom?: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-6 px-6 py-10">
      <img src="/chiche.svg" alt="" width={120} height={126} className="mx-auto" />
      <h1 className="text-center text-4xl leading-none font-display">{title}</h1>
      {children}
      <p className="text-center text-sm text-muted-foreground">{footer}</p>
      {bottom}
    </main>
  );
}
