<script lang="ts">
	import { Field, Form, Input, isLoading, TextArea } from '@zeyolabs/ui/form';
	import Button from '@zeyolabs/ui/form/Button.svelte';
	import Cluster from '@zeyolabs/ui/layout/Cluster.svelte';

	import { saveCategoryForm } from '../admin.remote';
	import { CategoryFormSchema } from '../schema';

	type Category = {
		description: string;
		id: number;
		name: string;
		slug: string;
		sortOrder: number;
	};

	let {
		category,
		onDone,
	}: {
		/** The category to edit; null for a new one. */
		category: Category | null;
		onDone: () => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	const form = saveCategoryForm.for(category?.id ?? 'new');
	const f = form.fields;
</script>

<Form
	class="grid max-w-xl gap-3 rounded-xl border border-[var(--bd)] bg-white p-5"
	defaults={{
		description: category?.description ?? '',
		name: category?.name ?? '',
		slug: category?.slug ?? '',
		sortOrder: category?.sortOrder ?? 0,
	}}
	{form}
	hidden={{ id: category?.id }}
	onSuccess={onDone}
	reset={false}
	schema={CategoryFormSchema}
>
	<Field field={f.name} label="Name">
		{#snippet children(field)}<Input {...field.as('text')} />{/snippet}
	</Field>
	<Field field={f.slug} label="Slug (URL)" optional>
		{#snippet children(field)}
			<Input placeholder="made from the name" {...field.as('text')} />
		{/snippet}
	</Field>
	<Field field={f.description} label="Description" optional>
		{#snippet children(field)}<TextArea {...field.as('text')} />{/snippet}
	</Field>
	<Field field={f.sortOrder} label="Sort order">
		{#snippet children(field)}<Input inputmode="numeric" {...field.as('number')} />{/snippet}
	</Field>
	<Cluster gap="sm">
		<Button loading={isLoading(form)} type="submit">Save</Button>
		<Button onclick={onDone} variant="secondary">Cancel</Button>
	</Cluster>
</Form>
