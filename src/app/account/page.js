import AccountForm from "../../../frontend/components/farmer/AccountForm";
import { googleIsConfigured } from "../../lib/better-auth";

export default async function AccountPage({ searchParams }) {
  const { google, error } = await searchParams;
  return (
    <main id="main-content" tabIndex={-1} className="account-page">
      <AccountForm googleEnabled={googleIsConfigured()} googleFailed={google === "failed" || Boolean(error)} />
    </main>
  );
}
