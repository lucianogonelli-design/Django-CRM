<script>
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { untrack } from 'svelte';
  import { Button } from '$lib/components/ui/button/index.js';
  import { Input } from '$lib/components/ui/input/index.js';
  import { Label } from '$lib/components/ui/label/index.js';
  import {
    Activity,
    AlertTriangle,
    BarChart3,
    Clock,
    Download,
    LineChart,
    Users
  } from '@lucide/svelte';
  import Sparkline from '$lib/components/tickets/analytics/Sparkline.svelte';
  import HBarChart from '$lib/components/tickets/analytics/HBarChart.svelte';
  import PageHeader from '$lib/components/layout/PageHeader.svelte';

  /** @type {{ data: import('./$types').PageData }} */
  let { data } = $props();

  let filters = $state(untrack(() => ({ ...data.filters })));
  $effect(() => {
    filters = { ...data.filters };
  });

  function applyFilters() {
    const u = new URL(page.url);
    for (const key of ['from', 'to', 'priority', 'team', 'agent']) {
      const v = filters[/** @type {keyof typeof filters} */ (key)];
      if (v) u.searchParams.set(key, v);
      else u.searchParams.delete(key);
    }
    goto(`${u.pathname}?${u.searchParams.toString()}`, {
      keepFocus: true,
      noScroll: true,
      invalidateAll: true
    });
  }

  function resetFilters() {
    filters = { from: '', to: '', priority: '', team: '', agent: '' };
    goto(page.url.pathname, { invalidateAll: true });
  }

  function fmtHours(/** @type {number | null} */ n) {
    if (n === null || n === undefined || !Number.isFinite(n)) return '—';
    if (n < 1) return `${Math.round(n * 60)}m`;
    if (n < 24) return `${n.toFixed(1)}h`;
    return `${(n / 24).toFixed(1)}d`;
  }

  function fmtPercent(/** @type {number | null} */ n) {
    if (n === null || n === undefined || !Number.isFinite(n)) return '—';
    return `${(n * 100).toFixed(1)}%`;
  }

  function buildExportUrl(/** @type {string} */ metric, /** @type {string} */ bucket = '') {
    const u = new URLSearchParams();
    u.set('metric', metric);
    if (bucket) u.set('bucket', bucket);
    u.set('fmt', 'csv');
    for (const key of ['from', 'to', 'priority', 'team', 'agent']) {
      const v = data.filters[/** @type {keyof typeof data.filters} */ (key)];
      if (v) u.set(key, v);
    }
    return `/api/cases/analytics/export/?${u.toString()}`;
  }
</script>

