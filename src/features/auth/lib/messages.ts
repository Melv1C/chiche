export const UNEXPECTED_ERROR = 'Ça n’a pas marché. Réessaie dans un instant.';

/** Shown once a confirmation link went to `email`: on sign-up, or on a refused sign-in. */
export const confirmationSent = (email: string) =>
  `On a envoyé un lien de confirmation à ${email}. Ouvre-le pour activer ton compte.`;
