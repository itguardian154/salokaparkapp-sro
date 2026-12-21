import AppModal from "@/components/base-modal";
import SearchablePopover from "@/components/searchable-popover";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import useMasterProduk from "@/features/master/master-produk/hooks/use-master-produk";
import useDetailProduk from "@/features/master/master-produk/hooks/use-detail-produk";
import type { ProdukRecord } from "@/features/master/master-produk/types/master-produk";
import type {
  InvoiceOrder,
  InvoiceOrderBonusRule,
} from "../types/invoice-order";
import { calculateComplimentaryLimit } from "../utils/invoice-form-utils";
import { formatRupiah } from "@/lib/utils";
import { useEffect, useState } from "react";
import { FaSave } from "react-icons/fa";
import { FaPlus } from "react-icons/fa6";

type CreateDetailInvoiceProps = {
  open: boolean;
  onClose: () => void;
  onSave: (order: Omit<InvoiceOrder, "id">) => void;
  initialValue?: InvoiceOrder | null;
};

type SelectedProduct = Pick<ProdukRecord, "id" | "name" | "description"> & {
  isTicket: boolean;
  bonusRule?: InvoiceOrderBonusRule | null;
};

function isTicketProduct(
  product?: Pick<ProdukRecord, "category" | "is_ticket">,
): boolean {
  return product?.category?.is_ticket ?? product?.is_ticket ?? false;
}

function getBonusRule(
  product: Pick<ProdukRecord, "has_bonus" | "bonus_buy_qty" | "bonus_get_qty">,
): InvoiceOrderBonusRule | null {
  const buyQuantity = Number(product.bonus_buy_qty);
  const getQuantity = Number(product.bonus_get_qty);
  if (
    product.has_bonus === false ||
    !Number.isSafeInteger(buyQuantity) ||
    buyQuantity <= 0 ||
    !Number.isSafeInteger(getQuantity) ||
    getQuantity <= 0
  )
    return null;

  return { buyQuantity, getQuantity };
}

