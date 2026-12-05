"use client";

import { paths } from "@acme/config";
import { Button, toast } from "@acme/ui";
import { useMutation } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";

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

  const deleteMasterclass = useMutation({
    ...orpc.admin.masterclasses.delete.mutationOptions(),
    onSuccess: () => {
      toast.success("Мастер-класс удалён");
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
        if (
          confirm(
            `Удалить мастер-класс «${title}» вместе со всеми уроками? Это действие нельзя отменить.`,
          )
        ) {
          deleteMasterclass.mutate({ id });
        }
      }}
    >
      <Trash2 className="size-4" />
      Удалить мастер-класс
    </Button>
  );
}
