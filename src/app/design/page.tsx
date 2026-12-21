import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "@/lib/auth";
import { Muestra } from "./muestra";

export const metadata = { title: "Design system · Improve" };

export default function DesignPage() {
  return (
    <Suspense>
      <Protegida />
    </Suspense>
  );
}

async function Protegida() {
  if (!(await getSession())) redirect("/login");
  return <Muestra />;
}
