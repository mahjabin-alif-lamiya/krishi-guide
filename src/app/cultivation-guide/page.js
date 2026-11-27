import CultivationGuide from "../../../frontend/components/farmer/CultivationGuide";
import { readPlanCrop } from "../../lib/cropPlan";

export const metadata = {
  title: "Krishi Guide",
  description: "ধাপে ধাপে ফসল চাষের নিয়ম — জমি প্রস্তুতি থেকে তোলাই পর্যন্ত সহজ বাংলায়।",
};

export default async function CultivationGuidePage({ searchParams }) {
  const { crop } = await searchParams;
  return (
    <main id="main-content" tabIndex={-1}>
      <CultivationGuide crop={readPlanCrop(crop)} />
    </main>
  );
}
