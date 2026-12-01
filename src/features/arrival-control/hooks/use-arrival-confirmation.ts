import { confirmArrivalGroup } from "../service/arrival-control-service";
import type { ArrivalConfirmationAction } from "../types/arrival-control";
import useConfirmationRequest from "./use-confirmation-request";

const confirmationDetails = {
  arrived: {
    label: "Kedatangan",
    text: "Apakah yakin rombongan sudah datang ?",
  },
  departed: {
    label: "Kepulangan",
    text: "Apakah yakin rombongan sudah pulang ?",
  },
};

const useArrivalConfirmation = (onSuccess: () => void) => {
  const { confirm, pendingIds } = useConfirmationRequest(onSuccess);

  const confirmArrival = (id: number, action: ArrivalConfirmationAction) =>
    confirm(id, {
      ...confirmationDetails[action],
      submit: () => confirmArrivalGroup(id, action),
    });

  return { confirmArrival, pendingIds };
};

export default useArrivalConfirmation;
