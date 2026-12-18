<script setup>
import AdminSkeleton from '@/components/admin/AdminSkeleton.vue';
import { Plus } from '@lucide/vue';
import { PRODUCT_CRITERIA_LABEL } from '@survei/shared/constants.js';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/vue-query';
import { computed, nextTick, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { toast } from 'vue-sonner';
import { vReveal } from '@/directives/reveal.js';

import {
  createProduct,
  deleteProduct,
  listProducts,
  updateProduct,
  uploadProductPhoto,
} from '@/api/admin/products.js';
import AdminPagination from '@/components/admin/AdminPagination.vue';
import ExpandTransition from '@/components/admin/ExpandTransition.vue';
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
import ErrorState from '@/components/common/ErrorState.vue';
import { Button } from '@/components/ui/button';
import { useAutoApply } from '@/composables/useAutoApply.js';
import { useConfirmDialog } from '@/composables/useConfirmDialog.js';

const queryClient = useQueryClient();
const filters = ref(emptyProductFilters());
const applied = ref(productQuery(filters.value, 1));
const {
  data,
  isPending,
  isPlaceholderData,
  error: loadError,
  refetch,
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
const pageSize = computed(() => data.value?.pagination?.pageSize ?? 20);
// Pilihan filter dari seluruh produk (server), bukan hanya halaman/hasil filter yang tampil.
const kategoriOptions = computed(() => data.value?.filterOptions?.kategori ?? []);
const grupOptions = computed(() => data.value?.filterOptions?.grup ?? []);
const kriteriaSummary = computed(() =>
  Object.entries(summary.value?.byKriteria ?? {})
    .map(([key, count]) => ({ key, label: PRODUCT_CRITERIA_LABEL[key] ?? key, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'id')),
);

// Galat validasi form tetap sebagai banner (dekat form, tidak hilang sendiri); hasil aksi lewat toast.
const error = ref(null);
const showForm = ref(false);
const formRef = ref(null);
// Elemen yang membuka form (tombol Tambah atau Edit di baris), tempat fokus kembali saat form ditutup.
let formOpener = null;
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
  formOpener = document.activeElement;
  editingId.value = null;
  form.value = emptyProductForm();
  error.value = null;
  showForm.value = true;
}

function openEdit(p) {
  formOpener = document.activeElement;
  editingId.value = p.id;
  form.value = formFromProduct(p);
  error.value = null;
  showForm.value = true;
}

function closeForm() {
  showForm.value = false;
  editingId.value = null;
  error.value = null;
  // Fokus kembali ke pembuka form; baris bisa tergambar ulang setelah simpan, jadi cek dulu.
  const opener = formOpener;
  formOpener = null;
  nextTick(() => opener?.isConnected && opener.focus());
}

async function save() {
  error.value = productFormError(form.value);
  if (error.value) return;
  saving.value = true;
  try {
    const payload = productPayload(form.value, { editing: Boolean(editingId.value) });
    if (editingId.value) await updateProduct(editingId.value, payload);
    else await createProduct(payload);
    toast.success('Produk berhasil disimpan.');
    closeForm();
    await reload();
  } catch (err) {
    toast.error(err.message ?? 'Gagal menyimpan produk.');
  } finally {
    saving.value = false;
  }
}

async function upload(file) {
  error.value = null;
  uploading.value = true;
  try {
    const result = await uploadProductPhoto(editingId.value, file);
    form.value.fotoUrl = result.fotoUrl;
    toast.success('Foto produk berhasil diunggah.');
    await reload();
  } catch (err) {
    toast.error(err.message ?? 'Gagal upload foto.');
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
  try {
    await deleteProduct(p.id);
    toast.success(`Produk ${p.kode} dinonaktifkan.`);
    await reload();
  } catch (err) {
    toast.error(err.message ?? 'Gagal menghapus produk.');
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
      v-if="error"
      class="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
      role="alert"
    >
      {{ error }}
    </div>

    <ExpandTransition :open="showForm" @opened="formRef?.focus()">
      <ProductForm
        ref="formRef"
        v-model="form"
        :editing="Boolean(editingId)"
        :saving="saving"
        :uploading="uploading"
        @save="save"
        @cancel="closeForm"
        @upload="upload"
      />
    </ExpandTransition>

    <div v-reveal class="rounded-xl border bg-card">
      <div class="stale-fade" :aria-busy="isPlaceholderData ? 'true' : 'false'">
        <AdminSkeleton v-if="isPending" label="Memuat produk..." variant="table" :rows="6" />
        <ErrorState
          v-else-if="loadError && !data"
          class="p-6 text-sm"
          title="Daftar produk belum bisa dimuat"
          :message="loadError.message ?? 'Server tidak menjawab.'"
          @retry="refetch()"
        />
        <p v-else-if="products.length === 0" class="p-6 text-sm text-muted-foreground">
          {{
            summary?.total ? 'Tidak ada produk yang cocok dengan filter ini.' : 'Belum ada produk.'
          }}
        </p>
        <ProductTable v-else :products="products" @edit="openEdit" @remove="remove" />
      </div>
      <AdminPagination
        v-if="total > 0"
        :page="page"
        :page-size="pageSize"
        :total="total"
        :total-pages="totalPages"
        unit="produk"
        :busy="isPlaceholderData"
        @update:page="goTo"
      />
    </div>

    <ConfirmDialog :state="confirmState" @settle="settle" />
  </div>
</template>
