"use client";

import { paths } from "@acme/config";
import { Button, toast } from "@acme/ui";
import { useMutation } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { useRouter } from "~/i18n/navigation";
import { orpc } from "~/orpc/react";

export function MasterclassDelete({
  id,
  title,
}: {
  id: string;
  title: string;
}) {
  const router = useRouter();
  const t = useTranslations("AdminMasterclasses.delete");

  const deleteMasterclass = useMutation({
    ...orpc.admin.masterclasses.delete.mutationOptions(),
    onSuccess: () => {
      toast.success(t("success"));
      router.push(paths.admin.masterclasses);
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <Button
      type="button"
      variant="destructive"
      size="sm"
      disabled={deleteMasterclass.isPending}
      onClick={() => {
        if (confirm(t("confirm", { title }))) {
          deleteMasterclass.mutate({ id });
        }
      }}
    >
      <Trash2 className="size-4" />
      {t("button")}
    </Button>
  );
}
