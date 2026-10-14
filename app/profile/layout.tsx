import { redirect } from "next/navigation";
import { getUser, getUserProfile } from "@/lib/utils/auth";
import { MainLayout } from "@/components/layout/MainLayout";
import { headers } from "next/headers";

export default async function ProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUser();
  if (!user) {
    redirect("/login?redirectTo=/profile");
  }
  const profile = await getUserProfile();
  const userRole = profile?.role || "student";
  const headersList = headers();
  const currentPath =
    headersList.get("x-invoke-path") ||
    headersList.get("x-matched-path") ||
    "/profile";

  return (
    <MainLayout user={user} userRole={userRole} currentPath={currentPath}>
      {children}
    </MainLayout>
  );
}
