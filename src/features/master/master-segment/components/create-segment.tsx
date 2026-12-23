import { useEffect, useState } from "react";

import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { FaSave, FaPlus, FaTrash } from "react-icons/fa";
import { Layers, ListTree, Tags } from "lucide-react";

import { segmentSchema } from "../schema/master-segment-schema";
import type { CreateSegmentPayload } from "../types/master-segment";
import { MdFeaturedPlayList } from "react-icons/md";

type CreateMasterSegmentProps = {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateSegmentPayload) => Promise<void>;
  submitting?: boolean;
};

type SubDetailForm = {
  name: string;
  options: OptionForm[];
};

type OptionForm = {
  name: string;
  is_active: boolean;
};

type DetailForm = {
  name: string;
  sub_details: SubDetailForm[];
};

type SegmentForm = {
  name: string;
  details: DetailForm[];
};

type ValidationErrors = Record<string, string>;

const initialSubDetail: SubDetailForm = {
  name: "",
  options: [],
};

const initialDetail: DetailForm = {
  name: "",
  sub_details: [{ ...initialSubDetail }],
};

const initialForm: SegmentForm = {
  name: "",
  details: [{ ...initialDetail }],
};

const CreateMasterSegment = ({
  open,
  onClose,
  onSubmit,
  submitting = false,
}: CreateMasterSegmentProps) => {
  const [form, setForm] = useState<SegmentForm>({
    ...initialForm,
  });

  const [validationErrors, setValidationErrors] = useState<ValidationErrors>(
    {},
  );

  // RESET FORM SAAT MODAL DIBUKA
  useEffect(() => {
    if (open) {
      setForm({
        name: "",
        details: [
          {
            name: "",
            sub_details: [{ ...initialSubDetail }],
          },
        ],
      });

      setValidationErrors({});
    }
  }, [open]);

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
                  ? { ...subDetail, name: value }
                  : subDetail,
              ),
            }
          : detail,
      ),
    }));

    clearError(`details.${detailIndex}.sub_details.${subIndex}.name`);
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
        {
          name: "",
          sub_details: [{ ...initialSubDetail }],
        },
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

  // SUBMIT
  const handleSubmit = async () => {
    if (submitting) return;

    const payload: CreateSegmentPayload = {
      name: form.name.trim(),
      is_active: true,
      ...(form.details.some((detail) => detail.name.trim()) && {
        details: form.details
          .filter((detail) => detail.name.trim())
          .map((detail) => {
            const subDetails = detail.sub_details
              .filter((subDetail) => subDetail.name.trim())
              .map((subDetail) => {
                const options = subDetail.options
                  .filter((option) => option.name.trim())
                  .map((option) => ({
                    name: option.name.trim(),
                    is_active: option.is_active,
                  }));

                return {
                  name: subDetail.name.trim(),
                  is_active: true,
                  ...(options.length > 0 && { options }),
                };
              });

            return {
              name: detail.name.trim(),
              is_active: true,
              ...(subDetails.length > 0 && { sub_details: subDetails }),
            };
          }),
      }),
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
      await onSubmit(payload);
    } catch (error) {
      console.error("[Master Segment] onSubmit gagal:", error);
    }
  };

  return (
    <AppModal
      open={open}
      onClose={onClose}
      title="Tambah Master Segmen"
      icon={<FaPlus />}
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
            disabled={submitting}
          >
            <FaSave size={14} />
            {submitting ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      }
    >
      <div className="max-h-[70vh] space-y-6 overflow-y-auto pr-1">
        {/* NAMA SEGMENT */}
        <AppModal.Section title="Informasi Segmen" icon={<Layers size={18} />}>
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
        </AppModal.Section>

        {/* DETAIL SEGMENT */}
        <AppModal.Section
          title="Detail Segmen"
          icon={<ListTree size={18} />}
          headerAction={
            <Button
              type="button"
              variant="primer"
              size="lg"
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
                key={detailIndex}
                className="space-y-4 rounded-xl bg-primer-20 dark:bg-slate-900 border border-slate-200 p-4 dark:border-slate-700"
              >
                <div className="flex items-center justify-between">
                 <div className="flex items-center gap-2">
                      <MdFeaturedPlayList size={16} className="text-emerald-500" />

                      <h4 className="text-sm font-semibold">
                        Detail Segmen {detailIndex + 1}
                      </h4>
                    </div>

                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    onClick={() => handleRemoveDetail(detailIndex)}
                    disabled={submitting || form.details.length <= 1}
                  >
                    <FaTrash size={12} />
                  </Button>
                </div>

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
                      variant="success"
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
                      <div key={subIndex} className="flex items-start gap-2">
                        <div className="flex-1 space-y-3">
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

                          <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                            <div className="mb-3 flex items-center justify-between gap-2">
                              <p className="text-sm font-medium">Option</p>
                              <Button
                                type="button"
                                variant="success"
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
                                      key={optionIndex}
                                      className="flex items-start gap-2"
                                    >
                                      <div className="min-w-0 flex-1 space-y-2">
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
                                        {getError(
                                          `details.${detailIndex}.sub_details.${subIndex}.options.${optionIndex}.name`,
                                        ) && (
                                          <p className="text-sm text-red-500">
                                            {getError(
                                              `details.${detailIndex}.sub_details.${subIndex}.options.${optionIndex}.name`,
                                            )}
                                          </p>
                                        )}
                                        <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                                          <input
                                            type="checkbox"
                                            checked={option.is_active}
                                            onChange={(event) =>
                                              handleOptionChange(
                                                detailIndex,
                                                subIndex,
                                                optionIndex,
                                                "is_active",
                                                event.target.checked,
                                              )
                                            }
                                          />
                                          Aktif
                                        </label>
                                      </div>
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
                                      >
                                        <FaTrash size={12} />
                                      </Button>
                                    </div>
                                  ),
                                )}
                              </div>
                            )}
                          </div>
                        </div>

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

export default CreateMasterSegment;
