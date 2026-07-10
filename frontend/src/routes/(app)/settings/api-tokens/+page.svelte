<script>
  import { enhance } from '$app/forms';
  import { invalidateAll } from '$app/navigation';
  import { toast } from 'svelte-sonner';
  import {
    Plus,
    Copy,
    Check,
    Trash2,
    KeyRound,
    ChevronDown,
    ChevronRight,
    TriangleAlert
  } from '@lucide/svelte';
  import { PageHeader } from '$lib/components/layout';
  import { Button } from '$lib/components/ui/button/index.js';
  import { Input } from '$lib/components/ui/input/index.js';
  import { Label } from '$lib/components/ui/label/index.js';
  import * as Table from '$lib/components/ui/table/index.js';
  import { Badge } from '$lib/components/ui/badge/index.js';

  /** @type {{ data: any, form: any }} */
  let { data, form } = $props();

  const tokens = $derived(data.tokens || []);
  // Real, ready-to-paste API host (e.g. https://api.bottlecrm.io). The MCP
  // client appends /api/... itself, so this is exactly BCRM_BASE_URL.
  const baseUrl = $derived(data.baseUrl || 'https://api.bottlecrm.io');

  let formName = $state('');
  let formExpiresAt = $state('');
  let creating = $state(false);

  // Copy-once panel state — populated only from the create action result.
  let copied = $state(false);
  /** @type {string} */
  let confirmingId = $state('');
  let helpOpen = $state(false);
  let configCopied = $state(false);
  let selectedClient = $state('claude');

  // The just-created raw token if we have it, else a paste-your-token hint. We
  // can only ever show the real token in the same response that created it.
  const tokenValue = $derived(form?.created?.token || 'bcrm_pat_…paste-your-token');

  /**
   * MCP clients we give a ready-to-paste config for. Claude Desktop, Cursor and
   * Gemini CLI share the identical `mcpServers` JSON schema (only the config
   * file differs); Codex CLI uses TOML.
   */
  const CLIENTS = [
    { id: 'claude', label: 'Claude Desktop', lang: 'json', file: 'claude_desktop_config.json — Settings → Developer → Edit Config' },
    { id: 'cursor', label: 'Cursor', lang: 'json', file: '~/.cursor/mcp.json (global) or .cursor/mcp.json (per project)' },
    { id: 'codex', label: 'Codex CLI', lang: 'toml', file: '~/.codex/config.toml' },
    { id: 'gemini', label: 'Gemini CLI', lang: 'json', file: '~/.gemini/settings.json' }
  ];

  /** @param {string} base @param {string} token */
  function jsonConfig(base, token) {
    return `{
  "mcpServers": {
    "bottlecrm": {
      "command": "uvx",
      "args": ["bcrm-mcp"],
      "env": {
        "BCRM_BASE_URL": "${base}",
        "BCRM_TOKEN": "${token}"
      }
    }
  }
}`;
  }

  /** @param {string} base @param {string} token */
  function tomlConfig(base, token) {
    return `[mcp_servers.bottlecrm]
command = "uvx"
args = ["bcrm-mcp"]

[mcp_servers.bottlecrm.env]
BCRM_BASE_URL = "${base}"
BCRM_TOKEN = "${token}"`;
  }

  const selectedClientMeta = $derived(
    CLIENTS.find((c) => c.id === selectedClient) || CLIENTS[0]
  );
  const configSnippet = $derived(
    selectedClientMeta.lang === 'toml'
      ? tomlConfig(baseUrl, tokenValue)
      : jsonConfig(baseUrl, tokenValue)
  );

  $effect(() => {
    if (form?.created?.token) {
      // Reset the create form after a successful creation.
      formName = '';
      formExpiresAt = '';
      copied = false;
      // Surface the connect instructions immediately — the config now carries
      // the real token, which the user can only copy from this one response.
      helpOpen = true;
    } else if (form?.revoked) {
      toast.success('Token revogado');
      confirmingId = '';
    } else if (form?.error) {
      const message = typeof form.error === 'string' ? form.error : JSON.stringify(form.error);
      toast.error(message);
    }
  });

  /** @param {string} value */
  async function copyToClipboard(value) {
    try {
      await navigator.clipboard.writeText(value);
      copied = true;
      toast.success('Token copiado para a área de transferência');
      setTimeout(() => (copied = false), 2000);
    } catch {
      toast.error('Não foi possível copiar — selecione e copie manualmente');
    }
  }

  /** @param {string} value */
  async function copyConfig(value) {
    try {
      await navigator.clipboard.writeText(value);
      configCopied = true;
      toast.success('Configuração copiada para a área de transferência');
      setTimeout(() => (configCopied = false), 2000);
    } catch {
      toast.error('Não foi possível copiar — selecione e copie manualmente');
    }
  }

  /** @param {string | null | undefined} value */
  function formatDate(value) {
    if (!value) return 'Never';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return 'Never';
    return d.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  /** @param {any} token */
  function isRevoked(token) {
    return !!token.revoked_at;
  }
</script>

<svelte:head>
  <title>Tokens de API - Configurações - BottleCRM</title>
</svelte:head>

<PageHeader
  title="Tokens de API"
  subtitle="Conecte seu agente de IA ao BottleCRM. Os tokens agem como você e herdam seu papel."
/>

<div class="flex-1 p-4 md:p-6 lg:p-8">
  <div class="mx-auto max-w-4xl space-y-6">
    {#if data.loadError}
      <div
        class="rounded-lg border border-[var(--color-danger-default)] bg-[var(--color-danger-light)] p-4 text-sm text-[var(--color-danger-default)]"
      >
        {data.loadError}
      </div>
    {/if}

    <!-- Copy-once panel: only shown immediately after a create action. -->
    {#if form?.created?.token}
      <section
        class="rounded-lg border border-amber-300 bg-amber-50 p-4 dark:border-amber-700 dark:bg-amber-900/30"
      >
        <div class="flex items-start gap-2">
          <TriangleAlert class="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div class="min-w-0 flex-1 space-y-2">
            <h2 class="text-sm font-medium text-amber-900 dark:text-amber-200">
              Token “{form.created.name}” created
            </h2>
            <p class="text-sm text-amber-800 dark:text-amber-300">
              Copie este token agora — você não poderá vê-lo novamente.
            </p>
            <div class="flex items-center gap-2">
              <code
                class="min-w-0 flex-1 overflow-x-auto rounded-md border border-amber-300 bg-white px-3 py-2 font-mono text-xs text-[var(--text-primary)] dark:border-amber-700 dark:bg-slate-900"
              >
                {form.created.token}
              </code>
              <Button
                type="button"
                size="sm"
                class="gap-1"
                onclick={() => copyToClipboard(form.created.token)}
              >
                {#if copied}
                  <Check class="h-4 w-4" />
                  Copiado
                {:else}
                  <Copy class="h-4 w-4" />
                  Copiar
                {/if}
              </Button>
            </div>
          </div>
        </div>
      </section>
    {/if}

    <!-- Create token -->
    <section class="rounded-lg border border-[var(--border-default)] bg-[var(--surface-default)]">
      <header class="border-b border-[var(--border-default)] p-4">
        <h2 class="text-base font-medium text-[var(--text-primary)]">Criar token</h2>
        <p class="text-sm text-[var(--text-secondary)]">
          Dê ao token um nome reconhecível. Defina uma expiração opcional ou deixe em branco para um token que nunca expira.
        </p>
      </header>
      <form
        method="POST"
        action="?/create"
        use:enhance={() => {
          creating = true;
          return async ({ update }) => {
            await update({ reset: false });
            creating = false;
            await invalidateAll();
          };
        }}
        class="flex flex-col gap-4 p-4 sm:flex-row sm:items-end"
      >
        <div class="flex-1 space-y-1.5">
          <Label for="name">Nome *</Label>
          <Input id="name" name="name" required bind:value={formName} placeholder="Meu agente de IA" />
        </div>
        <div class="space-y-1.5">
          <Label for="expires_at">Expira (opcional)</Label>
          <Input id="expires_at" name="expires_at" type="date" bind:value={formExpiresAt} />
        </div>
        <Button type="submit" class="gap-2" disabled={creating}>
          <Plus class="h-4 w-4" />
          {creating ? 'Criando…' : 'Criar token'}
        </Button>
      </form>
    </section>

    <!-- Existing tokens -->
    <section class="rounded-lg border border-[var(--border-default)] bg-[var(--surface-default)]">
      <header class="border-b border-[var(--border-default)] p-4">
        <h2 class="text-base font-medium text-[var(--text-primary)]">Seus tokens</h2>
        <p class="text-sm text-[var(--text-secondary)]">
          Tokens que você criou. Revogue qualquer token que não use mais.
        </p>
      </header>

      {#if tokens.length === 0}
        <div class="p-6 text-center text-sm text-[var(--text-secondary)]">
          Nenhum token ainda. Crie um acima para conectar seu agente de IA.
        </div>
      {:else}
        <Table.Root>
          <Table.Header>
            <Table.Row>
              <Table.Head>Nome</Table.Head>
              <Table.Head>Prefixo</Table.Head>
              <Table.Head>Último uso</Table.Head>
              <Table.Head>Expira</Table.Head>
              <Table.Head>Criado</Table.Head>
              <Table.Head>Status</Table.Head>
              <Table.Head class="text-right">Ações</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {#each tokens as token (token.id)}
              <Table.Row>
                <Table.Cell class="font-medium text-[var(--text-primary)]">
                  {token.name}
                </Table.Cell>
                <Table.Cell>
                  <code class="font-mono text-xs text-[var(--text-secondary)]">
                    {token.token_prefix}
                  </code>
                </Table.Cell>
                <Table.Cell class="text-sm text-[var(--text-secondary)]">
                  {formatDate(token.last_used_at)}
                </Table.Cell>
                <Table.Cell class="text-sm text-[var(--text-secondary)]">
                  {formatDate(token.expires_at)}
                </Table.Cell>
                <Table.Cell class="text-sm text-[var(--text-secondary)]">
                  {formatDate(token.created_at)}
                </Table.Cell>
                <Table.Cell>
                  {#if isRevoked(token)}
                    <Badge variant="secondary">Revogado</Badge>
                  {:else}
                    <Badge variant="outline">Ativo</Badge>
                  {/if}
                </Table.Cell>
                <Table.Cell class="text-right">
                  {#if !isRevoked(token)}
                    {#if confirmingId === token.id}
                      <form
                        method="POST"
                        action="?/revoke"
                        use:enhance={() => {
                          return async ({ update }) => {
                            await update({ reset: false });
                            await invalidateAll();
                          };
                        }}
                        class="inline-flex items-center gap-1"
                      >
                        <input type="hidden" name="id" value={token.id} />
                        <Button type="submit" variant="destructive" size="sm" class="gap-1">
                          <Check class="h-3.5 w-3.5" />
                          Confirm
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onclick={() => (confirmingId = '')}
                        >
                          Cancelar
                        </Button>
                      </form>
                    {:else}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        class="gap-1 text-[var(--color-danger-default)]"
                        onclick={() => (confirmingId = token.id)}
                      >
                        <Trash2 class="h-3.5 w-3.5" />
                        Revoke
                      </Button>
                    {/if}
                  {:else}
                    <span class="text-xs text-[var(--text-secondary)]">—</span>
                  {/if}
                </Table.Cell>
              </Table.Row>
            {/each}
          </Table.Body>
        </Table.Root>
      {/if}
    </section>

    <!-- Help: connect your AI -->
    <section class="rounded-lg border border-[var(--border-default)] bg-[var(--surface-default)]">
      <button
        type="button"
        onclick={() => (helpOpen = !helpOpen)}
        class="flex w-full items-center gap-2 p-4 text-left"
      >
        {#if helpOpen}
          <ChevronDown class="h-4 w-4 text-[var(--text-secondary)]" />
        {:else}
          <ChevronRight class="h-4 w-4 text-[var(--text-secondary)]" />
        {/if}
        <KeyRound class="h-4 w-4 text-[var(--text-secondary)]" />
        <span class="text-base font-medium text-[var(--text-primary)]"> Conecte sua IA </span>
      </button>
      {#if helpOpen}
        <div class="space-y-3 border-t border-[var(--border-default)] p-4">
          <!-- Client picker -->
          <div class="flex flex-wrap gap-2">
            {#each CLIENTS as client (client.id)}
              <Button
                type="button"
                size="sm"
                variant={selectedClient === client.id ? 'default' : 'outline'}
                onclick={() => (selectedClient = client.id)}
              >
                {client.label}
              </Button>
            {/each}
          </div>

          <p class="text-sm text-[var(--text-secondary)]">
            Adicione isto a
            <code class="font-mono text-xs text-[var(--text-primary)]">{selectedClientMeta.file}</code
            >, depois reinicie o {selectedClientMeta.label}.
            {#if form?.created?.token}
              O token abaixo é seu — ele é mostrado apenas esta vez.
            {:else}
              Substitua <code class="font-mono text-xs">BCRM_TOKEN</code> por um token que você criou acima.
            {/if}
          </p>

          <div class="relative">
            <Button
              type="button"
              size="sm"
              variant="outline"
              class="absolute right-2 top-2 gap-1"
              onclick={() => copyConfig(configSnippet)}
            >
              {#if configCopied}
                <Check class="h-3.5 w-3.5" />
                Copiado
              {:else}
                <Copy class="h-3.5 w-3.5" />
                Copiar
              {/if}
            </Button>
            <pre
              class="overflow-x-auto rounded-md border border-[var(--border-default)] bg-[var(--surface-muted)] p-3 pr-20 font-mono text-xs text-[var(--text-primary)]">{configSnippet}</pre>
          </div>

          <p class="text-xs text-[var(--text-secondary)]">
            Requer o <a
              href="https://docs.astral.sh/uv/"
              target="_blank"
              rel="noopener noreferrer"
              class="underline">uv</a
            >
            (fornece o <code class="font-mono">uvx</code>) na sua máquina. O agente age como você e
            herda seu papel — ele não pode ver nem fazer nada que você não possa.
          </p>
        </div>
      {/if}
    </section>
  </div>
</div>
