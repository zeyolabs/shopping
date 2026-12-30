<script lang="ts">
	import { Field, Form, Input, isLoading, Select, TextArea } from '@zeyolabs/ui/form';
	import Button from '@zeyolabs/ui/form/Button.svelte';

	import { reviewForm } from '../client.remote';
	import { ReviewSchema } from '../schema';

	let {
		name,
		number,
		productId,
		token,
	}: { name: string; number: string; productId: number; token: string } = $props();

	const form = $derived(reviewForm.for(productId));
	const f = $derived(form.fields);
	const RATINGS = [5, 4, 3, 2, 1] as const;
	const stars = (n: number) => `${'★'.repeat(n)}${'☆'.repeat(5 - n)} (${n})`;
</script>

<Form class="mt-3 grid gap-3" {form} hidden={{ number, productId, token }} schema={ReviewSchema}>
	<Field field={f.rating} label="Rating for {name}">
		<Select.Root {...f.rating.as('select')}>
			<Select.Placeholder>Choose a rating</Select.Placeholder>
			{#each RATINGS as rating (rating)}
				<Select.Opt value={rating}>{stars(rating)}</Select.Opt>
			{/each}
		</Select.Root>
	</Field>
	<Field field={f.title} label="Headline" optional><Input {...f.title.as('text')} /></Field>
	<Field field={f.body} label="Your review"><TextArea {...f.body.as('text')} /></Field>
	<Field field={f.name} label="Name to show"
		><Input autocomplete="given-name" {...f.name.as('text')} /></Field
	>
	<div><Button loading={isLoading(form)} type="submit">Send review</Button></div>
</Form>
