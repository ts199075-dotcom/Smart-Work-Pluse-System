import AdminDisciplinary from "../../admin/disciplinary/AdminDisciplinary";
import hrService from "../../../services/hrService";

// Attendance cards from the HR endpoint, with the cancel action HR is allowed
// to use. Fines and rewards have no HR endpoint yet, so they are not shown.
export default function HRFinesRewards() {
  return (
    <AdminDisciplinary
      title="Cards"
      subtitle="Review attendance cards and cancel cards that were issued by mistake."
      notice="Cards come from the backend. Fines and rewards are not available to HR yet: the backend has no HR endpoint for them."
      fetchCards={hrService.getCards}
      fetchCardById={hrService.getCardById}
      showFines={false}
      onCancelCard={hrService.cancelCard}
    />
  );
}
