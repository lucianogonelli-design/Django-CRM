<script>
  import { enhance } from '$app/forms';
  import { untrack } from 'svelte';
  import { Star, CheckCircle2 } from '@lucide/svelte';

  /** @type {{ data: import('./$types').PageData, form: import('./$types').ActionData }} */
  let { data, form } = $props();

  // Local rating state, seeded from the loader if the customer already
  // submitted within the edit window.
  let rating = $state(untrack(() => data.survey?.rating ?? 0));
  let comment = $state(untrack(() => data.survey?.comment ?? ''));
  let hover = $state(0);
  let submitting = $state(false);
</script>

<svelte:head>
  <title>How did we do? — {data.survey?.orgName ?? 'CSAT survey'}</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<main class="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
  {#if data.gone}
    <section class="rounded-lg border border-[var(--border-default)] bg-[var(--surface-default)] p-6 text-center">
      <h1 class="text-lg font-semibold">Este link de pesquisa expirou</h1>
      <p class="mt-2 text-sm text-[var(--text-secondary)]">
        Os links de pesquisa são válidos por tempo limitado após o fechamento do ticket. Se ainda quiser enviar feedback, responda diretamente ao e-mail do agente.
      </p>
    </section>
  {:else if data.invalid}
    <section class="rounded-lg border border-[var(--border-default)] bg-[var(--surface-default)] p-6 text-center">
      <h1 class="text-lg font-semibold">Link de pesquisa inválido</h1>
      <p class="mt-2 text-sm text-[var(--text-secondary)]">
        Não foi possível verificar este link. Use o link mais recente do seu e-mail.
      </p>
    </section>
  {:else if data.error}
    <section class="rounded-lg border border-red-200 bg-red-50 p-6 text-center">
      <h1 class="text-lg font-semibold text-red-700">Algo deu errado</h1>
      <p class="mt-2 text-sm text-red-700/80">{data.error}</p>
    </section>
  {:else if form?.success}
    <section
      class="flex flex-col items-center gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-default)] p-8 text-center"
    >
      <CheckCircle2 class="size-10 text-green-600" />
      <h1 class="text-lg font-semibold">Obrigado pelo seu feedback</h1>
      <p class="text-sm text-[var(--text-secondary)]">
        Sua avaliação de <strong>{form.rating}/5</strong> foi registrada. Você pode atualizá-la nas próximas 24 horas reabrindo este link.
      </p>
    </section>
  {:else if data.survey}
    <header class="mb-4 text-center">
      <h1 class="text-lg font-semibold">Como foi nosso atendimento?</h1>
      <p class="mt-1 text-sm text-[var(--text-secondary)]">
        {data.survey.orgName} · ticket "{data.survey.ticketSubject}"
      </p>
      <p class="mt-1 text-xs text-[var(--text-secondary)]">
        Agent: {data.survey.agentName}
      </p>
    </header>

    <form
      method="POST"
      action="?/submit"
      use:enhance={() => {
        submitting = true;
        return async ({ result, update }) => {
          submitting = false;
          await update();
        };
      }}
      class="space-y-4 rounded-lg border border-[var(--border-default)] bg-[var(--surface-default)] p-6"
    >
      <input type="hidden" name="rating" value={rating} />

      <div class="flex justify-center gap-1" aria-label="Avalie de 1 a 5 estrelas">
        {#each [1, 2, 3, 4, 5] as n (n)}
          <button
            type="button"
            class="rounded p-1 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-default)]"
            aria-label="Avaliar com {n} estrela{n === 1 ? '' : 's'}"
            onclick={() => (rating = n)}
            onmouseenter={() => (hover = n)}
            onmouseleave={() => (hover = 0)}
          >
            <Star
              class="size-9 transition-colors {(hover || rating) >= n
                ? 'fill-amber-400 text-amber-400'
                : 'text-[var(--text-secondary)]'}"
            />
          </button>
        {/each}
      </div>

      <div>
        <label for="comment" class="text-xs font-medium text-[var(--text-secondary)]">
          Comments (optional)
        </label>
        <textarea
          id="comment"
          name="comment"
          rows="3"
          bind:value={comment}
          placeholder="O que funcionou bem, ou o que poderíamos melhorar?"
          class="mt-1 w-full rounded-md border border-[var(--border-default)] bg-[var(--surface-default)] p-2 text-sm focus:border-[var(--color-primary-default)] focus:outline-none"
        ></textarea>
      </div>

      {#if form?.error}
        <div class="rounded border border-red-200 bg-red-50 p-2 text-xs text-red-700">
          {form.error}
        </div>
      {/if}

      <button
        type="submit"
        disabled={!rating || submitting}
        class="w-full rounded-md bg-[var(--color-primary-default)] px-3 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? 'Enviando…' : 'Enviar feedback'}
      </button>

      <p class="text-center text-[10px] text-[var(--text-secondary)]">
        Desenvolvido com BottleCRM. Sua resposta é compartilhada apenas com a equipe de suporte.
      </p>
    </form>
  {/if}
</main>
