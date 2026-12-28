import AppModal from "@/components/base-modal";
import DateRangePicker from "@/components/date-range-picker";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatRupiah } from "@/lib/utils";
import { useEffect, useState, type ChangeEvent } from "react";
import { FaSave } from "react-icons/fa";
import { FaPlus, FaUpload } from "react-icons/fa6";
import type { InvoicePaymentForm } from "../types/invoice";
import SearchablePopover from "@/components/searchable-popover";
import PaymentInformation from "./payment-information";
import { invoicePaymentFormSchema } from "../schemas/invoice-form-schema";
import usePaymentMethods from "@/features/konfigurasi/metode/hooks/use-payment-methods";
import { useDeposits } from "@/features/ticket-adjustment/deposit/hooks/use-deposit";

type CreatePaymentModalProps = {
  open: boolean;
  onClose: () => void;
  onSave: (payment: InvoicePaymentForm) => void;
  onSaveSuratKeterangan?: (
    files: File[],
    method: Pick<InvoicePaymentForm, "paymentMethod" | "paymentMethodId">,
  ) => void;
  initialValue: InvoicePaymentForm;
  hasExistingProof: boolean;
  initialAttachmentNames?: string[];
  isEditing?: boolean;
  hasPendingPayment: boolean;
  totalAmount: string | number;
  paidAmount: string | number;
  remainingAmount: string | number;
};

type UploadFieldProps = {
  label: string;
  files: File[];
  existingFileNames?: string[];
  multiple?: boolean;
  maxFiles?: number;
  maxFileSize?: number;
  accept?: string;
  formatHint?: string;
  onFilesChange: (files: File[]) => void;
};

function UploadField({
  label,
  files,
  existingFileNames = [],
  multiple = false,
  maxFiles,
  maxFileSize = 5 * 1024 * 1024,
  accept = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png",
  formatHint = "Format PDF, JPG, PNG (maks. 5 MB)",
  onFilesChange,
}: UploadFieldProps) {
  const [error, setError] = useState("");

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);

    const withinCount =
      maxFiles === undefined || selectedFiles.length <= maxFiles;
    const allowedExtensions = new Set(
      accept
        .split(",")
        .filter((value) => value.startsWith("."))
        .map((value) => value.slice(1).toLowerCase()),
    );
    const validFiles = selectedFiles.filter((file) => {
      const extension = file.name.split(".").pop()?.toLowerCase();
      return (
        file.size <= maxFileSize &&
        Boolean(extension && allowedExtensions.has(extension))
      );
    });

    setError(
      !withinCount
        ? `Maksimal ${maxFiles} file.`
        : validFiles.length === selectedFiles.length
          ? ""
          : `Pastikan format file sesuai dan ukuran setiap file maksimal ${Math.floor(maxFileSize / (1024 * 1024))} MB.`,
    );

    onFilesChange(
      !withinCount
        ? []
        : maxFiles === undefined
          ? validFiles
          : validFiles.slice(0, maxFiles),
    );

    // Reset input agar file yang sama bisa dipilih kembali.
    event.target.value = "";
  };

  return (
    <Field className="gap-1.5">
      <FieldLabel className="text-xs">{label}</FieldLabel>

      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">
          <FaUpload size={13} />
          Upload File
          <input
            type="file"
            className="sr-only"
            accept={accept}
            multiple={multiple}
            onChange={handleChange}
          />
        </label>

        <span className="text-xs text-slate-500">{formatHint}</span>

        {(files.length > 0 || existingFileNames.length > 0) && (
          <span className="w-full truncate text-xs text-slate-600 dark:text-slate-300">
            {files.length > 0
              ? files.map((file) => file.name).join(", ")
              : existingFileNames.join(", ")}
          </span>
        )}
      </div>

      {error && <p className="text-xs text-red-500">{error}</p>}
    </Field>
  );
}

const createEmptyPaymentForm = (): InvoicePaymentForm => ({
  paymentDate: undefined,
  paymentMethod: "",
  accountHolderName: "",
  depositNumber: "",
  fromBank: "",
  toBank: "",
  amount: "",
  notes: "",
  proofFiles: [],
});

