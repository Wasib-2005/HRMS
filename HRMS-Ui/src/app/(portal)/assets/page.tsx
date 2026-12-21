import { Metadata } from "next";
import RoleGuard from "@/components/guards/RoleGuard";
import AssetTable from "@/components/modules/assets/AssetTable";

export const instant = false;

export const metadata: Metadata = {
  title: "Asset Inventory | EuITSols HRMS",
};

export default function AssetsPage() {
  return (
    <RoleGuard allowedRoles={["admin", "hr"]}>
      <AssetTable myAssetsOnly={false} />
    </RoleGuard>
  );
}
