/** Where a visitor lands once signed in: the invitation they came from, or the home page. */
export const landingPath = (invitation: string | undefined) =>
  invitation ? `/invitation/${invitation}` : '/';
