<script setup>
import AdminSkeleton from '@/components/admin/AdminSkeleton.vue';
import { Plus } from '@lucide/vue';
import { PRODUCT_CRITERIA_LABEL } from '@survei/shared/constants.js';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/vue-query';
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { vReveal } from '@/directives/reveal.js';

import {
  createProduct,
  deleteProduct,
  listProducts,
  updateProduct,
  uploadProductPhoto,
} from '@/api/admin/products.js';
import ProductFilters from '@/components/admin/products/ProductFilters.vue';
import ProductForm from '@/components/admin/products/ProductForm.vue';
import ProductTable from '@/components/admin/products/ProductTable.vue';
import {
  emptyProductFilters,
  emptyProductForm,
  formFromProduct,
  productFormError,
  productPayload,
  productQuery,
} from '@/components/admin/products/product-form.js';
import ConfirmDialog from '@/components/common/ConfirmDialog.vue';
import { Button } from '@/components/ui/button';
import { useAutoApply } from '@/composables/useAutoApply.js';
import { useConfirmDialog } from '@/composables/useConfirmDialog.js';

const queryClient = useQueryClient();
const filters = ref(emptyProductFilters());
const applied = ref(productQuery(filters.value, 1));
const {
  data,
  isPending,
  error: loadError,
} = useQuery({
  queryKey: computed(() => ['admin-products', applied.value]),
  queryFn: () => listProducts(applied.value),
  placeholderData: keepPreviousData,
});
const { state: confirmState, confirm, settle } = useConfirmDialog();

