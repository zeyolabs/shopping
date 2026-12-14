<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Checkbox, Field, Form, Input, isLoading, TextArea } from '@zeyolabs/ui/form';
	import Button from '@zeyolabs/ui/form/Button.svelte';
	import Cluster from '@zeyolabs/ui/layout/Cluster.svelte';
	import Grid from '@zeyolabs/ui/layout/Grid.svelte';
	import Span from '@zeyolabs/ui/text/Span.svelte';
	import Text from '@zeyolabs/ui/text/Text.svelte';
	import Title from '@zeyolabs/ui/text/Title.svelte';

	import type { getAdminProduct, getProductOptions } from '../admin.remote';

	import { shopContext } from '../../context';
	import { FormInput } from '../../utils/form-input';
	import { Images } from '../../utils/images';
	import { saveProductForm } from '../admin.remote';
	import { ProductFormSchema } from '../schema';

	type Options = Awaited<ReturnType<typeof getProductOptions>>;
	type Product = Awaited<ReturnType<typeof getAdminProduct>>;

	let { options, product }: { options: Options; product: null | Product } = $props();

	const context = shopContext();
	// The page re-creates this component per product ({#key}), so reading the prop once is right.
	// svelte-ignore state_referenced_locally
	const p = product;
	const form = saveProductForm.for(p?.id ?? 'new');
	const f = form.fields;
	const { components, images } = f;

	const imageRows = $derived(images.value() ?? []);
	const componentRows = $derived(components.value() ?? []);
	const slug = $derived(form.fields.slug.value() ?? '');

	/** Swaps row `i` with the one above it. */
	function up<T>(rows: T[], i: number): T[] {
		if (i === 0) return rows;
		const next = [...rows];
		[next[i - 1], next[i]] = [next[i], next[i - 1]];
		return next;
	}

	const input = 'w-full rounded-md border border-[var(--bd)] bg-white px-3 py-1.5';
	const section = 'grid gap-4 rounded-xl border border-[var(--bd)] bg-white p-5';
</script>

<Form
	class="grid max-w-3xl gap-6"
	defaults={{
		active: p?.active ?? false,
		categoryIds: p?.categoryIds.map(String) ?? [],
		comparePrice: FormInput.penceToPounds(p?.comparePricePence),
		components: p?.components ?? [],
		description: p?.description ?? '',
		images: p?.images ?? [],
		lowStockThreshold: p?.lowStockThreshold ?? undefined,
		massGrams: p?.massGrams ?? 0,
		maxPerOrder: p?.maxPerOrder ?? 10,
		name: p?.name ?? '',
		packSize: p?.packSize ?? 1,
		price: FormInput.penceToPounds(p?.pricePence),
		shortDescription: p?.shortDescription ?? '',
		sku: p?.sku ?? '',
		slug: p?.slug ?? '',
		sortOrder: p?.sortOrder ?? 0,
		variationGroup: p?.variationGroup ?? '',
		variationLabel: p?.variationLabel ?? '',
	}}
	{form}
	hidden={{ id: p?.id }}
	onSuccess={(data) => {
		if (!p) goto(resolve('/products/[id]', { id: String(data.id) }));
	}}
	reset={false}
	schema={ProductFormSchema}
