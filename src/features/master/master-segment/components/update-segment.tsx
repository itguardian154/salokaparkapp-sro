import { useEffect, useState } from "react";

import AppModal from "@/components/base-modal";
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

import { FaSave, FaPen, FaPlus, FaTrash } from "react-icons/fa";
import { Layers, ListTree, Tags } from "lucide-react";

import { segmentSchema } from "../schema/master-segment-schema";
import type { Segment, UpdateSegmentPayload } from "../types/master-segment";
import { MdFeaturedPlayList } from "react-icons/md";

type UpdateMasterSegmentProps = {
  open: boolean;
  onClose: () => void;
  segment: Segment | null;
  onSubmit: (id: number, payload: UpdateSegmentPayload) => Promise<void>;
  submitting?: boolean;
};

type SubDetailForm = {
  id?: number;
  name: string;
  is_active: boolean;
  options: OptionForm[];
};

type OptionForm = {
  id?: number;
  name: string;
  is_active: boolean;
};

type DetailForm = {
  id?: number;
  name: string;
  is_active: boolean;
  sub_details: SubDetailForm[];
};

type SegmentForm = {
  name: string;
  is_active: boolean;
  details: DetailForm[];
};

type ValidationErrors = Record<string, string>;

const initialSubDetail: SubDetailForm = {
  name: "",
  is_active: true,
  options: [],
};

const initialDetail: DetailForm = {
  name: "",
  is_active: true,
  sub_details: [{ ...initialSubDetail }],
};

const initialForm: SegmentForm = {
  name: "",
  is_active: true,
  details: [{ ...initialDetail }],
};

