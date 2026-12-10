"use client";

import { isDefinedError } from "@orpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { paths } from "@thestariva/config";
import { Button, Input, toast } from "@thestariva/ui";
import { KeyRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useRouter } from "~/i18n/navigation";
import { orpc } from "~/orpc/react";

export function ActivationCodeForm({ compact = false }: { compact?: boolean }) {
  const t = useTranslations("Student.activation");
  const router = useRouter();
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");

  const redeem = useMutation({
    ...orpc.masterclass.redeemCode.mutationOptions(),
    onSuccess: (result) => {
      toast.success(t("success", { title: result.masterclass.title }));
      void queryClient.invalidateQueries({
        queryKey: orpc.masterclass.key(),
      });
      router.push(paths.masterclasses.detail(result.masterclass.slug));
      router.refresh();
    },
    onError: (error) => {
      if (isDefinedError(error)) {
        toast.error(error.message);
        return;
      }
      toast.error(t("failed"));
    },
  });

  return (
    <form
      className="flex flex-col gap-3 sm:flex-row"
      onSubmit={(event) => {
        event.preventDefault();
        if (code.trim()) redeem.mutate({ code });
      }}
    >
      <div className="relative flex-1">
        <KeyRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-studio-thread" />
        <Input
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          placeholder={t("placeholder")}
          aria-label={t("label")}
          autoComplete="off"
          maxLength={16}
          className="h-11 border-studio-line bg-white/80 pl-9 font-mono tracking-[0.16em] uppercase focus-visible:border-studio-thread"
        />
      </div>
      <Button
        type="submit"
        size={compact ? "default" : "lg"}
        disabled={redeem.isPending || code.trim().length < 4}
        className="bg-studio-thread text-white hover:bg-studio-thread/90"
      >
        {redeem.isPending ? t("activating") : t("activate")}
      </Button>
    </form>
  );
}
