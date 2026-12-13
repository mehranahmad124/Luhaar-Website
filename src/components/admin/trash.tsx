"use client";

import { purgeCategory, restoreCategory } from "@/lib/admin/actions/categories";
import { purgePage, restorePage } from "@/lib/admin/actions/content";
import { purgeInquiry, restoreInquiry } from "@/lib/admin/actions/inquiries";
import { purgeMedia, restoreMedia } from "@/lib/admin/actions/media";
import { purgeProduct, restoreProduct } from "@/lib/admin/actions/products";
import { ActionButton, ConfirmButton } from "@/components/admin/client-ui";

const ACTIONS = {
  product: { restore: restoreProduct, purge: purgeProduct },
  category: { restore: restoreCategory, purge: purgeCategory },
  page: { restore: restorePage, purge: purgePage },
  media: { restore: restoreMedia, purge: purgeMedia },
  inquiry: { restore: restoreInquiry, purge: purgeInquiry },
};

export function TrashRow({ kind, id, label }: { kind: keyof typeof ACTIONS; id: string; label: string }) {
  const a = ACTIONS[kind];
  return (
    <div className="flex gap-1">
      <ActionButton className="admin-btn-secondary h-8" action={() => a.restore(id)}>
        Restore
      </ActionButton>
      <ConfirmButton
        className="admin-btn-ghost h-8 text-red-600"
        title={`Permanently delete “${label}”?`}
        description="This cannot be undone. The item and its data are removed from the database."
        confirmLabel="Delete permanently"
        typeToConfirm="DELETE"
        action={() => a.purge(id)}
      >
        Delete permanently
      </ConfirmButton>
    </div>
  );
}
