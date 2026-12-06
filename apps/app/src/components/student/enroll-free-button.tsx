"use client";

import { useMutation } from "@tanstack/react-query";
import { Button, toast } from "@thestariva/ui";
import { useTranslations } from "next-intl";
import { useRouter } from "~/i18n/navigation";
import { orpc } from "~/orpc/react";

export function EnrollFreeButton({
  masterclassId,
  className,
}: {
  masterclassId: string;
  className?: string;
}) {
  const t = useTranslations("Student.enroll");
  const router = useRouter();
  const enroll = useMutation({
    ...orpc.masterclass.enrollFree.mutationOptions(),
    onSuccess: () => {
      toast.success(t("added"));
      router.refresh();
    },
    onError: (error) => toast.error(error.message || t("failed")),
  });

  return (
    <Button
      type="button"
      variant="outline"
      className={className}
      disabled={enroll.isPending}
      onClick={() => enroll.mutate({ masterclassId })}
    >
      {enroll.isPending ? t("adding") : t("add")}
    </Button>
  );
}