>
	<section class={section}>
		<Title level={2} size="sm">Basics</Title>
		<Field field={f.name} label="Name">
			{#snippet children(field)}<Input {...field.as('text')} />{/snippet}
		</Field>
		<Grid columns={2} gap="md" stack>
			<Field field={f.slug} label="Slug (URL)" optional>
				{#snippet children(field)}
					<Input placeholder="made from the name" {...field.as('text')} />
				{/snippet}
			</Field>
			<Field field={f.sku} label="SKU">
				{#snippet children(field)}<Input {...field.as('text')} />{/snippet}
			</Field>
			<Field field={f.price} label="Price (£)">
				{#snippet children(field)}<Input inputmode="decimal" {...field.as('text')} />{/snippet}
			</Field>
			<Field field={f.comparePrice} label="Was price (£)" optional>
				{#snippet children(field)}<Input inputmode="decimal" {...field.as('text')} />{/snippet}
			</Field>
		</Grid>
		<Field field={f.active} inline label="On sale in the shop">
			{#snippet children(field)}<Checkbox {...field.as('checkbox')} />{/snippet}
		</Field>
		{#if p && slug && p.slug !== slug}
			<Text color="secondary">
				The old URL /product/{p.slug} will redirect to the new one.
			</Text>
		{/if}
	</section>

	<section class={section}>
		<Title level={2} size="sm">Description</Title>
		<Field
			field={f.shortDescription}
			label="Short description (search results, top of the page)"
			optional
		>
			{#snippet children(field)}<Input {...field.as('text')} />{/snippet}
		</Field>
		<Field field={f.description} label="Full description" optional>
			{#snippet children(field)}<TextArea defaultHeight={200} {...field.as('text')} />{/snippet}
		</Field>
	</section>

	<section class={section}>
		<div>
			<Title level={2} size="sm">Images</Title>
			<Text color="secondary">File names in the product image bucket. The first is the cover.</Text>
		</div>
		<ul class="space-y-3">
			{#each imageRows as row, i (i)}
				<li>
					<Cluster gap="sm">
						{#if row.src}
							<img
								class="size-14 rounded-md border border-[var(--bd)] object-cover"
								alt=""
								src={Images.url(context.imageBaseUrl, row.src)}
							/>
						{/if}
						<input
							{...images[i].src.as('text')}
							class="{input} w-56"
							aria-label="Image {i + 1} file name"
							placeholder="file.avif"
						/>
						<input
							{...images[i].alt.as('text')}
							class="{input} flex-1"
							aria-label="Image {i + 1} alt text"
							placeholder="Alt text"
						/>
						<Button onclick={() => images.set(up(imageRows, i))} size="sm" variant="secondary"
							>Up</Button
						>
						<Button
							onclick={() => images.set(imageRows.filter((_: unknown, j: number) => j !== i))}
							size="sm"
							variant="secondary">Remove</Button
						>
					</Cluster>
				</li>
			{/each}
		</ul>
		<div>
			<Button onclick={() => images.set([...imageRows, { alt: '', src: '' }])} variant="secondary"
				>Add image</Button
			>
		</div>
	</section>

	<section class={section}>
		<Title level={2} size="sm">Categories</Title>
		<Grid columns={2} gap="sm" stack>
			{#each options.categories as category (category.id)}
				<Cluster gap="xs" nowrap>
					<input
						id="category-{category.id}"
						{...form.fields.categoryIds.as('checkbox', String(category.id))}
					/>
					<label for="category-{category.id}"><Span size="sm">{category.name}</Span></label>
				</Cluster>
			{:else}
				<Text color="secondary">No categories yet.</Text>
			{/each}
		</Grid>
	</section>

	<section class={section}>
		<div>
			<Title level={2} size="sm">Variation</Title>
			<Text color="secondary">
				Products in the same group show as options of each other, e.g. group "Colour", option
				"Black".
			</Text>
		</div>
		<Grid columns={2} gap="md" stack>
			<div>
				<label class="form-label" for="variation-group">Group</label>
				<input
					id="variation-group"
					{...form.fields.variationGroup.as('text')}
					class={input}
					list="variation-groups"
				/>
			</div>
			<datalist id="variation-groups">
				{#each options.variationGroups as group (group)}<option value={group}></option>{/each}
			</datalist>
			<Field field={f.variationLabel} label="This option" optional>
				{#snippet children(field)}<Input {...field.as('text')} />{/snippet}
			</Field>
		</Grid>
	</section>

	<section class={section}>
		<div>
			<Title level={2} size="sm">Stock and shipping</Title>
			<Text color="secondary">
				Stock itself is set on the Stock page{p ? ` (now ${p.stock} units)` : ''}.
			</Text>
		</div>
		<Grid columns={3} gap="md" stack>
			<Field field={f.massGrams} label="Weight (g)">
				{#snippet children(field)}
					<Input inputmode="numeric" {...field.as('number')} />
				{/snippet}
			</Field>
			<Field field={f.maxPerOrder} label="Max per order">
				{#snippet children(field)}
					<Input inputmode="numeric" {...field.as('number')} />
				{/snippet}
			</Field>
			<Field field={f.packSize} label="Pack size (units)">
				{#snippet children(field)}
					<Input inputmode="numeric" {...field.as('number')} />
				{/snippet}
			</Field>
			<Field field={f.lowStockThreshold} label="&quot;Only N left&quot; from" optional>
				{#snippet children(field)}
					<Input inputmode="numeric" placeholder="never" {...field.as('number')} />
				{/snippet}
			</Field>
			<Field field={f.sortOrder} label="Sort order">
				{#snippet children(field)}
					<Input inputmode="numeric" {...field.as('number')} />
				{/snippet}
			</Field>
		</Grid>
	</section>

	<section class={section}>
		<div>
			<Title level={2} size="sm">Made of other products</Title>
			<Text color="secondary">
				Leave empty for a normal product. A combined product has no stock of its own: it sells as
				many complete sets as its parts allow, and selling one takes stock from the parts.
			</Text>
		</div>
		<ul class="space-y-2">
			{#each componentRows as _, i (i)}
				<li>
					<Cluster gap="sm">
						<input
							{...components[i].sku.as('text')}
							class="{input} w-56"
							aria-label="Part {i + 1} SKU"
							placeholder="SKU"
						/>
						<input
							{...components[i].quantity.as('number')}
							class="{input} w-24"
							aria-label="Part {i + 1} quantity"
							min="1"
						/>
						<Button
							onclick={() =>
								components.set(componentRows.filter((_: unknown, j: number) => j !== i))}
							size="sm"
							variant="secondary">Remove</Button
						>
					</Cluster>
				</li>
			{/each}
		</ul>
		{#if componentRows.length < 10}
			<div>
				<Button
					onclick={() => components.set([...componentRows, { quantity: 1, sku: '' }])}
					variant="secondary">Add part</Button
				>
			</div>
		{/if}
	</section>

	<Cluster gap="md">
		<Button loading={isLoading(form)} loadingMessage="Saving…" type="submit">Save product</Button>
		{#if p?.active}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the shop's own domain -->
			<a href="{context.siteUrl}/product/{p.slug}" rel="noopener" target="_blank">View in shop</a>
		{/if}
	</Cluster>
</Form>
