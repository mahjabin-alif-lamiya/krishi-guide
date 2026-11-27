import AccountForm from "../../../frontend/components/farmer/AccountForm";
import { googleIsConfigured } from "../../lib/better-auth";
import { readPlanCrop } from "../../lib/cropPlan";

export default async function AccountPage({ searchParams }) {
  const { google, error, crop } = await searchParams;
  return (
    <main id="main-content" tabIndex={-1} className="account-page">
      <AccountForm crop={readPlanCrop(crop)} googleEnabled={googleIsConfigured()} googleFailed={google === "failed" || Boolean(error)} />
    </main>
  );
}
