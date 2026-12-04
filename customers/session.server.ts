import type { RequestEvent } from '@sveltejs/kit';

import { Error401 } from '@zeyolabs/kit/utils/errors';

type SessionLocals = { user?: null | { email: string } };

/** The signed-in customer's email, from the `locals.user` the app's session hook sets. */
export function sessionEmail(event: Pick<RequestEvent, 'locals'>): null | string {
	return (event.locals as SessionLocals).user?.email ?? null;
}

export function requireSessionEmail(event: Pick<RequestEvent, 'locals'>): string {
	const email = sessionEmail(event);
	if (!email) throw Error401('Sign in first');
	return email;
}
