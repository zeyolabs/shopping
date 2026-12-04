import { describe, expect, it } from 'vitest';

import { requireSessionEmail, sessionEmail } from './session.server';

const event = (user: unknown) => ({ locals: { user } }) as never;

describe('session email', () => {
	it('reads the signed-in customer from locals.user', () => {
		expect(sessionEmail(event({ email: 'ada@example.com' }))).toBe('ada@example.com');
		expect(requireSessionEmail(event({ email: 'ada@example.com' }))).toBe('ada@example.com');
	});

	it('is null signed out, and requiring it is a 401', () => {
		expect(sessionEmail(event(null))).toBeNull();
		expect(sessionEmail({ locals: {} } as never)).toBeNull();
		expect(() => requireSessionEmail(event(null))).toThrow('Sign in first');
	});
});