export default function CreatePaymentModal({
  open,
  onClose,
  onSave,
  onSaveSuratKeterangan,
  initialValue,
  hasExistingProof,
  initialAttachmentNames = [],
  isEditing = false,
  hasPendingPayment,
  totalAmount,
  paidAmount,
  remainingAmount,
}: CreatePaymentModalProps) {
  // Get Payment Method start
  const [paymentMethodPopoverOpen, setPaymentMethodPopoverOpen] =
    useState(false);

  const {
    data: paymentMethods,
    loading: loadingPaymentMethods,
    error: paymentMethodError,
    filters: paymentMethodFilters,
    changeFilters: changePaymentMethodFilters,
  } = usePaymentMethods();

  const [value, setValue] = useState<InvoicePaymentForm>(
    createEmptyPaymentForm,
  );

  const matchingMethod = paymentMethods.find((method) =>
    value.paymentMethodId !== undefined
      ? method.id === value.paymentMethodId
      : method.name === value.paymentMethod,
  );
  const savedMethod = value.paymentMethod.trim().toLowerCase();
  const paymentMethodType =
    value.paymentMethodType ??
    matchingMethod?.type ??
    (/^transfer\b/.test(savedMethod) ? "transfer" : savedMethod);
  const isGuaranteeLetter = paymentMethodType === "guarantee_letter";
  const isTransfer = paymentMethodType === "transfer";
  const isDeposit = paymentMethodType === "deposit";
  const [depositPopoverOpen, setDepositPopoverOpen] = useState(false);
  const deposits = useDeposits({
    enabled: open && isDeposit,
    initialStatus: "active",
    unpaginated: true,
  });
  const depositOptions = (deposits.response?.data ?? []).filter((deposit) =>
    Boolean(deposit.deposit_number),
  );

  const destinationAccount = isTransfer
    ? value.toBank || matchingMethod?.account_number || ""
    : "";
  // Get Payment Method start

  // Handle surat keterangan start
  const [suratKeteranganFiles, setSuratKeteranganFiles] = useState<File[]>([]);
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    if (open) {
      setSuratKeteranganFiles([]);
      setValidationErrors({});

      setValue({
        ...initialValue,
        paymentMethod: initialValue.paymentMethod,
      });
    }
  }, [hasPendingPayment, initialValue, open]);
  // Handle surat keterangan end

  // Save invoice Start
  const updateValue = (updates: Partial<InvoicePaymentForm>) => {
    setValue((current) => ({
      ...current,
      ...updates,
    }));
  };

  const handleSave = () => {
    const payment = {
      ...value,
      paymentMethodId: value.paymentMethodId ?? matchingMethod?.id,
      paymentMethodType,
      toBank: destinationAccount,
    };
    if (isGuaranteeLetter) {
      if (suratKeteranganFiles.length === 0) {
        if (initialAttachmentNames.length > 0 && onSaveSuratKeterangan) {
          onSaveSuratKeterangan([], payment);
          onClose();
          return;
        }
        setValidationErrors({
          suratKeteranganFiles: "Silakan upload surat keterangan.",
        });
        return;
      }

      if (
        suratKeteranganFiles.length > 20 ||
        suratKeteranganFiles.some((file) => {
          const extension = file.name.split(".").pop()?.toLowerCase();
          return (
            file.size > 10 * 1024 * 1024 ||
            !["jpg", "jpeg", "png", "pdf"].includes(extension ?? "")
          );
        })
      ) {
        setValidationErrors({
          suratKeteranganFiles:
            "Maksimal 20 file berformat JPG, JPEG, PNG, atau PDF dengan ukuran maksimal 10 MB per file.",
        });
        return;
      }

      if (!onSaveSuratKeterangan) {
        setValidationErrors({
          suratKeteranganFiles:
            "Handler penyimpanan surat keterangan belum tersedia.",
        });
        return;
      }

      onSaveSuratKeterangan(suratKeteranganFiles, payment);
      setValidationErrors({});
      onClose();
      return;
    }

    // Jika memilih Bukti Bayar
    const validation = invoicePaymentFormSchema.safeParse({
      ...payment,
      hasExistingProof,
    });

    if (!validation.success) {
      const nextErrors: Record<string, string> = {};

      validation.error.issues.forEach((issue) => {
        const field = String(issue.path[0]);
        nextErrors[field] ??= issue.message;
      });

      setValidationErrors(nextErrors);
      return;
    }

    setValidationErrors({});
    onSave(payment);
    onClose();
  };
  // Save invoice end

  return (
    <AppModal
      open={open}
      onClose={onClose}
      title={isEditing ? "Ubah Pembayaran" : "Tambah Pembayaran"}
      icon={<FaPlus />}
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="destructive" onClick={onClose}>
            Batal
          </Button>

          <Button variant="primer" onClick={handleSave}>
            <FaSave size={14} />
            Simpan
          </Button>
        </div>
      }
    >
      <AppModal.Section title="Informasi Pembayaran" showHeader={false}>
        <div className="space-y-5 p-4">
          <PaymentInformation
            totalAmount={totalAmount}
            paidAmount={paidAmount}
            remainingAmount={remainingAmount}
          />

          <div className="grid gap-4 md:grid-cols-2">
            {/* METODE BAYAR */}
            <Field>
              <FieldLabel className="text-xs">
                Metode Bayar <span className="text-xs text-red-500">*</span>
              </FieldLabel>

              <SearchablePopover
                open={paymentMethodPopoverOpen}
                onOpenChange={setPaymentMethodPopoverOpen}
                search={paymentMethodFilters.search}
                onSearchChange={(search) =>
                  changePaymentMethodFilters({ search })
                }
                items={
                  loadingPaymentMethods || paymentMethodError
                    ? []
                    : paymentMethods
                }
                emptyText={
                  loadingPaymentMethods
                    ? "Memuat metode pembayaran..."
                    : paymentMethodError
                      ? "Gagal memuat metode pembayaran."
                      : "Metode pembayaran tidak ditemukan."
                }
                placeholder="Pilih metode bayar"
                selectedLabel={value.paymentMethod || null}
                selectedKey={String(
                  value.paymentMethodId ?? matchingMethod?.id ?? "",
                )}
                getKey={(method) => String(method.id)}
                renderItem={(method) => method.name}
                onSelect={(method) => {
                  updateValue({
                    paymentMethod: method.name,
                    paymentMethodId: method.id,
                    paymentMethodType: method.type,
                    ...(isDeposit && method.type !== "deposit"
                      ? { depositNumber: "", amount: "" }
                      : {}),
                    toBank:
                      method.type === "transfer"
                        ? (method.account_number ?? "")
                        : "",
                  });
                  setValidationErrors({});
                  setPaymentMethodPopoverOpen(false);
                }}
              />

              {validationErrors.paymentMethod && (
                <p className="text-sm text-red-500" role="alert">
                  {validationErrors.paymentMethod}
                </p>
              )}
            </Field>

            {/* UPLOAD SURAT KETERANGAN */}
            {isGuaranteeLetter && (
              <div className="space-y-3">
                <UploadField
                  label="Upload Surat Keterangan"
                  multiple
                  maxFiles={20}
                  maxFileSize={10 * 1024 * 1024}
                  accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                  formatHint="Format JPG, JPEG, PNG, WEBP, PDF (maks. 20 file, 10 MB per file)"
                  files={suratKeteranganFiles}
                  existingFileNames={initialAttachmentNames}
                  onFilesChange={setSuratKeteranganFiles}
                />
                {validationErrors.suratKeteranganFiles && (
                  <p className="text-sm text-red-500" role="alert">
                    {validationErrors.suratKeteranganFiles}
                  </p>
                )}
              </div>
            )}

            {!isGuaranteeLetter && (
              <>
                {isTransfer && (
                  <>
                    {/* KE REKENING */}
                    <Field>
                      <FieldLabel
                        htmlFor="payment-destination-account"
                        className="text-xs"
                      >
                        Rekening Tujuan (Saloka){" "}
                        <span className="text-xs text-red-500">*</span>
                      </FieldLabel>
                      <Input
                        id="payment-destination-account"
                        className="h-10"
                        value={destinationAccount}
                        placeholder="Nomor rekening metode bayar"
                        readOnly
                      />

                      {validationErrors.toBank && (
                        <p className="text-sm text-red-500" role="alert">
                          {validationErrors.toBank}
                        </p>
                      )}
                    </Field>

                    {/* DARI REKENING */}
                    <Field>
                      <FieldLabel className="text-xs">
                        Rekening Pengirim{" "}
                        <span className="text-xs text-red-500">*</span>{" "}
                      </FieldLabel>

                      <Select
                        value={value.fromBank}
                        onValueChange={(bank: string | null) => {
                          if (bank !== null) updateValue({ fromBank: bank });
                        }}
                      >
                        <SelectTrigger className="h-10">
                          <SelectValue placeholder="Pilih rekening asal" />
                        </SelectTrigger>

                        <SelectContent
                          align="start"
                          alignItemWithTrigger={false}
                        >
                          <SelectItem value="BCA">BCA</SelectItem>
                          <SelectItem value="Mandiri">Mandiri</SelectItem>
                          <SelectItem value="BRI">BRI</SelectItem>
                          <SelectItem value="BNI">BNI</SelectItem>
                          <SelectItem value="BTN">BTN</SelectItem>
                          <SelectItem value="CIMB Niaga">CIMB Niaga</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      {validationErrors.fromBank && (
                        <p className="text-sm text-red-500" role="alert">
                          {validationErrors.fromBank}
                        </p>
                      )}
                    </Field>

                    {/* ATAS NAMA REKENING */}
                    <Field>
                      <FieldLabel className="text-xs">
                        Nama Pengirim{" "}
                        <span className="text-xs text-red-500">*</span>
                      </FieldLabel>

                      <Input
                        className="h-10"
                        value={value.accountHolderName}
                        onChange={(event) =>
                          updateValue({ accountHolderName: event.target.value })
                        }
                        placeholder="Nama pemilik rekening pengirim"
                      />
                      {validationErrors.accountHolderName && (
                        <p className="text-sm text-red-500" role="alert">
                          {validationErrors.accountHolderName}
                        </p>
                      )}
                    </Field>

                    {/* BUKTI BAYAR */}
                    <div>
                      <FieldLabel className="text-xs">
                        Bukti Bayar{" "}
                        <span className="text-xs text-red-500">*</span>
                      </FieldLabel>
                      <UploadField
                        label=""
                        multiple
                        files={value.proofFiles}
                        existingFileNames={initialAttachmentNames}
                        onFilesChange={(proofFiles) =>
                          updateValue({ proofFiles })
                        }
                      />
                      {validationErrors.proofFiles && (
                        <p className="text-sm text-red-500" role="alert">
                          {validationErrors.proofFiles}
                        </p>
                      )}
                    </div>
                  </>
                )}

                {isDeposit && (
                  <>
                    {/* NOMOR DEPOSIT */}
                    <Field>
                      <FieldLabel className="text-xs">
                        Nomor Deposit{" "}
                        <span className="text-xs text-red-500">*</span>
                      </FieldLabel>

                      <SearchablePopover
                        open={depositPopoverOpen}
                        onOpenChange={setDepositPopoverOpen}
                        search={deposits.search}
                        onSearchChange={deposits.setSearch}
                        items={depositOptions}
                        emptyText={
                          deposits.loading
                            ? "Memuat daftar deposit..."
                            : (deposits.error ?? "Deposit tidak ditemukan.")
                        }
                        placeholder="Pilih nomor deposit"
                        selectedLabel={value.depositNumber || null}
                        selectedKey={
                          depositOptions
                            .find(
                              (deposit) =>
                                deposit.deposit_number === value.depositNumber,
                            )
                            ?.id.toString() ?? null
                        }
                        getKey={(deposit) => String(deposit.id)}
                        renderItem={(deposit) =>
                          `${deposit.deposit_number} ${deposit.customer_name || ""} - ${deposit.partner_name || "-"}`
                        }
                        onSelect={(deposit) => {
                          updateValue({
                            depositNumber: deposit.deposit_number,
                            amount: deposit.balance,
                          });
                          setDepositPopoverOpen(false);
                          setValidationErrors({});
                        }}
                      />
                      {validationErrors.depositNumber && (
                        <p className="text-sm text-red-500" role="alert">
                          {validationErrors.depositNumber}
                        </p>
                      )}
                    </Field>
                  </>
                )}

                {/* TANGGAL BAYAR */}
                <Field>
                  <FieldLabel className="text-xs">
                    Tanggal Bayar{" "}
                    <span className="text-xs text-red-500">*</span>
                  </FieldLabel>

                  <DateRangePicker
                    mode="single"
                    value={value.paymentDate}
                    onChange={(paymentDate) => updateValue({ paymentDate })}
                  />

                  {validationErrors.paymentDate && (
                    <p className="text-sm text-red-500" role="alert">
                      {validationErrors.paymentDate}
                    </p>
                  )}
                </Field>

                {/* JUMLAH PEMBAYARAN */}
                <Field>
                  <FieldLabel className="text-xs">
                    Jumlah Pembayaran{" "}
                    <span className="text-xs text-red-500">*</span>{" "}
                  </FieldLabel>

                  <Input
                    className="h-10 text-right font-semibold"
                    inputMode="numeric"
                    value={formatRupiah(value.amount)}
                    onChange={(event) => {
                      const rawValue = event.target.value.replace(/\D/g, "");

                      updateValue({
                        amount: String(Number(rawValue) || 0),
                      });
                    }}
                    placeholder="0"
                  />

                  {validationErrors.amount && (
                    <p className="text-sm text-red-500" role="alert">
                      {validationErrors.amount}
                    </p>
                  )}
                </Field>

                {/* CATATAN TAMBAHAN */}
                <Field className="md:col-span-2">
                  <FieldLabel className="text-xs">Catatan Tambahan</FieldLabel>

                  <Textarea
                    className="min-h-20 resize-y"
                    placeholder="Keterangan jika ada tambahan informasi"
                    value={value.notes}
                    onChange={(event) =>
                      updateValue({ notes: event.target.value })
                    }
                  />
                </Field>
              </>
            )}
          </div>
        </div>
      </AppModal.Section>
    </AppModal>
  );
}
