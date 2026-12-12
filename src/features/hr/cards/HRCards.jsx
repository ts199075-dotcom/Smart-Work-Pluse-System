import AdminDisciplinary from "../../admin/disciplinary/AdminDisciplinary";
import hrService from "../../../services/hrService";

// HR sees every card in the company through the HR controller
// (GET /api/HR/ShowAllCards) and can cancel one (PUT /api/Card/cancel/{id}).
// Fines and payments stay on the Finance side, so the fines tab is not shown
// here, and the HR user's own cards already sit on the HR dashboard.
export default function HRCards() {
  return (
    <AdminDisciplinary
      title="Attendance cards"
      subtitle="Every card issued across the company, with the employee it belongs to and its state."
      notice="Cards are issued automatically from attendance. HR can cancel a card that should not stand; a cancelled card stays on the record and stops counting. Fines and payments are handled by Finance."
      fetchCards={hrService.getCards}
      fetchCardById={hrService.getCardById}
      showFines={false}
      showMyCards={false}
    />
  );
}