const products = computed(() => data.value?.products ?? []);
const summary = computed(() => data.value?.summary ?? null);
const page = computed(() => applied.value.page);
const totalPages = computed(() => data.value?.pagination?.totalPages ?? 1);
const total = computed(() => data.value?.pagination?.total ?? 0);
// Pilihan filter dari seluruh produk (server), bukan hanya halaman/hasil filter yang tampil.
const kategoriOptions = computed(() => data.value?.filterOptions?.kategori ?? []);
const grupOptions = computed(() => data.value?.filterOptions?.grup ?? []);
const kriteriaSummary = computed(() =>
  Object.entries(summary.value?.byKriteria ?? {})
    .map(([key, count]) => ({ key, label: PRODUCT_CRITERIA_LABEL[key] ?? key, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'id')),
);

const error = ref(null);
const notice = ref(null);
const showForm = ref(false);
const editingId = ref(null);
const form = ref(emptyProductForm());
const saving = ref(false);
const uploading = ref(false);

const reload = () => queryClient.invalidateQueries({ queryKey: ['admin-products'] });
const goTo = (p) => (applied.value = { ...applied.value, page: p });

const applyFilters = useAutoApply(
  filters,
  Object.keys(emptyProductFilters()),
  () => (applied.value = productQuery(filters.value, 1)),
);

function resetFilters() {
  filters.value = emptyProductFilters();
  applyFilters();
}

function openCreate() {
  editingId.value = null;
  form.value = emptyProductForm();
  showForm.value = true;
  notice.value = null;
}

function openEdit(p) {
  editingId.value = p.id;
  form.value = formFromProduct(p);
  showForm.value = true;
  notice.value = null;
}

function closeForm() {
  showForm.value = false;
  editingId.value = null;
}

async function save() {
  error.value = productFormError(form.value);
  notice.value = null;
  if (error.value) return;
  saving.value = true;
  try {
    const payload = productPayload(form.value, { editing: Boolean(editingId.value) });
    if (editingId.value) await updateProduct(editingId.value, payload);
    else await createProduct(payload);
    notice.value = 'Produk berhasil disimpan.';
    closeForm();
    await reload();
  } catch (err) {
    error.value = err.message ?? 'Gagal menyimpan produk.';
  } finally {
    saving.value = false;
  }
}

async function upload(file) {
  error.value = null;
  notice.value = null;
  uploading.value = true;
  try {
    const result = await uploadProductPhoto(editingId.value, file);
    form.value.fotoUrl = result.fotoUrl;
    notice.value = 'Foto produk berhasil diunggah.';
    await reload();
  } catch (err) {
    error.value = err.message ?? 'Gagal upload foto.';
  } finally {
    uploading.value = false;
  }
}

async function remove(p) {
  const ok = await confirm({
    title: `Hapus produk ${p.kode}?`,
    description: `Nonaktifkan/hapus produk ${p.kode} (${p.nama})? Produk akan di-soft-delete.`,
    confirmLabel: 'Hapus',
    destructive: true,
  });
  if (!ok) return;
  error.value = null;
  notice.value = null;
  try {
    await deleteProduct(p.id);
    notice.value = `Produk ${p.kode} dinonaktifkan.`;
    await reload();
  } catch (err) {
    error.value = err.message ?? 'Gagal menghapus produk.';
  }
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold tracking-tight">Manajemen Produk</h1>
        <p class="max-w-3xl text-sm text-muted-foreground">
          Kelola katalog produk, harga, foto, dan status aktif.
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <RouterLink
          to="/admin/produk/impor"
          class="inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-medium hover:bg-muted"
        >
          Impor Excel/CSV
        </RouterLink>
        <RouterLink
          to="/admin/produk/foto-massal"
          class="inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-medium hover:bg-muted"
        >
          Unggah foto massal
        </RouterLink>
        <Button class="min-h-11" @click="openCreate">
          <Plus class="mr-2 size-4" /> Tambah produk
        </Button>
      </div>
    </div>

    <div v-if="summary" v-reveal class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div class="rounded-xl border bg-card p-4">
        <p class="text-xs text-muted-foreground">Total produk (aktif + nonaktif)</p>
        <p class="text-2xl font-semibold">{{ summary.total }}</p>
      </div>
      <div class="rounded-xl border bg-card p-4">
        <p class="text-xs text-muted-foreground">Aktif, tampil di katalog semua responden</p>
        <p class="text-2xl font-semibold">{{ summary.totalActive }}</p>
      </div>
      <div class="rounded-xl border bg-card p-4 sm:col-span-2">
        <p class="text-xs text-muted-foreground">Per kriteria</p>
        <ul
          v-if="kriteriaSummary.length"
          class="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs leading-relaxed"
          aria-label="Jumlah produk per kriteria"
        >
          <li v-for="item in kriteriaSummary" :key="item.key">
            {{ item.label }} <span class="ml-0.5 font-semibold">{{ item.count }}</span>
          </li>
        </ul>
        <p v-else class="mt-1 text-xs">-</p>
      </div>
    </div>

    <ProductFilters
      v-model="filters"
      :kategori-options="kategoriOptions"
      :grup-options="grupOptions"
      @reset="resetFilters"
    />

    <div
      v-if="error || loadError"
      class="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
      role="alert"
    >
      {{ error ?? loadError?.message ?? 'Gagal memuat produk.' }}
    </div>
    <div
      v-if="notice"
      class="rounded-xl border border-success/40 bg-success/10 p-3 text-sm text-success"
      role="status"
    >
      {{ notice }}
    </div>

    <ProductForm
      v-if="showForm"
      v-model="form"
      :editing="Boolean(editingId)"
      :saving="saving"
      :uploading="uploading"
      @save="save"
      @cancel="closeForm"
      @upload="upload"
    />

    <div v-reveal class="rounded-xl border bg-card">
      <AdminSkeleton v-if="isPending" label="Memuat produk..." variant="table" :rows="6" />
      <p v-else-if="products.length === 0" class="p-6 text-sm text-muted-foreground">
        {{
          summary?.total ? 'Tidak ada produk yang cocok dengan filter ini.' : 'Belum ada produk.'
        }}
      </p>
      <ProductTable v-else :products="products" @edit="openEdit" @remove="remove" />
      <div class="flex items-center justify-between gap-3 border-t p-3 text-sm">
        <span class="text-muted-foreground">Total: {{ total }}</span>
        <div class="flex items-center gap-2">
          <Button variant="outline" size="sm" :disabled="page <= 1" @click="goTo(page - 1)">
            Sebelumnya
          </Button>
          <span>Hal {{ page }}/{{ totalPages }}</span>
          <Button
            variant="outline"
            size="sm"
            :disabled="page >= totalPages"
            @click="goTo(page + 1)"
          >
            Berikutnya
          </Button>
        </div>
      </div>
    </div>

    <ConfirmDialog :state="confirmState" @settle="settle" />
  </div>
</template>
