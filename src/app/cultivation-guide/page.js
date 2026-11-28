import CultivationGuide from "../../../frontend/components/farmer/CultivationGuide";
import { readPlanCrop } from "../../lib/cropPlan";

export const metadata = {
  title: "চাষের পদ্ধতি | কৃষি গাইড",
  description: "জমি তৈরি থেকে ফসল তোলা পর্যন্ত চাষের সহজ নিয়ম।",
};

export default async function CultivationGuidePage({ searchParams }) {
  const { crop } = await searchParams;
  return (
    <main id="main-content" tabIndex={-1}>
      <CultivationGuide crop={readPlanCrop(crop)} />
    </main>
  );
}
