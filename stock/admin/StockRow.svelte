<script lang="ts">
	import { Field, Form, Input, isLoading } from '@zeyolabs/ui/form';
	import Button from '@zeyolabs/ui/form/Button.svelte';
	import Cluster from '@zeyolabs/ui/layout/Cluster.svelte';
	import Span from '@zeyolabs/ui/text/Span.svelte';

	import { setStockForm } from '../admin.remote';
	import { StockSchema } from '../schema';

	let { id, name, stock }: { id: number; name: string; stock: number } = $props();

	const form = $derived(setStockForm.for(id));
</script>

<Form defaults={{ stock }} {form} hidden={{ productId: id }} reset={false} schema={StockSchema}>
	<Cluster gap="xs" justify="end" nowrap>
		<!-- The column header says "Stock"; the label names the product for screen readers. -->
		<Field field={form.fields.stock}>
			{#snippet label()}<Span class="sr-only">Stock for {name}</Span>{/snippet}
			{#snippet children(field)}<Input inputmode="numeric" {...field.as('number')} />{/snippet}
		</Field>
		<Button loading={isLoading(form)} type="submit">Save</Button>
	</Cluster>
</Form>
