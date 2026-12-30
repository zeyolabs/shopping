<script lang="ts">
	import { resolve } from '$app/paths';
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';
	import Trash from '@lucide/svelte/icons/trash-2';
	import Boundary from '@zeyolabs/ui/boundary/Boundary.svelte';
	import { Form, isLoading } from '@zeyolabs/ui/form';
	import { Select } from '@zeyolabs/ui/form';
	import Button from '@zeyolabs/ui/form/Button.svelte';
	import Head from '@zeyolabs/ui/head/Head.svelte';
	import Cluster from '@zeyolabs/ui/layout/Cluster.svelte';
	import Stack from '@zeyolabs/ui/layout/Stack.svelte';
	import SkeletonCard from '@zeyolabs/ui/skeleton/SkeletonCard.svelte';
	import Span from '@zeyolabs/ui/text/Span.svelte';
	import Text from '@zeyolabs/ui/text/Text.svelte';
	import Title from '@zeyolabs/ui/text/Title.svelte';
	import { toast } from 'svelte-sonner';

	import { shopContext } from '../../context';
	import { ErrorMessage } from '../../utils/errors';
	import { Images } from '../../utils/images';
	import { Money } from '../../utils/money';
	import {
		basketQuantityForm,
		getBasket,
		getShippableCountries,
		removeBundleFromBasket,
		setShipTo,
	} from '../client.remote';
	import { BasketQuantitySchema } from '../schema';

	/** The app's own checkout remote function, which rate-limits before calling `createCheckout`. */
	let { startCheckout }: { startCheckout: () => Promise<{ url: string }> } = $props();

	const context = shopContext();
	let paying = $state(false);

	async function checkout() {
		paying = true;
		try {
			const { url } = await startCheckout();
			window.location.href = url;
		} catch (error) {
			toast.error(ErrorMessage.from(error, 'Could not start checkout.'));
			paying = false;
		}
	}
</script>

<Head description="Your basket." title="Basket" />
<Title class="mb-10 text-[var(--primary-strong)]" level={1}>Basket</Title>

