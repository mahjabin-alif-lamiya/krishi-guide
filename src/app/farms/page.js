import FarmList from "../../../frontend/components/farmer/FarmList";
import { readPlanCrop } from "../../lib/cropPlan";

export default async function FarmsPage({ searchParams }) {
  const { crop } = await searchParams;
  return (
    <main id="main-content" tabIndex={-1} className="wrap services-section">
      <FarmList crop={readPlanCrop(crop)} />
    </main>
  );
}
