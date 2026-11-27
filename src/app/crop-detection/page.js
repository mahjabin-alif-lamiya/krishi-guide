import CropDetection from "../../../frontend/components/farmer/CropDetection";

export const metadata = { title: "Krishi Guide" };

export default function CropDetectionPage() {
  return (
    <main id="main-content" tabIndex={-1}>
      <CropDetection />
    </main>
  );
}
