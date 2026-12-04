import { getRequestEvent } from '$app/server';
import { Remote } from '@zeyolabs/kit/server/remote-functions';

import { shopping } from '../config';
import { CustomerService } from './service.server';
import { requireSessionEmail } from './session.server';

/**
 * The signed-in customer's orders (by the email they signed in with). Needs the app's session hook
 * to set `locals.user`; signed out it is a 401.
 */
export const getMyOrders = Remote.Query(async () => {
	const email = requireSessionEmail(getRequestEvent());
	const service = new CustomerService(shopping().db());
	return {
		email,
		orders: await service.orders(email),
	};
});