const UpdateMasterSegment = ({
  open,
  onClose,
  segment,
  onSubmit,
  submitting = false,
}: UpdateMasterSegmentProps) => {
  const [form, setForm] = useState<SegmentForm>({
    ...initialForm,
  });

  const [validationErrors, setValidationErrors] = useState<ValidationErrors>(
    {},
  );

  // MENGISI FORM DARI DATA SEGMENT YANG DIPILIH
  useEffect(() => {
    if (open && segment) {
      setForm({
        name: segment.name ?? "",
        is_active: segment.is_active ?? true,
        details: segment.details?.map((detail) => ({
          id: detail.id,
          name: detail.name ?? "",
          is_active: detail.is_active ?? true,
          sub_details: detail.sub_details?.map((subDetail) => ({
            id: subDetail.id,
            name: subDetail.name ?? "",
            is_active: subDetail.is_active ?? true,
            options:
              subDetail.options?.map((option) => ({
                id: option.id,
                name: option.name ?? "",
                is_active: option.is_active ?? true,
              })) ?? [],
          })) ?? [{ ...initialSubDetail }],
        })) ?? [{ ...initialDetail }],
      });

      setValidationErrors({});
    }
  }, [open, segment]);

  const getError = (field: string) => validationErrors[field];

  const clearError = (...fields: string[]) => {
    setValidationErrors((previous) => {
      const next = { ...previous };

      fields.forEach((field) => {
        delete next[field];
      });

      return next;
    });
  };

  // INPUT NAMA SEGMENT
  const handleSegmentChange = (value: string) => {
    setForm((previous) => ({
      ...previous,
      name: value,
    }));

    clearError("name");
  };

  const handleSegmentActiveChange = (isActive: boolean) => {
    setForm((previous) => ({ ...previous, is_active: isActive }));
  };

  // INPUT NAMA DETAIL SEGMENT
  const handleDetailChange = (index: number, value: string) => {
    setForm((previous) => ({
      ...previous,
      details: previous.details.map((detail, detailIndex) =>
        detailIndex === index ? { ...detail, name: value } : detail,
      ),
    }));

    clearError(`details.${index}.name`);
  };

  const handleDetailActiveChange = (index: number, isActive: boolean) => {
    setForm((previous) => ({
      ...previous,
      details: previous.details.map((detail, detailIndex) =>
        detailIndex === index ? { ...detail, is_active: isActive } : detail,
      ),
    }));
  };

  // INPUT NAMA SUB DETAIL
  const handleSubDetailChange = (
    detailIndex: number,
    subIndex: number,
    value: string,
  ) => {
    setForm((previous) => ({
      ...previous,
      details: previous.details.map((detail, index) =>
        index === detailIndex
          ? {
              ...detail,
              sub_details: detail.sub_details.map((subDetail, indexSub) =>
                indexSub === subIndex
                  ? {
                      ...subDetail,
                      name: value,
                    }
                  : subDetail,
              ),
            }
          : detail,
      ),
    }));

    clearError(`details.${detailIndex}.sub_details.${subIndex}.name`);
  };

  const handleSubDetailActiveChange = (
    detailIndex: number,
    subIndex: number,
    isActive: boolean,
  ) => {
    setForm((previous) => ({
      ...previous,
      details: previous.details.map((detail, index) =>
        index !== detailIndex
          ? detail
          : {
              ...detail,
              sub_details: detail.sub_details.map((subDetail, indexSub) =>
                indexSub === subIndex
                  ? { ...subDetail, is_active: isActive }
                  : subDetail,
              ),
            },
      ),
    }));
  };

  const handleOptionChange = (
    detailIndex: number,
    subIndex: number,
    optionIndex: number,
    field: keyof OptionForm,
    value: string | boolean,
  ) => {
    setForm((previous) => ({
      ...previous,
      details: previous.details.map((detail, index) =>
        index !== detailIndex
          ? detail
          : {
              ...detail,
              sub_details: detail.sub_details.map((subDetail, indexSub) =>
                indexSub !== subIndex
                  ? subDetail
                  : {
                      ...subDetail,
                      options: subDetail.options.map((option, indexOption) =>
                        indexOption === optionIndex
                          ? { ...option, [field]: value }
                          : option,
                      ),
                    },
              ),
            },
      ),
    }));

    clearError(
      `details.${detailIndex}.sub_details.${subIndex}.options.${optionIndex}.${field}`,
    );
  };

  // TAMBAH DETAIL SEGMENT
  const handleAddDetail = () => {
    setForm((previous) => ({
      ...previous,
      details: [
        { ...initialDetail, sub_details: [{ ...initialSubDetail }] },
        ...previous.details,
      ],
    }));

    setValidationErrors({});
  };

  // HAPUS DETAIL SEGMENT
  const handleRemoveDetail = (index: number) => {
    setForm((previous) => ({
      ...previous,
      details: previous.details.filter(
        (_, detailIndex) => detailIndex !== index,
      ),
    }));

    setValidationErrors({});
  };

  // TAMBAH SUB DETAIL
  const handleAddSubDetail = (detailIndex: number) => {
    setForm((previous) => ({
      ...previous,
      details: previous.details.map((detail, index) =>
        index === detailIndex
          ? {
              ...detail,
              sub_details: [{ ...initialSubDetail }, ...detail.sub_details],
            }
          : detail,
      ),
    }));

    setValidationErrors({});
  };

  // HAPUS SUB DETAIL
  const handleRemoveSubDetail = (detailIndex: number, subIndex: number) => {
    setForm((previous) => ({
      ...previous,
      details: previous.details.map((detail, index) =>
        index === detailIndex
          ? {
              ...detail,
              sub_details: detail.sub_details.filter(
                (_, indexSub) => indexSub !== subIndex,
              ),
            }
          : detail,
      ),
    }));

    setValidationErrors({});
  };

  const handleAddOption = (detailIndex: number, subIndex: number) => {
    setForm((previous) => ({
      ...previous,
      details: previous.details.map((detail, index) =>
        index !== detailIndex
          ? detail
          : {
              ...detail,
              sub_details: detail.sub_details.map((subDetail, indexSub) =>
                indexSub === subIndex
                  ? {
                      ...subDetail,
                      options: [
                        { name: "", is_active: true },
                        ...subDetail.options,
                      ],
                    }
                  : subDetail,
              ),
            },
      ),
    }));
    setValidationErrors({});
  };

  const handleRemoveOption = (
    detailIndex: number,
    subIndex: number,
    optionIndex: number,
  ) => {
    setForm((previous) => ({
      ...previous,
      details: previous.details.map((detail, index) =>
        index !== detailIndex
          ? detail
          : {
              ...detail,
              sub_details: detail.sub_details.map((subDetail, indexSub) =>
                indexSub === subIndex
                  ? {
                      ...subDetail,
                      options: subDetail.options.filter(
                        (_, indexOption) => indexOption !== optionIndex,
                      ),
                    }
                  : subDetail,
              ),
            },
      ),
    }));
  };

  // SUBMIT UPDATE
  const handleSubmit = async () => {
    if (submitting || !segment) return;

    const payload: UpdateSegmentPayload = {
      name: form.name.trim(),
      is_active: form.is_active,
      details: form.details.map((detail) => ({
        ...(detail.id !== undefined && { id: detail.id }),
        name: detail.name.trim() || null,
        is_active: detail.is_active,
        sub_details: detail.sub_details.map((subDetail) => ({
          ...(subDetail.id !== undefined && {
            id: subDetail.id,
          }),
          name: subDetail.name.trim() || null,
          is_active: subDetail.is_active,
          options: subDetail.options.map((option) => ({
            ...(option.id !== undefined && { id: option.id }),
            name: option.name.trim(),
            is_active: option.is_active,
          })),
        })),
      })),
    };

    const result = segmentSchema.safeParse(payload);

    if (!result.success) {
      const errors: ValidationErrors = {};

      result.error.issues.forEach((issue) => {
        const field = issue.path.join(".");

        if (!errors[field]) {
          errors[field] = issue.message;
        }
      });

      console.error("[Master Segment] Validasi gagal:", result.error.issues);

      setValidationErrors(errors);
      return;
    }

    setValidationErrors({});

    try {
      await onSubmit(segment.id, payload);
    } catch (error) {
      console.error("[Master Segment] Update gagal:", error);
    }
  };

  return (
    <AppModal
      open={open}
      onClose={onClose}
      title="Edit Master Segment"
      icon={<FaPen />}
      footer={
        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="destructive"
            onClick={onClose}
            disabled={submitting}
          >
            Batal
          </Button>

          <Button
            type="button"
            variant="primer"
            onClick={() => void handleSubmit()}
            disabled={submitting || !segment}
          >
            <FaSave size={14} />
            {submitting ? "Menyimpan..." : "Simpan "}
          </Button>
        </div>
      }
    >
      <div className="max-h-[70vh] space-y-6 overflow-y-auto pr-1">
        {/* INFORMASI SEGMENT */}
        <AppModal.Section title="Informasi Segmen" icon={<Layers size={18} />}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
            <Field>
              <FieldLabel>
                Nama Segmen <span className="text-xs text-red-500">*</span>
              </FieldLabel>
              <Input
                value={form.name}
                onChange={(event) => handleSegmentChange(event.target.value)}
                placeholder="Masukkan nama segmen"
              />
              {getError("name") && (
                <p className="text-sm text-red-500">{getError("name")}</p>
              )}
            </Field>
            <Field>
              <FieldLabel>Status</FieldLabel>
              <Select
                value={form.is_active ? "active" : "inactive"}
                onValueChange={(value) =>
                  handleSegmentActiveChange(value === "active")
                }
                disabled={submitting}
              >
                <SelectTrigger>
                  <SelectValue>
                    {form.is_active ? "Aktif" : "Non Aktif"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  <SelectItem value="active">Aktif</SelectItem>
                  <SelectItem value="inactive">Non Aktif</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>
        </AppModal.Section>

        {/* DETAIL SEGMENT */}
        <AppModal.Section
          title="Detail Segmen"
          icon={<ListTree size={18} />}
          headerAction={
            <Button
              type="button"
              variant="primer"
              onClick={handleAddDetail}
              disabled={submitting}
              className="shrink-0 whitespace-nowrap"
            >
              <FaPlus size={13} />
              Tambah
            </Button>
          }
        >
          <div className="space-y-4">
            {form.details.map((detail, detailIndex) => (
              <div
                key={detail.id ?? `new-${detailIndex}`}
                className="space-y-4 rounded-xl  bg-primer-20 dark:bg-slate-900 border border-slate-200 p-4 dark:border-slate-700"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MdFeaturedPlayList size={16} className="text-emerald-500" />

                    <h4 className="text-sm font-semibold">
                      Detail Segmen {detailIndex + 1}
                    </h4>
                  </div>

                  {!detail.id && (
                    <Button
                    type="button"
                                        variant="destructive"
                                        size="icon"
                      onClick={() => handleRemoveDetail(detailIndex)}
                      disabled={submitting || form.details.length <= 1}
                    >
                      <FaTrash size={12} />
                    </Button>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                  <Field>
                    <FieldLabel>Nama Detail Segmen</FieldLabel>
                    <Input
                      value={detail.name}
                      onChange={(event) =>
                        handleDetailChange(detailIndex, event.target.value)
                      }
                      placeholder="Masukkan nama detail segmen"
                    />
                    {getError(`details.${detailIndex}.name`) && (
                      <p className="text-sm text-red-500">
                        {getError(`details.${detailIndex}.name`)}
                      </p>
                    )}
                  </Field>
                  <Field>
                    <FieldLabel>Status</FieldLabel>
                    <Select
                      value={detail.is_active ? "active" : "inactive"}
                      onValueChange={(value) =>
                        handleDetailActiveChange(
                          detailIndex,
                          value === "active",
                        )
                      }
                      disabled={submitting}
                    >
                      <SelectTrigger>
                        <SelectValue>
                          {detail.is_active ? "Aktif" : "Non Aktif"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent alignItemWithTrigger={false}>
                        <SelectItem value="active">Aktif</SelectItem>
                        <SelectItem value="inactive">Non Aktif</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>

                {/* SUB DETAIL SEGMENT */}
               <div className="space-y-3 rounded-lg bg-primer-20 p-3 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Tags size={16} className="text-emerald-500" />

                      <h4 className="text-sm font-semibold">
                        Sub Segmen Detail
                      </h4>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleAddSubDetail(detailIndex)}
                      disabled={submitting}
                    >
                      <FaPlus size={11} />
                      Tambah
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {detail.sub_details.map((subDetail, subIndex) => (
                      <div
                        key={subDetail.id ?? `new-${detailIndex}-${subIndex}`}
                        className="flex items-start gap-2"
                      >
                        <div className="flex-1 space-y-3">
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                            <Field>
                              <FieldLabel>
                                Sub Segmen Detail {subIndex + 1}
                              </FieldLabel>
                              <Input
                                value={subDetail.name}
                                onChange={(event) =>
                                  handleSubDetailChange(
                                    detailIndex,
                                    subIndex,
                                    event.target.value,
                                  )
                                }
                                placeholder="Masukkan sub segmen detail"
                              />
                              {getError(
                                `details.${detailIndex}.sub_details.${subIndex}.name`,
                              ) && (
                                <p className="text-sm text-red-500">
                                  {getError(
                                    `details.${detailIndex}.sub_details.${subIndex}.name`,
                                  )}
                                </p>
                              )}
                            </Field>
                            <Field>
                              <FieldLabel>Status</FieldLabel>
                              <Select
                                value={
                                  subDetail.is_active ? "active" : "inactive"
                                }
                                onValueChange={(value) =>
                                  handleSubDetailActiveChange(
                                    detailIndex,
                                    subIndex,
                                    value === "active",
                                  )
                                }
                                disabled={submitting}
                              >
                                <SelectTrigger>
                                  <SelectValue>
                                    {subDetail.is_active
                                      ? "Aktif"
                                      : "Non Aktif"}
                                  </SelectValue>
                                </SelectTrigger>
                                <SelectContent alignItemWithTrigger={false}>
                                  <SelectItem value="active">Aktif</SelectItem>
                                  <SelectItem value="inactive">
                                    Non Aktif
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            </Field>
                          </div>

                          <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                            <div className="mb-3 flex items-center justify-between gap-2">
                              <p className="text-sm font-medium">Option</p>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  handleAddOption(detailIndex, subIndex)
                                }
                                disabled={submitting}
                              >
                                <FaPlus size={11} />
                                Tambah Option
                              </Button>
                            </div>
                            {subDetail.options.length === 0 ? (
                              <p className="text-xs text-slate-500">
                                Belum ada option.
                              </p>
                            ) : (
                              <div className="space-y-2">
                                {subDetail.options.map(
                                  (option, optionIndex) => (
                                    <div
                                      key={
                                        option.id ??
                                        `new-${detailIndex}-${subIndex}-${optionIndex}`
                                      }
                                      className="flex flex-col lg:flex-row gap-2"
                                    >
                                      <Field className="min-w-0">
                                        <FieldLabel>Nama Option</FieldLabel>
                                        <Input
                                          value={option.name}
                                          onChange={(event) =>
                                            handleOptionChange(
                                              detailIndex,
                                              subIndex,
                                              optionIndex,
                                              "name",
                                              event.target.value,
                                            )
                                          }
                                          placeholder={`Nama option ${optionIndex + 1}`}
                                        />
                                      </Field>
                                      <Field>
                                        <FieldLabel>Status</FieldLabel>
                                        <Select
                                          value={
                                            option.is_active
                                              ? "active"
                                              : "inactive"
                                          }
                                          onValueChange={(value) =>
                                            handleOptionChange(
                                              detailIndex,
                                              subIndex,
                                              optionIndex,
                                              "is_active",
                                              value === "active",
                                            )
                                          }
                                          disabled={submitting}
                                        >
                                          <SelectTrigger>
                                            <SelectValue>
                                              {option.is_active
                                                ? "Aktif"
                                                : "Non Aktif"}
                                            </SelectValue>
                                          </SelectTrigger>

                                          <SelectContent
                                            alignItemWithTrigger={false}
                                          >
                                            <SelectItem value="active">
                                              Aktif
                                            </SelectItem>
                                            <SelectItem value="inactive">
                                              Non Aktif
                                            </SelectItem>
                                          </SelectContent>
                                        </Select>
                                      </Field>
                                      {!option.id && (
                                        <Button
                                          type="button"
                                          variant="destructive"
                                          size="icon"
                                          onClick={() =>
                                            handleRemoveOption(
                                              detailIndex,
                                              subIndex,
                                              optionIndex,
                                            )
                                          }
                                          disabled={submitting}
                                          aria-label={`Hapus option ${optionIndex + 1}`}
                                          className="sm:mt-7"
                                        >
                                          <FaTrash size={12} />
                                        </Button>
                                      )}
                                    </div>
                                  ),
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                        {!subDetail.id && (
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            className="mt-7 shrink-0"
                            onClick={() =>
                              handleRemoveSubDetail(detailIndex, subIndex)
                            }
                            disabled={
                              submitting || detail.sub_details.length <= 1
                            }
                          >
                            <FaTrash size={12} />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </AppModal.Section>
      </div>
    </AppModal>
  );
};

export default UpdateMasterSegment;
