import CropAdvisor from "../../../frontend/components/farmer/CropAdvisor";

export const metadata = { title: "Krishi Guide" };

export default function CropAdvisorPage() {
  return (
    <main id="main-content" tabIndex={-1}>
      <CropAdvisor />
    </main>
  );
}
