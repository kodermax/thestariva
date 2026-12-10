"use client";

import { useMutation } from "@tanstack/react-query";
import { paths } from "@thestariva/config";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  toast,
} from "@thestariva/ui";
import { Trash2 } from "lucide-react";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { orpc } from "~/orpc/react";

export function MasterclassDelete({
  id,
  title,
}: {
  id: string;
  title: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const deleteMasterclass = useMutation({
    ...orpc.admin.masterclasses.delete.mutationOptions(),
    onSuccess: () => {
      toast.success("Мастер-класс удалён");
      router.push(paths.admin.masterclasses);
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={deleteMasterclass.isPending}
          />
        }
      >
        <Trash2 className="size-4" />
        Удалить мастер-класс
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Удалить мастер-класс?</AlertDialogTitle>
          <AlertDialogDescription>
            Мастер-класс «{title}» будет удалён вместе со всеми уроками. Это
            действие нельзя отменить.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Отмена</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={deleteMasterclass.isPending}
            onClick={() => deleteMasterclass.mutate({ id })}
          >
            Удалить
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
