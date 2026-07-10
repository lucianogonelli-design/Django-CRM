<script>
  import { invalidateAll } from '$app/navigation';
  import { deserialize } from '$app/forms';
  import { toast } from 'svelte-sonner';
  import {
    Loader2,
    Upload,
    FileText,
    Download,
    CheckCircle2,
    AlertCircle
  } from '@lucide/svelte';
  import { Button } from '$lib/components/ui/button/index.js';
  import * as Dialog from '$lib/components/ui/dialog/index.js';

  /**
   * Two-step CSV import flow: upload → preview → confirm.
   * Network calls go to the SvelteKit form actions on contacts/+page.server.js,
   * which forward the multipart upload to Django.
   *
   * @type {{ open: boolean, onOpenChange?: (v: boolean) => void }}
   */
  let { open = $bindable(false), onOpenChange } = $props();

  /** @type {'select' | 'preview' | 'done'} */
  let step = $state('select');
  /** @type {File | null} */
  let file = $state(null);
  /** @type {HTMLInputElement | null} */
  let fileInputEl = $state(null);
  let dragOver = $state(false);
  let busy = $state(false);

  /** @type {{ summary: { total: number, valid: number, invalid: number }, valid: any[], errors: { row: number, field: string, message: string }[], header_error: string | null } | null} */
  let preview = $state(null);
  /** @type {string | null} */
  let formError = $state(null);
  /**
   * Per-row errors returned by the commit endpoint if the file changed
   * between preview and commit.
   * @type {{ row: number, field: string, message: string }[]}
   */
  let commitErrors = $state([]);

  /** @type {{ created: number, ids: string[] } | null} */
  let commitResult = $state(null);

  const TEMPLATE_HEADERS = [
    'first_name',
    'last_name',
    'email',
    'phone',
    'organization',
    'title',
    'department',
    'do_not_call',
    'linkedin_url',
    'address_line',
    'city',
    'state',
    'postcode',
    'country',
    'description',
    'account_name',
    'assigned_emails',
    'team_names',
    'tags'
  ];
  const TEMPLATE_EXAMPLE = [
    'Alice',
    'Smith',
    'alice@acme.test',
    '+1 (555) 123-4567',
    'Acme Corp',
    'VP of Sales',
    'Sales',
    'no',
    'https://linkedin.com/in/alice',
    '500 Main St',
    'Austin',
    'TX',
    '78701',
    'US',
    'Met at SaaStr 2024',
    'Acme Corp',
    'agent@yourco.com',
    'Sales',
    'vip;newsletter'
  ];

  function reset() {
    step = 'select';
    file = null;
    // Clearing the input's value lets the user re-pick the same filename
    // after editing the file on disk — without this, the browser dedupes
    // the change event and the drop zone appears unresponsive.
    if (fileInputEl) fileInputEl.value = '';
    preview = null;
    commitResult = null;
    commitErrors = [];
    formError = null;
    busy = false;
  }

  $effect(() => {
    if (!open) reset();
  });

  function downloadTemplate() {
    const csv = [
      TEMPLATE_HEADERS.join(','),
      TEMPLATE_EXAMPLE.map((v) => (v.includes(',') ? `"${v}"` : v)).join(',')
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'contacts-import-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  /** @param {{ row: number, field: string, message: string }[]} errs */
  function downloadErrorsList(errs) {
    if (!errs?.length) return;
    const rows = [['row', 'field', 'message'], ...errs.map((e) => [e.row, e.field, e.message])];
    const csv = rows
      .map((r) => r.map((c) => (String(c).includes(',') ? `"${c}"` : String(c))).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'contacts-import-errors.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  /** @param {Event & { currentTarget: HTMLInputElement }} e */
  function onFileChange(e) {
    const f = e.currentTarget.files?.[0];
    if (f) file = f;
  }

  /** @param {DragEvent} e */
  function onDrop(e) {
    e.preventDefault();
    dragOver = false;
    const f = e.dataTransfer?.files?.[0];
    if (f) file = f;
  }

  async function submitPreview() {
    if (!file) return;
    formError = null;
    commitErrors = [];
    busy = true;
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('?/importPreview', { method: 'POST', body: fd });
      const result = /** @type {any} */ (deserialize(await res.text()));
      if (result.type === 'failure') {
        formError = String(result.data?.importError || 'Falha na prévia');
        return;
      }
      if (result.type === 'success' && result.data?.importPreview) {
        preview = result.data.importPreview;
        if (preview?.header_error) {
          formError = preview.header_error;
          return;
        }
        step = 'preview';
      } else {
        formError = 'Resposta inesperada do servidor';
      }
    } catch (err) {
      formError = err instanceof Error ? err.message : 'Falha na prévia';
    } finally {
      busy = false;
    }
  }

  async function submitCommit() {
    if (!file || !preview || preview.errors.length > 0) return;
    commitErrors = [];
    busy = true;
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('?/importCommit', { method: 'POST', body: fd });
      const result = /** @type {any} */ (deserialize(await res.text()));
      if (result.type === 'failure') {
        formError = String(result.data?.importError || 'Falha na importação');
        const errs = result.data?.importErrors;
        if (Array.isArray(errs) && errs.length) {
          commitErrors = errs;
        }
        return;
      }
      if (result.type === 'success' && result.data?.importCommit) {
        commitResult = result.data.importCommit;
        step = 'done';
        await invalidateAll();
        const n = commitResult?.created ?? 0;
        toast.success(`Imported ${n} contact${n === 1 ? '' : 's'}`);
      }
    } catch (err) {
      formError = err instanceof Error ? err.message : 'Falha na importação';
    } finally {
      busy = false;
    }
  }
</script>

<Dialog.Root bind:open onOpenChange={(v) => onOpenChange?.(v)}>
  <Dialog.Content class="sm:max-w-3xl">
    <Dialog.Header>
      <Dialog.Title class="flex items-center gap-2">
        <Upload class="h-4 w-4" />
        Importar contatos de CSV
      </Dialog.Title>
      <Dialog.Description>
        Envie um CSV de contatos. Validaremos cada linha — incluindo duplicatas por e-mail, telefone e nome — antes de gravar qualquer coisa.
      </Dialog.Description>
    </Dialog.Header>

    {#if step === 'select'}
      <div class="space-y-4">
        <button
          type="button"
          class="block w-full rounded-lg border-2 border-dashed border-[var(--border-default)] bg-[var(--surface-muted)] p-6 text-left transition-colors hover:bg-[var(--surface-default)] {dragOver ? 'border-[var(--color-primary-default)] bg-[var(--surface-default)]' : ''}"
          ondragover={(e) => {
            e.preventDefault();
            dragOver = true;
          }}
          ondragleave={() => (dragOver = false)}
          ondrop={onDrop}
          onclick={() => document.getElementById('contact-import-file')?.click()}
        >
          <div class="flex items-center gap-3">
            <FileText class="h-8 w-8 shrink-0 text-[var(--text-secondary)]" />
            <div class="min-w-0">
              {#if file}
                <p class="truncate text-sm font-medium">{file.name}</p>
                <p class="text-xs text-[var(--text-secondary)]">
                  {(file.size / 1024).toFixed(1)} KB · clique para substituir ou solte outro arquivo
                </p>
              {:else}
                <p class="text-sm font-medium">Solte um arquivo CSV aqui ou clique para escolher</p>
                <p class="text-xs text-[var(--text-secondary)]">somente .csv, até 5 MB</p>
              {/if}
            </div>
          </div>
        </button>
        <input
          bind:this={fileInputEl}
          id="contact-import-file"
          type="file"
          accept=".csv"
          class="hidden"
          onchange={onFileChange}
        />

        <div class="rounded-lg border border-[var(--border-default)] bg-[var(--surface-muted)] p-3 text-xs">
          <p class="font-medium">Formato CSV</p>
          <p class="mt-1 text-[var(--text-secondary)]">
            Cabeçalhos obrigatórios: <code class="rounded bg-[var(--surface-default)] px-1">first_name</code>,
            <code class="rounded bg-[var(--surface-default)] px-1">last_name</code>.
            Opcionais: email, phone, organization, title, department, do_not_call (yes/no),
            linkedin_url, address_line, city, state, postcode, country (código de 2 letras),
            description, account_name, assigned_emails, team_names, tags
            (separados por ponto e vírgula nos três últimos).
          </p>
          <p class="mt-1 text-[var(--text-secondary)]">
            Duplicatas: linhas com e-mail ou telefone já usados (na sua organização ou antes no arquivo) são sinalizadas. Duas pessoas com o mesmo nome só são permitidas se pelo menos uma tiver e-mail ou telefone para diferenciá-las.
          </p>
          <button
            type="button"
            class="mt-2 inline-flex items-center gap-1 text-[var(--color-primary-default)] hover:underline"
            onclick={downloadTemplate}
          >
            <Download class="h-3.5 w-3.5" />Baixar modelo de CSV
          </button>
        </div>

        {#if formError}
          <div class="flex items-start gap-2 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800">
            <AlertCircle class="h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        {/if}
      </div>

      <Dialog.Footer>
        <Button type="button" variant="outline" onclick={() => (open = false)}>
          Cancelar
        </Button>
        <Button type="button" disabled={!file || busy} onclick={submitPreview}>
          {#if busy}<Loader2 class="mr-1 h-3.5 w-3.5 animate-spin" />{/if}
          Prévia
        </Button>
      </Dialog.Footer>
    {:else if step === 'preview' && preview}
      {@const hasErrors = preview.errors.length > 0}
      <div class="space-y-4">
        <div class="flex flex-wrap items-center gap-2">
          <span class="inline-flex items-center gap-1 rounded-full bg-[var(--surface-muted)] px-3 py-1 text-xs font-medium">
            Total: {preview.summary.total}
          </span>
          <span class="inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-800">
            <CheckCircle2 class="h-3.5 w-3.5" />Valid: {preview.summary.valid}
          </span>
          {#if preview.summary.invalid > 0}
            <span class="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-800">
              <AlertCircle class="h-3.5 w-3.5" />Invalid: {preview.summary.invalid}
            </span>
          {/if}
        </div>

        {#if preview.valid.length > 0}
          <div class="max-h-48 overflow-auto rounded-md border border-[var(--border-default)]">
            <table class="w-full text-xs">
              <thead class="sticky top-0 bg-[var(--surface-muted)]">
                <tr>
                  <th class="px-2 py-1 text-left font-medium">#</th>
                  <th class="px-2 py-1 text-left font-medium">Nome</th>
                  <th class="px-2 py-1 text-left font-medium">E-mail</th>
                  <th class="px-2 py-1 text-left font-medium">Telefone</th>
                  <th class="px-2 py-1 text-left font-medium">Empresa</th>
                </tr>
              </thead>
              <tbody>
                {#each preview.valid.slice(0, 20) as row (row.row)}
                  <tr class="border-t border-[var(--border-default)]">
                    <td class="px-2 py-1 text-[var(--text-secondary)]">{row.row}</td>
                    <td class="max-w-[160px] truncate px-2 py-1">
                      {row.first_name} {row.last_name}
                    </td>
                    <td class="max-w-[180px] truncate px-2 py-1 text-[var(--text-secondary)]">
                      {row.email || '—'}
                    </td>
                    <td class="max-w-[140px] truncate px-2 py-1 text-[var(--text-secondary)]">
                      {row.phone || '—'}
                    </td>
                    <td class="max-w-[140px] truncate px-2 py-1 text-[var(--text-secondary)]">
                      {row.organization || '—'}
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
            {#if preview.valid.length > 20}
              <div class="border-t border-[var(--border-default)] bg-[var(--surface-muted)] px-2 py-1 text-center text-[10px] text-[var(--text-secondary)]">
                Mostrando as primeiras 20 de {preview.valid.length} linhas válidas
              </div>
            {/if}
          </div>
        {/if}

        {#if hasErrors}
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <p class="text-sm font-medium text-red-800">
                {preview.errors.length} erro{preview.errors.length === 1 ? '' : 's'} — corrija o CSV antes de importar
              </p>
              <button
                type="button"
                class="inline-flex items-center gap-1 text-xs text-[var(--color-primary-default)] hover:underline"
                onclick={() => downloadErrorsList(preview?.errors ?? [])}
              >
                <Download class="h-3 w-3" />Download errors
              </button>
            </div>
            <div class="max-h-40 overflow-auto rounded-md border border-red-200 bg-red-50">
              <table class="w-full text-xs">
                <thead class="sticky top-0 bg-red-100">
                  <tr>
                    <th class="px-2 py-1 text-left font-medium">Linha</th>
                    <th class="px-2 py-1 text-left font-medium">Campo</th>
                    <th class="px-2 py-1 text-left font-medium">Problema</th>
                  </tr>
                </thead>
                <tbody>
                  {#each preview.errors as err (`${err.row}-${err.field}-${err.message}`)}
                    <tr class="border-t border-red-200">
                      <td class="px-2 py-1 font-mono">{err.row}</td>
                      <td class="px-2 py-1">{err.field}</td>
                      <td class="px-2 py-1">{err.message}</td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          </div>
        {/if}

        {#if commitErrors.length > 0}
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <p class="text-sm font-medium text-red-800">
                O servidor rejeitou {commitErrors.length} linha{commitErrors.length === 1 ? '' : 's'} durante a importação — o arquivo pode ter mudado desde a prévia
              </p>
              <button
                type="button"
                class="inline-flex items-center gap-1 text-xs text-[var(--color-primary-default)] hover:underline"
                onclick={() => downloadErrorsList(commitErrors)}
              >
                <Download class="h-3 w-3" />Download errors
              </button>
            </div>
            <div class="max-h-40 overflow-auto rounded-md border border-red-200 bg-red-50">
              <table class="w-full text-xs">
                <thead class="sticky top-0 bg-red-100">
                  <tr>
                    <th class="px-2 py-1 text-left font-medium">Linha</th>
                    <th class="px-2 py-1 text-left font-medium">Campo</th>
                    <th class="px-2 py-1 text-left font-medium">Problema</th>
                  </tr>
                </thead>
                <tbody>
                  {#each commitErrors as err (`${err.row}-${err.field}-${err.message}`)}
                    <tr class="border-t border-red-200">
                      <td class="px-2 py-1 font-mono">{err.row}</td>
                      <td class="px-2 py-1">{err.field}</td>
                      <td class="px-2 py-1">{err.message}</td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          </div>
        {/if}

        {#if formError}
          <div class="flex items-start gap-2 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800">
            <AlertCircle class="h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        {/if}
      </div>

      <Dialog.Footer>
        <Button type="button" variant="outline" onclick={() => reset()}>
          Voltar
        </Button>
        <Button
          type="button"
          disabled={hasErrors || preview.summary.valid === 0 || busy}
          onclick={submitCommit}
        >
          {#if busy}<Loader2 class="mr-1 h-3.5 w-3.5 animate-spin" />{/if}
          Import {preview.summary.valid} contact{preview.summary.valid === 1 ? '' : 's'}
        </Button>
      </Dialog.Footer>
    {:else if step === 'done' && commitResult}
      <div class="space-y-4 py-2">
        <div class="flex items-center gap-3 rounded-lg border border-green-200 bg-green-50 p-4">
          <CheckCircle2 class="h-6 w-6 text-green-700" />
          <div>
            <p class="text-sm font-medium text-green-900">
              Imported {commitResult.created} contact{commitResult.created === 1 ? '' : 's'}
            </p>
            <p class="text-xs text-green-800">
              A lista de contatos foi atualizada.
            </p>
          </div>
        </div>
      </div>
      <Dialog.Footer>
        <Button type="button" onclick={() => (open = false)}>Fechar</Button>
      </Dialog.Footer>
    {/if}
  </Dialog.Content>
</Dialog.Root>
