<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Badge from '@zeyolabs/ui/badge/Badge.svelte';
	import Boundary from '@zeyolabs/ui/boundary/Boundary.svelte';
	import { Checkbox, Field, Form, Input, isLoading, Select } from '@zeyolabs/ui/form';
	import Button from '@zeyolabs/ui/form/Button.svelte';
	import Head from '@zeyolabs/ui/head/Head.svelte';
	import Cluster from '@zeyolabs/ui/layout/Cluster.svelte';
	import Grid from '@zeyolabs/ui/layout/Grid.svelte';
	import Span from '@zeyolabs/ui/text/Span.svelte';
	import Text from '@zeyolabs/ui/text/Text.svelte';
	import Title from '@zeyolabs/ui/text/Title.svelte';
	import { toast } from 'svelte-sonner';

	import { shopContext } from '../../context';
	import { PACKAGE_FORMATS } from '../../db/schema';
	import { Orders } from '../../orders/library';
	import { ErrorMessage } from '../../utils/errors';
	import { FormInput } from '../../utils/form-input';
	import { Images } from '../../utils/images';
	import { Money } from '../../utils/money';
	import {
		createOrderLabel,
		detailsForm,
		getClickAndDropPreflight,
		getOrder,
		getShippingServices,
		parcelForm,
		refundForm,
		shipForm,
		updateOrderForm,
		useSuggestedFormat,
	} from '../admin.remote';
	import { Packing } from '../library';
	import {
		OrderDetailsSchema,
		OrderStepSchema,
		ParcelSchema,
		RefundSchema,
		ShipSchema,
	} from '../schema';

	const context = shopContext();
	const d = detailsForm.fields;
	const number = $derived(page.params.number ?? '');

	let printing = $state(false);

	/**
	 * Saves the order in Click & Drop, then opens it in a new tab: the label PDF when Royal Mail serves
	 * it, otherwise Click & Drop itself to buy and print the label. The tab opens before the request
	 * so the browser treats it as a click and does not block it.
	 */
	async function sendToClickAndDrop(orderNumber: string) {
		printing = true;
		const tab = window.open('about:blank', '_blank');
		try {
			const { pdf } = await createOrderLabel(orderNumber);
			const url = pdf
				? resolve('/orders/[number]/label', { number: orderNumber })
				: 'https://business.parcel.royalmail.com/';
			if (tab) tab.location.href = url;
			else window.open(url, '_blank');
		} catch (error) {
			tab?.close();
			toast.error(ErrorMessage.from(error, 'Could not send the order to Click & Drop.'));
		} finally {
			printing = false;
		}
	}

	async function useSuggestion(orderNumber: string) {
		try {
			await useSuggestedFormat(orderNumber);
		} catch (error) {
			toast.error(ErrorMessage.from(error, 'Could not change the package format.'));
		}
	}

	const date = new Intl.DateTimeFormat('en-GB', {
		dateStyle: 'medium',
		timeStyle: 'short',
		timeZone: 'Europe/London',
	});
</script>

<Head title={number} />

<Text><a href={resolve('/orders')}>← Orders</a></Text>