export default function CreateDetailInvoice({
  open,
  onClose,
  onSave,
  initialValue = null,
}: CreateDetailInvoiceProps) {
  const {
    dataMasterProduk,
    loadingData: loadingProduk,
    error: produkError,
    searchData: searchProduk,
    setSearchData: setSearchProduk,
  } = useMasterProduk({ is_active: true });

  const [openProduk, setOpenProduk] = useState(false);
  const [selectedProduk, setSelectedProduk] = useState<SelectedProduct | null>(
    null,
  );
  const needsBonusRule =
    selectedProduk !== null && selectedProduk.bonusRule === undefined;
  const selectedProductId = selectedProduk ? Number(selectedProduk.id) : null;
  const needsTicketLookup =
    selectedProduk !== null &&
    !selectedProduk.isTicket &&
    initialValue !== null &&
    Number(initialValue.productId) === selectedProductId;
  const needsProductDetail = needsBonusRule || needsTicketLookup;
  const {
    produk: productDetail,
    error: productDetailError,
    refetch: retryProductDetail,
  } = useDetailProduk(needsProductDetail ? selectedProductId : null, open);
  const currentProductDetail =
    productDetail && Number(productDetail.id) === selectedProductId ? productDetail : undefined;
  const listedProduct = dataMasterProduk.find((product) => Number(product.id) === selectedProductId);
  const isTicket =
    selectedProduk?.isTicket === true ||
    isTicketProduct(currentProductDetail) ||
    isTicketProduct(listedProduct);
  const isProductDetailPending = needsProductDetail && !currentProductDetail;
  const bonusRule =
    needsBonusRule && currentProductDetail
      ? getBonusRule(currentProductDetail)
      : selectedProduk?.bonusRule;
  const [quantity, setQuantity] = useState("");
  const [complimentary, setComplimentary] = useState<string | null>(null);
  const quantityAmount = Number(quantity) || 0;
  const bonusLimit =
    bonusRule === undefined
      ? undefined
      : calculateComplimentaryLimit(quantityAmount, bonusRule);
  const complimentaryValue =
    complimentary === null ||
    (bonusLimit !== undefined && Number(complimentary) > bonusLimit)
      ? String(bonusLimit ?? 0)
      : complimentary;
  const [errors, setErrors] = useState<{
    product?: string;
    quantity?: string;
    complimentary?: string;
  }>({});
  const [unitPrice, setUnitPrice] = useState("");
  const unitPriceAmount = Number(unitPrice);

  const subtotal = Math.max(0, quantityAmount * unitPriceAmount);

  useEffect(() => {
    if (!open) return;

    setSelectedProduk(
      initialValue
        ? {
            id: initialValue.productId,
            name: initialValue.product,
            description: initialValue.description,
            isTicket: initialValue.isTicket,
            bonusRule: initialValue.bonusRule,
          }
        : null,
    );
    setQuantity(initialValue ? String(initialValue.quantity) : "");
    setComplimentary(
      initialValue ? String(initialValue.compliment ?? 0) : null,
    );
    setUnitPrice(initialValue ? String(initialValue.unitPrice) : "");
    setErrors({});
  }, [initialValue, open]);

  const resetForm = () => {
    setOpenProduk(false);
    setSelectedProduk(null);
    setQuantity("");
    setComplimentary(null);
    setUnitPrice("");
    setSearchProduk("");
    setErrors({});
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSave = () => {
    const nextErrors: typeof errors = {};
    if (!selectedProduk) nextErrors.product = "Pilih produk terlebih dahulu.";
    if (!Number.isSafeInteger(quantityAmount) || quantityAmount <= 0) {
      nextErrors.quantity = "Quantity harus berupa bilangan bulat positif.";
    }
    const bonusQuantity = Number(complimentaryValue);
    if (!Number.isSafeInteger(bonusQuantity) || bonusQuantity < 0) {
      nextErrors.complimentary =
        "Complimentary harus berupa bilangan bulat nol atau lebih.";
    } else if (bonusLimit !== undefined && bonusQuantity > bonusLimit) {
      nextErrors.complimentary = `Complimentary maksimal ${bonusLimit}.`;
    }

    setErrors(nextErrors);
    if (
      !selectedProduk ||
      isProductDetailPending ||
      bonusRule === undefined ||
      Object.keys(nextErrors).length > 0
    )
      return;

    onSave({
      productId: selectedProduk.id,
      product: selectedProduk.name,
      description: selectedProduk.description ?? "",
      quantity: quantityAmount,
      compliment: bonusQuantity,
      bonusRule,
      unitPrice: unitPriceAmount,
      isTicket,
      subtotal,
    });

    handleClose();
  };

  return (
    <AppModal
      open={open}
      onClose={handleClose}
      title={initialValue ? "Ubah Detail Pesanan" : "Tambah Detail Pesanan"}
      icon={<FaPlus />}
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="destructive" onClick={handleClose}>
            Batal
          </Button>
          <Button
            variant="primer"
            disabled={isProductDetailPending || (needsBonusRule && bonusRule === undefined)}
            onClick={handleSave}
          >
            <FaSave size={14} />
            Simpan
          </Button>
        </div>
      }
    >
      <AppModal.Section title="Detail Pesanan" showHeader={false}>
        <div className="grid grid-cols-1 gap-4 p-2 lg:p-5 md:grid-cols-2">
          <Field className="md:col-span-2">
            <FieldLabel>
              Produk <span className="text-xs text-red-500">*</span>
            </FieldLabel>
            <SearchablePopover<ProdukRecord>
              open={openProduk}
              onOpenChange={setOpenProduk}
              search={searchProduk}
              onSearchChange={setSearchProduk}
              placeholder={loadingProduk ? "Memuat produk..." : "Pilih produk"}
              selectedLabel={selectedProduk?.name ?? null}
              selectedKey={selectedProduk ? String(selectedProduk.id) : null}
              items={dataMasterProduk}
              getKey={(produk) => String(produk.id)}
              renderItem={(produk) => produk.name}
              onSelect={(produk) => {
                setSelectedProduk({
                  id: produk.id,
                  name: produk.name,
                  description: produk.description,
                  isTicket: isTicketProduct(produk),
                  bonusRule:
                    produk.has_bonus === false ||
                    (produk.bonus_buy_qty != null &&
                      produk.bonus_get_qty != null)
                      ? getBonusRule(produk)
                      : undefined,
                });
                setComplimentary(null);
                setUnitPrice(String(Number(produk.price)));
                setOpenProduk(false);
                setSearchProduk("");
                setErrors((current) => ({
                  ...current,
                  product: undefined,
                  complimentary: undefined,
                }));
              }}
              emptyText={
                loadingProduk
                  ? "Memuat produk..."
                  : (produkError ?? "Produk tidak ditemukan.")
              }
              debounceDelay={500}
            />
            {errors.product && (
              <p role="alert" className="text-sm text-red-500">
                {errors.product}
              </p>
            )}
            {isProductDetailPending && (
              productDetailError ? (
                <div className="flex items-center gap-2">
                  <p role="alert" className="text-sm text-red-500">
                    Gagal memuat detail produk.
                  </p>
                  <Button type="button" variant="outline" size="sm" onClick={retryProductDetail}>
                    Coba lagi
                  </Button>
                </div>
              ) : (
                <p role="status" className="text-sm text-slate-500">
                  Memuat detail produk...
                </p>
              )
            )}
          </Field>

          <Field className="md:col-span-2">
            <FieldLabel>Deskripsi</FieldLabel>
            <Textarea
              className="min-h-20"
              value={selectedProduk?.description ?? ""}
              placeholder="Deskripsi terisi otomatis dari produk"
              readOnly
              disabled
            />
          </Field>

          <Field>
            <FieldLabel>
              Quantity <span className="text-xs text-red-500">*</span>
            </FieldLabel>
            <Input
              type="number"
              min={1}
              step={1}
              value={quantity}
              onChange={(event) => {
                setQuantity(event.target.value);
                setErrors((current) => ({ ...current, quantity: undefined }));
              }}
              placeholder="Masukkan quantity"
            />
            {errors.quantity && (
              <p role="alert" className="text-sm text-red-500">
                {errors.quantity}
              </p>
            )}
          </Field>

          {isTicket && (
            <Field>
              <FieldLabel>Bonus Tiket</FieldLabel>
              <Input
                type="number"
                min={0}
                max={bonusLimit}
                step={1}
                value={complimentaryValue}
                disabled={bonusLimit === undefined}
                onChange={(event) => {
                  const value = event.target.value;
                  setComplimentary(
                    bonusLimit !== undefined && Number(value) > bonusLimit
                      ? String(bonusLimit)
                      : value,
                  );
                  setErrors((current) => ({
                    ...current,
                    complimentary: undefined,
                  }));
                }}
                placeholder="0"
              />
              {errors.complimentary && (
                <p role="alert" className="text-sm text-red-500">
                  {errors.complimentary}
                </p>
              )}
            </Field>
          )}
          <Field>
            <FieldLabel>Harga Satuan</FieldLabel>
            <Input
              type="text"
              inputMode="numeric"
              value={unitPrice ? formatRupiah(Number(unitPrice), false) : ""}
              onChange={(event) =>
                setUnitPrice(event.target.value.replace(/\D/g, ""))
              }
              placeholder="Otomatis dari produk"
              readOnly={isTicket}
              disabled={!selectedProduk || isTicket}
            />
          </Field>

          {/* <Field>
            <FieldLabel>Harga Diskon</FieldLabel>
            <Input
              type="number"
              min={0}
              step={1}
              value={discountPrice}
              onChange={(event) => setDiscountPrice(event.target.value)}
              placeholder="Masukkan harga diskon"
              disabled={!selectedProduk}
            />
          </Field> */}

          <Field>
            <FieldLabel>Sub total</FieldLabel>
            <Input
              value={
                selectedProduk && quantity ? formatRupiah(subtotal, false) : ""
              }
              placeholder="Sub total"
              readOnly
              disabled
            />
          </Field>
        </div>
      </AppModal.Section>
    </AppModal>
  );
}
