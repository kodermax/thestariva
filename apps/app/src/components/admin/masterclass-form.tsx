"use client";

import { paths } from "@acme/config";
import { Button, Input, Label, Switch, Textarea, toast } from "@acme/ui";
import { isDefinedError } from "@orpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useRouter } from "~/i18n/navigation";
import { orpc } from "~/orpc/react";

/**
 * Create/edit form for a masterclass. Slug is only editable on creation —
 * it is part of public URLs, changing it later breaks links.
 */
export function MasterclassForm({
  initialData,
}: {
  initialData?: {
    id: string;
    slug: string;
    title: string;
    description: string;
    published: boolean;
  };
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const t = useTranslations("AdminMasterclasses.form");
  const [slug, setSlug] = useState(initialData?.slug ?? "");
  const [title, setTitle] = useState(initialData?.title ?? "");
  const [description, setDescription] = useState(
    initialData?.description ?? "",
  );
  const [published, setPublished] = useState(initialData?.published ?? false);
  const [slugError, setSlugError] = useState<string | null>(null);

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: orpc.admin.key() });
    router.refresh();
  };

  const create = useMutation({
    ...orpc.admin.masterclasses.create.mutationOptions(),
    onSuccess: async (created) => {
      toast.success(t("created"));
      await invalidate();
      router.push(paths.admin.masterclass(created.id));
    },
    onError: (error) => {
      if (isDefinedError(error) && error.code === "CONFLICT") {
        setSlugError(error.message);
        return;
      }
      toast.error(error.message);
    },
  });

  const update = useMutation({
    ...orpc.admin.masterclasses.update.mutationOptions(),
    onSuccess: async () => {
      toast.success(t("saved"));
      await invalidate();
    },
    onError: (error) => {
      if (isDefinedError(error) && error.code === "CONFLICT") {
        setSlugError(error.message);
        return;
      }
      toast.error(error.message);
    },
  });

  const pending = create.isPending || update.isPending;

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSlugError(null);

    if (initialData) {
      update.mutate({
        id: initialData.id,
        title,
        description,
        status: published ? "published" : "draft",
      });
    } else {
      create.mutate({ slug, title, description });
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-xl space-y-4">
      {!initialData && (
        <div className="space-y-2">
          <Label htmlFor="slug">{t("slugLabel")}</Label>
          <Input
            id="slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="macrame-wall-hanging"
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            required
          />
          {slugError && <p className="text-destructive text-sm">{slugError}</p>}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="title">{t("titleLabel")}</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">{t("descriptionLabel")}</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={5}
        />
      </div>

      {initialData && (
        <div className="flex items-center gap-2">
          <Switch
            id="published"
            checked={published}
            onCheckedChange={setPublished}
          />
          <Label htmlFor="published">{t("publishedLabel")}</Label>
        </div>
      )}

      <Button type="submit" disabled={pending}>
        {initialData ? t("save") : t("create")}
      </Button>
    </form>
  );
}