<Boundary message="Could not load this order." statusMessages={{ 404: 'Order not found.' }}>
	{let order = $derived(await getOrder(number))}
	<Cluster class="mt-4" gap="sm">
		<Title level={1} size="md">{order.number}</Title>
		<Badge
			color={order.status === 'paid'
				? 'warning'
				: order.status === 'shipped'
					? 'success'
					: 'neutral'}
		>
			{order.status === 'paid' ? 'To ship' : order.status}
		</Badge>
	</Cluster>
	<Text class="mt-1" color="secondary">
		Placed {date.format(order.createdAt)}{order.paidAt
			? ` · paid ${date.format(order.paidAt)}`
			: ''}
	</Text>

	<Grid class="mt-6" columns={2} gap="md" stack>
		<section class="rounded-xl border border-[var(--bd)] bg-white p-5">
			<Title level={2} size="sm">Ship to</Title>
			<address class="mt-2 not-italic select-all">
				{order.address.name}<br />
				{order.address.line1}<br />
				{#if order.address.line2}{order.address.line2}<br />{/if}
				{order.address.city}<br />
				{order.address.postcode}<br />
				{order.address.country}
			</address>
			<Text class="mt-3">
				<a href="mailto:{order.email}">{order.email}</a>{order.address.phone
					? ` · ${order.address.phone}`
					: ''}
			</Text>
			<Text class="mt-3" color="secondary">
				Service: {order.shippingService ?? 'n/a'}
				{#if order.royalMailOrderId}· Click &amp; Drop order {order.royalMailOrderId}{/if}
			</Text>
		</section>

		<section class="rounded-xl border border-[var(--bd)] bg-white p-5">
			<Title level={2} size="sm">Items</Title>
			<ul class="mt-2 divide-y divide-[var(--bd)]">
				{#each order.items as item (`${item.kind}-${item.id}`)}
					<li class="py-2">
						<Cluster gap="sm" nowrap>
							{#if item.cover}
								<img
									class="size-14 shrink-0 rounded-md object-cover"
									alt={item.cover.alt || item.name}
									src={Images.url(context.imageBaseUrl, item.cover.src)}
								/>
							{:else}
								<div class="size-14 shrink-0 rounded-md bg-[var(--bd)]"></div>
							{/if}
							<Cluster class="grow" gap="sm" justify="between" nowrap>
								<Span>{item.name} <Span color="secondary">× {item.quantity}</Span></Span>
								<Span>{Money.format(item.quantity * item.unitPricePence)}</Span>
							</Cluster>
						</Cluster>
						{#if item.parts.length > 0}
							<ul class="mt-1 ml-[4.5rem] list-disc pl-4">
								{#each item.parts as part (part.id)}
									<li><Span color="secondary" size="sm">{part.name} × {part.quantity}</Span></li>
								{/each}
							</ul>
						{/if}
					</li>
				{/each}
			</ul>
			<dl class="mt-3 space-y-1">
				<div class="flex justify-between">
					<dt><Span size="sm">Subtotal</Span></dt>
					<dd><Span size="sm">{Money.format(order.subtotalPence)}</Span></dd>
				</div>
				{#if order.discountPence > 0}
					<div class="flex justify-between">
						<dt><Span size="sm">Discount</Span></dt>
						<dd><Span size="sm">-{Money.format(order.discountPence)}</Span></dd>
					</div>
				{/if}
				<div class="flex justify-between">
					<dt><Span size="sm">Delivery</Span></dt>
					<dd>
						<Span size="sm"
							>{order.shippingPence === 0 ? 'Free' : Money.format(order.shippingPence)}</Span
						>
					</dd>
				</div>
				<div class="flex justify-between">
					<dt><Span bold size="sm">Total</Span></dt>
					<dd><Span bold size="sm">{Money.format(order.totalPence)}</Span></dd>
				</div>
				{#if order.refundedPence > 0}
					<div class="flex justify-between">
						<dt><Span size="sm">Refunded</Span></dt>
						<dd><Span size="sm">-{Money.format(order.refundedPence)}</Span></dd>
					</div>
				{/if}
			</dl>
		</section>
	</Grid>

	{#if order.status === 'paid'}
		{let stage = $derived(Packing.stage(order))}
		<section class="mt-6 max-w-xl rounded-xl border border-[var(--bd)] bg-white p-5">
			<Cluster gap="sm">
				<Title level={2} size="sm">Packing</Title>
				<Badge color={Packing.STAGE_COLORS[stage]}>{Packing.STAGE_LABELS[stage]}</Badge>
			</Cluster>
			<Text class="mt-1" color="secondary">
				{#if order.heldAt}On hold since {date.format(order.heldAt)}.{/if}
				{#if order.packingStartedAt}Packing started {date.format(order.packingStartedAt)}.{/if}
				{#if order.packedAt}Packed {date.format(order.packedAt)}.{/if}
				{#if order.labelCreatedAt}Label created {date.format(order.labelCreatedAt)}.{/if}
			</Text>
			{let preflight = $derived(await getClickAndDropPreflight(order.number))}
			{#if stage !== 'held' && stage !== 'new' && stage !== 'packing'}
				<div class="mt-4">
					{#if preflight.alreadySent}
						<Text>This order is already in Click &amp; Drop.</Text>
					{:else}
						<Cluster gap="xs">
							<Text>
								{#if preflight.serviceName || preflight.serviceCode}
									Will be sent as <Span bold>{preflight.serviceName ?? preflight.serviceCode}</Span>
									{#if preflight.serviceName && preflight.serviceCode}({preflight.serviceCode}){/if}
								{:else}
									Click &amp; Drop will choose the service
								{/if}
								· <Span bold>{Packing.FORMAT_LABELS[preflight.format]}</Span>
								· <Span bold>{preflight.weightGrams} g</Span>{preflight.weightIsEstimate
									? ' (estimated)'
									: ''}
							</Text>
							<Badge color={preflight.check.ok ? 'success' : 'error'}>
								{preflight.check.ok ? 'Accepted' : 'Not accepted'}
							</Badge>
						</Cluster>
						{#if !preflight.check.ok}
							{let rejected = preflight.check}
							<Text class="mt-1" color="error">{rejected.reason}</Text>
							{#if rejected.suggestion}
								<Button
									class="mt-2"
									onclick={() => useSuggestion(order.number)}
									variant="secondary"
								>
									Use {Packing.FORMAT_LABELS[rejected.suggestion]}
								</Button>
							{/if}
						{/if}
					{/if}
				</div>
			{/if}
			<Form
				class="mt-4"
				form={updateOrderForm}
				hidden={{ number: order.number }}
				schema={OrderStepSchema}
			>
				<Cluster gap="xs">
					{#if stage === 'new'}
						<Button
							{...updateOrderForm.fields.step.as('submit', 'start')}
							loading={isLoading(updateOrderForm)}>Start packing</Button
						>
					{:else if stage === 'packing'}
						<Button
							{...updateOrderForm.fields.step.as('submit', 'pack')}
							loading={isLoading(updateOrderForm)}
							variant="secondary"
						>
							Mark packed
						</Button>
					{:else if stage === 'packed' || stage === 'label'}
						<Button
							disabled={printing || (!preflight.alreadySent && !preflight.check.ok)}
							onclick={() => sendToClickAndDrop(order.number)}
						>
							{order.labelCreatedAt ? 'Open in Click & Drop' : 'Send to Click & Drop'}
						</Button>
					{/if}
					{#if stage === 'held'}
						<Button
							{...updateOrderForm.fields.step.as('submit', 'release')}
							loading={isLoading(updateOrderForm)}
							variant="secondary"
						>
							Release hold
						</Button>
					{:else if stage !== 'label'}
						<Button
							{...updateOrderForm.fields.step.as('submit', 'hold')}
							loading={isLoading(updateOrderForm)}
							variant="secondary"
						>
							Put on hold
						</Button>
					{/if}
				</Cluster>
			</Form>

			<Text class="mt-3" color="secondary">
				Sending to Click & Drop saves the parcel details there, marks the order packed and opens
				Click & Drop in a new tab to buy and print the label.
				{#if order.labelCreatedAt}It is already in Click & Drop, so later parcel changes will not
					change it.{/if}
			</Text>

			<Title class="mt-6" level={3} size="sm">Parcel</Title>
			<Text class="mt-1" color="secondary">
				{order.weightGrams === null
					? `Estimated ${order.estimatedWeightGrams} g from the items. Weigh the parcel and correct it.`
					: 'Weight and format go on the Royal Mail label.'}
			</Text>
			{#key order.packageFormat}
				<Form
					class="mt-3 grid gap-4"
					defaults={{
						format: order.packageFormat,
						weightGrams: order.weightGrams ?? (order.estimatedWeightGrams || undefined),
					}}
					form={parcelForm}
					hidden={{ number: order.number }}
					reset={false}
					schema={ParcelSchema}
				>
					<Field field={parcelForm.fields.weightGrams} label="Weight (g)">
						{#snippet children(field)}<Input
								inputmode="numeric"
								{...field.as('number')}
							/>{/snippet}
					</Field>
					<Field field={parcelForm.fields.format}>
						{#snippet children(field)}
							<Select
								{...field.as('select')}
								getLabel={(f) => Packing.FORMAT_LABELS[f]}
								items={PACKAGE_FORMATS}
								placeholder="Package format"
							/>
						{/snippet}
					</Field>
					<div>
						<Button loading={isLoading(parcelForm)} type="submit">Save parcel</Button>
					</div>
				</Form>
			{/key}
		</section>
	{/if}

	{#if order.status === 'paid' || order.status === 'shipped'}
		{let services = $derived(await getShippingServices())}
		<section class="mt-6 max-w-xl rounded-xl border border-[var(--bd)] bg-white p-5">
			<details>
				<summary class="cursor-pointer"><Span bold>Edit contact, address and postage</Span></summary
				>
				<Text class="mt-2" color="secondary">
					For fixing a typo or a customer's request. If you change the country, check the postage
					service still fits. {#if order.status === 'paid' && order.labelCreatedAt}The label is
						already in Click & Drop, so after a change you need to send it again.{/if}
				</Text>
				<Form
					class="mt-4 grid gap-4"
					defaults={{
						city: order.address.city,
						country: order.address.country,
						email: order.email,
						line1: order.address.line1,
						line2: order.address.line2 ?? '',
						name: order.address.name,
						phone: order.address.phone ?? '',
						postcode: order.address.postcode,
						shippingService: order.shippingService ?? '',
						trackingNumber: order.trackingNumber ?? '',
					}}
					form={detailsForm}
					hidden={{ number: order.number }}
					reset={false}
					schema={OrderDetailsSchema}
				>
					<Field field={d.name} label="Name">
						{#snippet children(field)}<Input {...field.as('text')} />{/snippet}
					</Field>
					<Field field={d.email} label="Email">
						{#snippet children(field)}<Input inputmode="email" {...field.as('text')} />{/snippet}
					</Field>
					<Field field={d.phone} label="Phone" optional>
						{#snippet children(field)}<Input inputmode="tel" {...field.as('text')} />{/snippet}
					</Field>
					<Field field={d.line1} label="Address line 1">
						{#snippet children(field)}<Input {...field.as('text')} />{/snippet}
					</Field>
					<Field field={d.line2} label="Address line 2" optional>
						{#snippet children(field)}<Input {...field.as('text')} />{/snippet}
					</Field>
					<Field field={d.city} label="Town or city">
						{#snippet children(field)}<Input {...field.as('text')} />{/snippet}
					</Field>
					<Field field={d.postcode} label="Postcode">
						{#snippet children(field)}<Input
								autocapitalize="characters"
								{...field.as('text')}
							/>{/snippet}
					</Field>
					<Field field={d.country} label="Country code (e.g. GB)">
						{#snippet children(field)}<Input
								autocapitalize="characters"
								{...field.as('text')}
							/>{/snippet}
					</Field>
					<Field field={d.shippingService}>
						{#snippet children(field)}
							<Select
								{...field.as('select')}
								getLabel={(s) => services.find((x) => x.service === s)?.name ?? s}
								items={services.map((s) => s.service)}
								placeholder="Postage service"
							/>
						{/snippet}
					</Field>
					{#if order.status === 'shipped'}
						<Field field={d.trackingNumber} label="Tracking number (no email is sent)" optional>
							{#snippet children(field)}
								<Input autocapitalize="characters" {...field.as('text')} />
							{/snippet}
						</Field>
					{/if}
					<div>
						<Button loading={isLoading(detailsForm)} type="submit">Save details</Button>
					</div>
				</Form>
			</details>
		</section>
	{/if}

	{#if (order.status === 'paid' || order.status === 'shipped') && order.stripePaymentIntentId && order.refundedPence < order.totalPence}
		{let left = $derived(order.totalPence - order.refundedPence)}
		<section class="mt-6 max-w-xl rounded-xl border border-[var(--bd)] bg-white p-5">
			<Title level={2} size="sm">Refund</Title>
			<Text class="mt-1" color="secondary">
				Up to {Money.format(left)} can be refunded to the customer's card through Stripe. A full refund
				marks the order refunded, even if it had shipped, and does not cancel a Royal Mail label. Stock
				is not put back; do that on the stock page if the goods come back.
			</Text>
			<Form
				class="mt-4 grid gap-4"
				defaults={{ amount: FormInput.penceToPounds(left) }}
				form={refundForm}
				hidden={{ number: order.number }}
				reset={false}
				schema={RefundSchema}
			>
				<Field field={refundForm.fields.amount} label="Amount (£)">
					{#snippet children(field)}<Input inputmode="decimal" {...field.as('text')} />{/snippet}
				</Field>
				<div>
					<Button loading={isLoading(refundForm)} type="submit" variant="secondary">Refund</Button>
				</div>
			</Form>
		</section>
	{/if}

	<section class="mt-6 max-w-xl rounded-xl border border-[var(--bd)] bg-white p-5">
		<Title level={2} size="sm">Dispatch</Title>
		{#if order.status === 'paid' || order.status === 'shipped'}
			{#if order.shippedAt}
				<Text class="mt-1" color="secondary">
					Dispatched {date.format(order.shippedAt)}.
					{#if order.dispatchEmailedAt}
						Customer emailed {date.format(order.dispatchEmailedAt)}.
					{:else}
						The customer has <strong>not</strong> been emailed.
					{/if}
				</Text>
			{:else}
				<Text class="mt-1" color="secondary">
					Enter the Royal Mail tracking number (leave blank if untracked), then mark it dispatched.
					The customer is emailed straight away and their order page updates.
				</Text>
			{/if}
			<Form
				class="mt-4 grid gap-4"
				defaults={{ skipEmail: false, trackingNumber: order.trackingNumber ?? '' }}
				form={shipForm}
				hidden={{ number: order.number }}
				reset={false}
				schema={ShipSchema}
			>
				<Field field={shipForm.fields.trackingNumber} label="Tracking number" optional>
					{#snippet children(field)}<Input
							autocapitalize="characters"
							{...field.as('text')}
						/>{/snippet}
				</Field>
				<Field field={shipForm.fields.skipEmail} inline label="Do not email the customer">
					{#snippet children(field)}<Checkbox {...field.as('checkbox')} />{/snippet}
				</Field>
				<div>
					<Button loading={isLoading(shipForm)} loadingMessage="Sending…" type="submit">
						{order.shippedAt ? 'Save and resend email' : 'Mark as dispatched and email customer'}
					</Button>
				</div>
			</Form>
		{:else}
			<Text class="mt-1">This order is {order.status}, so it cannot be dispatched.</Text>
		{/if}

		{#if order.trackingNumber}
			<Text class="mt-4">
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- external Royal Mail URL -->
				<a href={Orders.trackingUrl(order.trackingNumber)} rel="noopener" target="_blank"
					>Track {order.trackingNumber} on Royal Mail</a
				>
			</Text>
		{/if}
		{#if order.stripeInvoiceId}
			<Text class="mt-2">
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- server route, opens Stripe's PDF -->
				<a href="/orders/{order.number}/invoice" rel="external" target="_blank">Invoice (PDF)</a>
			</Text>
		{/if}
		{#if order.customerUrl}
			<Text class="mt-2">
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- absolute URL on the shop domain -->
				<a href={order.customerUrl} rel="noopener" target="_blank">Customer's order page</a>
			</Text>
		{/if}
	</section>
	{#snippet pending()}
		<Text class="mt-6" color="secondary">Loading…</Text>
	{/snippet}
</Boundary>
