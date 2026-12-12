import Link from "next/link";
import { buttonClass } from "@/components/admin/ui";

export default function AdminNotFound() {
  return (
    <div className="py-16 text-center">
      <p className="text-lg font-semibold">Élément introuvable</p>
      <p className="mt-2 text-encre-2">Il a peut-être été supprimé, ou le lien est incorrect.</p>
      <Link href="/lyrtechadmin" className={`${buttonClass.secondary} mt-5`}>
        Retour au tableau de bord
      </Link>
    </div>
  );
}
