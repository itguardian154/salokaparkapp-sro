import { confirmFoodServing } from "../service/arrival-control-service";
import type { FoodServingPayload } from "../types/arrival-control";
import useConfirmationRequest from "./use-confirmation-request";

const useFoodServingConfirmation = (onSuccess: () => void) => {
  const { confirm, pendingIds } = useConfirmationRequest(onSuccess);

  const confirmServing = (id: number, payload: FoodServingPayload) =>
    confirm(id, {
      label: "",
      text: `Yakin mengubah status penyajian menjadi ${payload.status}?`,
      submit: () => confirmFoodServing(id, payload),
    });

  return { confirmServing, pendingIds };
};

export default useFoodServingConfirmation;