<PageHeader title="Análises de tickets">
  {#snippet titleIcon()}
    <BarChart3 class="size-4" />
  {/snippet}
  {#snippet actions()}
    <a
      href="/tickets"
      class="text-xs font-medium text-[var(--text-secondary)] hover:underline"
    >
      ← Voltar aos tickets
    </a>
  {/snippet}
</PageHeader>

<div class="space-y-6 p-6">
  <!-- Filter bar -->
  <section
    class="flex flex-wrap items-end gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-default)] p-4"
  >
    <div>
      <Label for="from" class="text-xs">De</Label>
      <Input
        id="from"
        type="date"
        bind:value={filters.from}
        class="h-8 w-36 text-xs"
      />
    </div>
    <div>
      <Label for="to" class="text-xs">Para</Label>
      <Input
        id="to"
        type="date"
        bind:value={filters.to}
        class="h-8 w-36 text-xs"
      />
    </div>
    <div>
      <Label for="priority" class="text-xs">Prioridade</Label>
      <select
        id="priority"
        bind:value={filters.priority}
        class="h-8 rounded-md border border-[var(--border-default)] bg-[var(--surface-default)] px-2 text-xs"
      >
        <option value="">Todos</option>
        {#each data.priorities as p (p)}
          <option value={p}>{p}</option>
        {/each}
      </select>
    </div>
    <div>
      <Label for="agent" class="text-xs">Agente</Label>
      <select
        id="agent"
        bind:value={filters.agent}
        class="h-8 rounded-md border border-[var(--border-default)] bg-[var(--surface-default)] px-2 text-xs"
      >
        <option value="">Todos</option>
        {#each data.formOptions.users as u (u.id)}
          <option value={u.id}>{u.email}</option>
        {/each}
      </select>
    </div>
    <div>
      <Label for="team" class="text-xs">Equipe</Label>
      <select
        id="team"
        bind:value={filters.team}
        class="h-8 rounded-md border border-[var(--border-default)] bg-[var(--surface-default)] px-2 text-xs"
      >
        <option value="">Todos</option>
        {#each data.formOptions.teams as t (t.id)}
          <option value={t.id}>{t.name}</option>
        {/each}
      </select>
    </div>
    <Button size="sm" onclick={applyFilters}>Aplicar</Button>
    <Button size="sm" variant="ghost" onclick={resetFilters}>Redefinir</Button>
  </section>

  <!-- Tile grid -->
  <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
    <!-- FRT tile -->
    <section
      class="space-y-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-default)] p-4"
    >
      <header class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <Clock class="size-4 text-[var(--color-primary-default)]" />
          <h2 class="text-sm font-semibold">Tempo de primeira resposta</h2>
        </div>
        <a
          href={buildExportUrl('frt')}
          download
          class="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <Download class="size-3" /> Export
        </a>
      </header>
      <div class="grid grid-cols-3 gap-2">
        <div>
          <div class="text-xs text-[var(--text-secondary)]">Mediana</div>
          <div class="text-lg font-bold tabular-nums">
            {fmtHours(data.metrics.frt.median_hours)}
          </div>
        </div>
        <div>
          <div class="text-xs text-[var(--text-secondary)]">p90</div>
          <div class="text-lg font-bold tabular-nums">
            {fmtHours(data.metrics.frt.p90_hours)}
          </div>
        </div>
        <div>
          <div class="text-xs text-[var(--text-secondary)]">Tickets</div>
          <div class="text-lg font-bold tabular-nums">{data.metrics.frt.count}</div>
        </div>
      </div>
      <Sparkline
        points={data.metrics.frt.series.map((s) => ({ x: s.bucket, y: s.median }))}
        format={fmtHours}
        label="Tendência mediana de TPR"
      />
      {#if data.metrics.frt.breach_count > 0}
        <div class="flex items-center gap-2 text-xs text-amber-700">
          <AlertTriangle class="size-3.5" />
          {data.metrics.frt.breach_count} tickets violaram o SLA de primeira resposta nesta janela.
        </div>
      {/if}
    </section>

    <!-- MTTR tile -->
    <section
      class="space-y-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-default)] p-4"
    >
      <header class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <Activity class="size-4 text-[var(--color-primary-default)]" />
          <h2 class="text-sm font-semibold">Tempo médio de resolução</h2>
        </div>
        <a
          href={buildExportUrl('mttr')}
          download
          class="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <Download class="size-3" /> Export
        </a>
      </header>
      <div class="grid grid-cols-3 gap-2">
        <div>
          <div class="text-xs text-[var(--text-secondary)]">Média</div>
          <div class="text-lg font-bold tabular-nums">
            {fmtHours(data.metrics.mttr.mean_hours)}
          </div>
        </div>
        <div>
          <div class="text-xs text-[var(--text-secondary)]">Mediana</div>
          <div class="text-lg font-bold tabular-nums">
            {fmtHours(data.metrics.mttr.median_hours)}
          </div>
        </div>
        <div>
          <div class="text-xs text-[var(--text-secondary)]">p90</div>
          <div class="text-lg font-bold tabular-nums">
            {fmtHours(data.metrics.mttr.p90_hours)}
          </div>
        </div>
      </div>
      <HBarChart
        bars={data.priorities.map((p) => ({
          label: p,
          value: data.metrics.mttr.by_priority?.[p]?.median_hours ?? null
        }))}
        format={fmtHours}
      />
    </section>

    <!-- Backlog tile -->
    <section
      class="space-y-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-default)] p-4"
    >
      <header class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <LineChart class="size-4 text-[var(--color-primary-default)]" />
          <h2 class="text-sm font-semibold">Backlog ao longo do tempo</h2>
        </div>
      </header>
      <Sparkline
        points={data.metrics.backlog.series.map((s) => ({ x: s.date, y: s.open_count }))}
        format={(n) => Math.round(n).toString()}
        label="Backlog aberto"
      />
      {#if data.metrics.backlog.series.some((s) => s.urgent_count > 0)}
        <div class="text-xs text-[var(--text-secondary)]">
          Pico de urgentes abertos: <span class="font-semibold text-red-600">
            {Math.max(...data.metrics.backlog.series.map((s) => s.urgent_count))}
          </span>
        </div>
      {/if}
    </section>

    <!-- SLA tile -->
    <section
      class="space-y-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-default)] p-4"
    >
      <header class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <AlertTriangle class="size-4 text-[var(--color-primary-default)]" />
          <h2 class="text-sm font-semibold">Taxa de violação de SLA</h2>
        </div>
        <a
          href={buildExportUrl('sla', 'frt_breach')}
          download
          class="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          title="Exportar tickets com violação de TPR"
        >
          <Download class="size-3" /> Export FRT breaches
        </a>
      </header>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <div class="text-xs text-[var(--text-secondary)]">Taxa de violação de TPR</div>
          <div class="text-lg font-bold tabular-nums">
            {fmtPercent(data.metrics.sla.frt_breach_rate)}
          </div>
          <div class="text-xs text-[var(--text-secondary)]">
            {data.metrics.sla.frt_breach_count}/{data.metrics.sla.total} tickets
          </div>
        </div>
        <div>
          <div class="text-xs text-[var(--text-secondary)]">Taxa de violação de resolução</div>
          <div class="text-lg font-bold tabular-nums">
            {fmtPercent(data.metrics.sla.resolution_breach_rate)}
          </div>
          <div class="text-xs text-[var(--text-secondary)]">
            {data.metrics.sla.resolution_breach_count}/{data.metrics.sla.total} tickets
          </div>
        </div>
      </div>
      <HBarChart
        bars={data.priorities.map((p) => ({
          label: p,
          value: data.metrics.sla.by_priority?.[p]?.frt_breach_rate ?? null
        }))}
        format={fmtPercent}
      />
    </section>
  </div>

  <!-- Per-agent table -->
  <section
    class="space-y-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-default)] p-4"
  >
    <header class="flex items-center justify-between">
      <div class="flex items-center gap-2">
        <Users class="size-4 text-[var(--color-primary-default)]" />
        <h2 class="text-sm font-semibold">Por agente</h2>
      </div>
    </header>
    {#if data.metrics.agents.results.length === 0}
      <div class="p-3 text-center text-xs italic text-[var(--text-secondary)]">
        Nenhum ticket atribuído nesta janela.
      </div>
    {:else}
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-[var(--border-default)] text-left text-xs text-[var(--text-secondary)]">
            <th class="py-1.5 font-medium">Agente</th>
            <th class="py-1.5 text-right font-medium">Tratado</th>
            <th class="py-1.5 text-right font-medium">TPR médio</th>
            <th class="py-1.5 text-right font-medium">Taxa de violação</th>
            <th class="py-1.5 text-right font-medium">CSAT</th>
          </tr>
        </thead>
        <tbody>
          {#each data.metrics.agents.results as row (row.profile_id)}
            <tr class="border-b border-[var(--border-default)]/40">
              <td class="py-1.5">{row.email || row.name}</td>
              <td class="py-1.5 text-right tabular-nums">{row.handled}</td>
              <td class="py-1.5 text-right tabular-nums">
                {fmtHours(row.avg_frt_hours)}
              </td>
              <td class="py-1.5 text-right tabular-nums">
                {fmtPercent(row.breach_rate)}
              </td>
              <td class="py-1.5 text-right tabular-nums text-[var(--text-secondary)]">
                {row.csat_avg ?? '—'}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
      <p class="text-[10px] italic text-[var(--text-secondary)]">
        O CSAT calcula a média das pesquisas respondidas de cada agente (1 a 5 estrelas) na janela ativa. Tickets sem resposta de pesquisa são simplesmente excluídos.
      </p>
    {/if}
  </section>
</div>
