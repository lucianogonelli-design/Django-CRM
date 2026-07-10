<script>
  import { goto } from '$app/navigation';
  import { enhance } from '$app/forms';
  import { toast } from 'svelte-sonner';
  import { Loader2 } from '@lucide/svelte';
  import { Button } from '$lib/components/ui/button/index.js';
  import PageHeader from '$lib/components/layout/PageHeader.svelte';

  /** @type {{ data: any, form: any }} */
  let { data, form } = $props();

  let submitting = $state(false);

  /** @type {import('@sveltejs/kit').SubmitFunction} */
  function handleSubmit() {
    submitting = true;
    return async ({ result, update }) => {
      submitting = false;
      if (result.type === 'redirect') {
        toast.success('Solução criada');
        await update();
      } else if (result.type === 'failure') {
        toast.error(/** @type {any} */ (result.data)?.error || 'Falha ao criar');
        await update({ reset: false });
      }
    };
  }
</script>

<svelte:head>
  <title>Nova solução - BottleCRM</title>
</svelte:head>

<PageHeader
  title="Nova solução"
  breadcrumb={[{ label: 'Base de conhecimento', href: '/solutions' }, { label: 'Nova solução' }]}
/>

<div class="mx-auto flex max-w-2xl flex-col gap-4 p-4">
  <form method="POST" use:enhance={handleSubmit} class="flex flex-col gap-4 rounded-md border border-[var(--border-default)] bg-[var(--surface-default)] p-4">
    <label class="flex flex-col gap-1 text-sm">
      <span class="font-medium">Título <span class="text-red-600">*</span></span>
      <input
        type="text"
        name="title"
        required
        maxlength="255"
        placeholder="e.g. How to reset a customer's MFA"
        value={form?.title ?? ''}
        class="rounded border border-[var(--border-default)] bg-[var(--surface-default)] px-2 py-1.5 text-sm"
      />
    </label>

    <label class="flex flex-col gap-1 text-sm">
      <span class="font-medium">Descrição</span>
      <textarea
        name="description"
        rows="10"
        placeholder="Passos, causa raiz, solução de contorno..."
        class="resize-y rounded border border-[var(--border-default)] bg-[var(--surface-default)] p-2 text-sm font-mono"
      >{form?.description ?? ''}</textarea>
      <span class="text-xs text-[var(--text-secondary)]">
        Markdown é aceito — os agentes verão isto ao vincular a um ticket.
      </span>
    </label>

    <label class="flex flex-col gap-1 text-sm">
      <span class="font-medium">Status</span>
      <select
        name="status"
        value={form?.status ?? 'draft'}
        class="rounded border border-[var(--border-default)] bg-[var(--surface-default)] px-2 py-1.5 text-sm"
      >
        <option value="draft">Rascunho</option>
        <option value="reviewed">Revisado</option>
        <option value="approved">Aprovado</option>
      </select>
      <span class="text-xs text-[var(--text-secondary)]">
        Somente artigos "Aprovados" podem ser publicados. Você pode alterar isso depois.
      </span>
    </label>

    {#if form?.error}
      <p class="rounded bg-red-50 p-2 text-sm text-red-900 dark:bg-red-900/30 dark:text-red-200">
        {form.error}
      </p>
    {/if}

    <div class="flex items-center justify-end gap-2">
      <Button type="button" variant="ghost" onclick={() => goto('/solutions')}>Cancelar</Button>
      <Button type="submit" disabled={submitting}>
        {#if submitting}<Loader2 class="mr-1 h-3.5 w-3.5 animate-spin" />{/if}
        Criar solução
      </Button>
    </div>
  </form>
</div>