<Boundary message="Could not load your basket.">
	{let [summary, countries] = $derived(await Promise.all([getBasket(), getShippableCountries()]))}
	<!-- Some services cost more: the customer picks one on Stripe's page, so totals start "from". -->
	{let dearer = $derived(summary.shippingOptions.some((o) => o.pricePence > summary.shippingPence))}

	{#if summary.lines.length === 0 && summary.bundles.length === 0}
		<Text>Your basket is empty.</Text>
		<Text class="mt-4"><a class="underline" href={resolve('/')}>Continue shopping</a></Text>
	{:else}
		<ul class="divide-y divide-[var(--bd)]">
			{#each summary.lines as line (line.id)}
				<li class="py-4">
					<Cluster gap="md">
						{#if line.cover}
							<img
								class="size-20 object-cover"
								alt={line.cover.alt || line.name}
								src={Images.url(context.imageBaseUrl, line.cover.src)}
							/>
						{/if}
						<div class="min-w-0 flex-1">
							<a href={resolve('/product/[slug]', { slug: line.slug })}>
								<Span bold>{line.name}</Span>
							</a>
							<Text>{Money.format(line.pricePence)}</Text>
							{#if line.available < line.quantity}
								<Text color="error">
									{line.available === 0 ? 'Out of stock' : `Only ${line.available} available`}
								</Text>
							{/if}
						</div>
						{const form = basketQuantityForm.for(line.id)}
						<Form
							{form}
							hidden={{ productId: line.id }}
							reset={false}
							schema={BasketQuantitySchema}
						>
							<Cluster gap="xs" nowrap>
								<Button
									{...form.fields.quantity.as('submit', line.quantity - 1)}
									aria-label="Decrease quantity of {line.name}"
									icon
									loading={isLoading(form)}
									size="sm"
									variant="secondary"
								>
									<Minus size={14} />
								</Button>
								<Span class="w-6" centered>{line.quantity}</Span>
								<Button
									{...form.fields.quantity.as('submit', line.quantity + 1)}
									aria-label="Increase quantity of {line.name}"
									disabled={line.quantity >= line.limit}
									icon
									loading={isLoading(form)}
									size="sm"
									variant="secondary"
								>
									<Plus size={14} />
								</Button>
							</Cluster>
						</Form>
						<Text class="w-20 text-right">{Money.format(line.lineTotalPence)}</Text>
					</Cluster>
				</li>
			{/each}
			{#each summary.bundles as bundle (bundle.index)}
				<li class="py-4">
					<Cluster gap="md">
						{#if bundle.cover}
							<img
								class="size-20 object-cover"
								alt={bundle.cover.alt || bundle.name}
								src={Images.url(context.imageBaseUrl, bundle.cover.src)}
							/>
						{/if}
						<div class="min-w-0 flex-1">
							{#if bundle.slug}
								<a href={resolve('/bundle/[slug]', { slug: bundle.slug })}>
									<Span bold>{bundle.name}</Span>
								</a>
							{:else}
								<Text bold>{bundle.name}</Text>
							{/if}
							{#if bundle.details.length > 0}
								<ul class="mt-1">
									{#each bundle.details as detail, i (i)}<li>
											<Text color="secondary" size="sm">{detail}</Text>
										</li>{/each}
								</ul>
							{/if}
							{#if bundle.problem}
								<Text class="mt-1" color="error">{bundle.problem}</Text>
							{/if}
						</div>
						<Button
							aria-label="Remove {bundle.name}"
							icon
							onclick={() => removeBundleFromBasket({ index: bundle.index })}
							size="sm"
							variant="secondary"
						>
							<Trash size={14} />
						</Button>
						<Text class="w-20 text-right">
							{Money.format(bundle.pricePence)}
							{#if bundle.listPricePence > bundle.pricePence}
								<Span class="block" color="tertiary" size="xs">
									<s>{Money.format(bundle.listPricePence)}</s>
								</Span>
							{/if}
						</Text>
					</Cluster>
				</li>
			{/each}
		</ul>

		<Stack class="mt-6 ml-auto max-w-xs" gap="xs">
			<label class="form-label" for="ship-to">Deliver to</label>
			<Select.Root
				id="ship-to"
				onchange={(code: string | undefined) => code && setShipTo({ country: code })}
				value={summary.country}
			>
				<Select.Placeholder>Choose a country</Select.Placeholder>
				{#each countries as country (country.code)}
					<Select.Opt value={country.code}>{country.name}</Select.Opt>
				{/each}
			</Select.Root>
		</Stack>

		<dl class="mt-4 ml-auto grid max-w-xs grid-cols-2 gap-y-1">
			<dt>Subtotal</dt>
			<dd class="text-right">{Money.format(summary.subtotalPence)}</dd>
			<dt>Delivery{dearer ? ' from' : ''}</dt>
			<dd class="text-right">
				{summary.shipping === null
					? '—'
					: summary.shippingPence === 0
						? 'Free'
						: Money.format(summary.shippingPence)}
			</dd>
			<dt><Span bold>Total{dearer ? ' from' : ''}</Span></dt>
			<dd class="text-right"><Span bold>{Money.format(summary.totalPence)}</Span></dd>
		</dl>
		{#if summary.shipping === null}
			<Text class="mt-2 text-right" color="error">
				We cannot ship this order to the selected country.
			</Text>
		{:else if summary.shippingOptions.length > 1}
			<Text class="mt-2 text-right">
				Choose {summary.shippingOptions.map((option) => option.name).join(', ')} at checkout.
			</Text>
		{:else}
			<Text class="mt-2 text-right">
				{summary.shipping.name}, {summary.shipping.deliveryTime}.
			</Text>
		{/if}
		{#if summary.domestic && summary.shippingPence > 0}
			<Text class="mt-2 text-right">
				Free UK delivery on orders of {Money.format(summary.freeShippingFromPence)} or more.
			</Text>
		{/if}

		<Text class="mt-6 text-right">
			<Button
				disabled={!summary.shipping ||
					summary.lines.some((line) => line.available < 1) ||
					summary.bundles.some((bundle) => !bundle.available)}
				loading={paying}
				loadingMessage="Redirecting…"
				onclick={checkout}
				size="lg"
			>
				Checkout
			</Button>
		</Text>
	{/if}

	{#snippet pending()}
		<SkeletonCard lines={4} />
	{/snippet}
</Boundary>
