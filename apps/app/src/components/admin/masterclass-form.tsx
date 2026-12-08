"use client";

import { isDefinedError } from "@orpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { paths } from "@thestariva/config";
import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  toast,
} from "@thestariva/ui";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { orpc } from "~/orpc/react";

type Category = "clothing" | "interior" | "accessories" | "decor" | "other";
type Level = "beginner" | "intermediate" | "advanced";

interface TranslationFields {
  title?: string;
  subtitle?: string;
  description?: string;
  whatYouLearn?: string[];
  materials?: string[];
  briefHowTo?: string;
  briefOutro?: string;
}

type Translations = Partial<
  Record<"fr" | "es" | "ru" | "de", TranslationFields>
>;

export interface MasterclassFormData {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  whatYouLearn: string[];
  materials: string[];
  briefHowTo: string;
  briefOutro: string;
  translations: Translations;
  category: Category;
  level: Level;
  priceCents: number;
  currency: string;
  featured: boolean;
  sortOrder: number;
  releaseAt: Date | null;
  boostyUrl: string | null;
  supportChatUrl: string | null;
  coverUrl: string | null;
  briefImageUrl: string | null;
  published: boolean;
}

/**
 * Editable text of one locale. Lists are edited as newline-separated text —
 * one bullet per line, empty lines are dropped on submit.
 */
interface LocaleFieldsState {
  title: string;
  subtitle: string;
  description: string;
  whatYouLearn: string;
  materials: string;
  briefHowTo: string;
  briefOutro: string;
}

const emptyLocaleFields: LocaleFieldsState = {
  title: "",
  subtitle: "",
  description: "",
  whatYouLearn: "",
  materials: "",
  briefHowTo: "",
  briefOutro: "",
};

function toLocaleFields(
  source:
    | {
        title: string;
        subtitle: string;
        description: string;
        whatYouLearn: string[];
        materials: string[];
        briefHowTo: string;
        briefOutro: string;
      }
    | TranslationFields
    | undefined,
): LocaleFieldsState {
  if (!source) return { ...emptyLocaleFields };
  return {
    title: source.title ?? "",
    subtitle: source.subtitle ?? "",
    description: source.description ?? "",
    whatYouLearn: source.whatYouLearn?.join("\n") ?? "",
    materials: source.materials?.join("\n") ?? "",
    briefHowTo: source.briefHowTo ?? "",
    briefOutro: source.briefOutro ?? "",
  };
}

function splitLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

/** Empty strings mean "fall back to English" — drop them from translations. */
function toTranslation(
  fields: LocaleFieldsState,
): TranslationFields | undefined {
  const translation: TranslationFields = {};
  if (fields.title.trim()) translation.title = fields.title.trim();
  if (fields.subtitle.trim()) translation.subtitle = fields.subtitle.trim();
  if (fields.description.trim())
    translation.description = fields.description.trim();
  const whatYouLearn = splitLines(fields.whatYouLearn);
  if (whatYouLearn.length > 0) translation.whatYouLearn = whatYouLearn;
  const materials = splitLines(fields.materials);
  if (materials.length > 0) translation.materials = materials;
  if (fields.briefHowTo.trim())
    translation.briefHowTo = fields.briefHowTo.trim();
  if (fields.briefOutro.trim())
    translation.briefOutro = fields.briefOutro.trim();
  return Object.keys(translation).length > 0 ? translation : undefined;
}

function toDatetimeLocalValue(date: Date | null): string {
  if (!date) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const CATEGORY_LABELS: Record<Category, string> = {
  clothing: "Одежда",
  interior: "Интерьер",
  accessories: "Аксессуары",
  decor: "Декор",
  other: "Другое",
};

const LEVEL_LABELS: Record<Level, string> = {
  beginner: "Новичок",
  intermediate: "Средний",
  advanced: "Продвинутый",
};

const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/avif";
const MAX_IMAGE_SIZE_BYTES = 4 * 1024 * 1024;

type MasterclassImageKind = "cover" | "brief";

function MasterclassImageField({
  label,
  imageUrl,
  pending,
  onSelect,
}: {
  label: string;
  imageUrl: string | null;
  pending: boolean;
  onSelect: (file: File) => void;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="relative h-36 overflow-hidden rounded-md border bg-muted">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={label}
            fill
            sizes="(min-width: 640px) 320px, 100vw"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground text-sm">
            Нет изображения
          </div>
        )}
      </div>
      <Input
        type="file"
        accept={IMAGE_ACCEPT}
        disabled={pending}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (!file) return;
          if (file.size > MAX_IMAGE_SIZE_BYTES) {
            toast.error("Изображение должно быть не больше 4 МБ");
            return;
          }
          onSelect(file);
        }}
      />
      <p className="text-muted-foreground text-xs">
        JPEG, PNG, WebP или AVIF, до 4 МБ. Загрузка сохраняется сразу.
      </p>
    </div>
  );
}

function LocaleFields({
  value,
  onChange,
  requireTitle,
}: {
  value: LocaleFieldsState;
  onChange: (next: LocaleFieldsState) => void;
  requireTitle: boolean;
}) {
  const set = <K extends keyof LocaleFieldsState>(
    key: K,
    next: LocaleFieldsState[K],
  ) => onChange({ ...value, [key]: next });

  return (
    <div className="space-y-4 pt-2">
      <div className="space-y-2">
        <Label>Название</Label>
        <Input
          value={value.title}
          onChange={(e) => set("title", e.target.value)}
          required={requireTitle}
        />
      </div>
      <div className="space-y-2">
        <Label>Подзаголовок</Label>
        <Input
          value={value.subtitle}
          onChange={(e) => set("subtitle", e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label>Описание</Label>
        <Textarea
          value={value.description}
          onChange={(e) => set("description", e.target.value)}
          rows={4}
        />
      </div>
      <div className="space-y-2">
        <Label>Чему научится ученик — по пункту на строку</Label>
        <Textarea
          value={value.whatYouLearn}
          onChange={(e) => set("whatYouLearn", e.target.value)}
          rows={4}
        />
      </div>
      <div className="space-y-2">
        <Label>Материалы — по пункту на строку</Label>
        <Textarea
          value={value.materials}
          onChange={(e) => set("materials", e.target.value)}
          rows={4}
        />
      </div>
      <div className="space-y-2">
        <Label>Бриф: как плести</Label>
        <Textarea
          value={value.briefHowTo}
          onChange={(e) => set("briefHowTo", e.target.value)}
          rows={3}
        />
      </div>
      <div className="space-y-2">
        <Label>Бриф: финальное слово</Label>
        <Textarea
          value={value.briefOutro}
          onChange={(e) => set("briefOutro", e.target.value)}
          rows={3}
        />
      </div>
    </div>
  );
}

/**
 * Create/edit form for a masterclass. English is the default locale and is
 * stored in the base columns; French/Spanish panels edit the `translations`
 * object — fields left empty there fall back to English. Slug is only
 * editable on creation: it is part of public URLs.
 */
export function MasterclassForm({
  initialData,
}: {
  initialData?: MasterclassFormData;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [slug, setSlug] = useState(initialData?.slug ?? "");
  const [en, setEn] = useState<LocaleFieldsState>(() =>
    toLocaleFields(initialData),
  );
  const [fr, setFr] = useState<LocaleFieldsState>(() =>
    toLocaleFields(initialData?.translations?.fr),
  );
  const [es, setEs] = useState<LocaleFieldsState>(() =>
    toLocaleFields(initialData?.translations?.es),
  );
  const [ru, setRu] = useState<LocaleFieldsState>(() =>
    toLocaleFields(initialData?.translations?.ru),
  );
  const [de, setDe] = useState<LocaleFieldsState>(() =>
    toLocaleFields(initialData?.translations?.de),
  );
  const [category, setCategory] = useState<Category>(
    initialData?.category ?? "other",
  );
  const [level, setLevel] = useState<Level>(initialData?.level ?? "beginner");
  const [price, setPrice] = useState(() =>
    initialData ? String(initialData.priceCents / 100) : "0",
  );
  const [currency, setCurrency] = useState(initialData?.currency ?? "USD");
  const [featured, setFeatured] = useState(initialData?.featured ?? false);
  const [sortOrder, setSortOrder] = useState(() =>
    String(initialData?.sortOrder ?? 0),
  );
  const [releaseAt, setReleaseAt] = useState(() =>
    toDatetimeLocalValue(initialData?.releaseAt ?? null),
  );
  const [boostyUrl, setBoostyUrl] = useState(initialData?.boostyUrl ?? "");
  const [supportChatUrl, setSupportChatUrl] = useState(
    initialData?.supportChatUrl ?? "",
  );
  const [published, setPublished] = useState(initialData?.published ?? false);
  const [coverUrl, setCoverUrl] = useState(initialData?.coverUrl ?? null);
  const [briefImageUrl, setBriefImageUrl] = useState(
    initialData?.briefImageUrl ?? null,
  );
  const [slugError, setSlugError] = useState<string | null>(null);

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: orpc.admin.key() });
    router.refresh();
  };

  const create = useMutation({
    ...orpc.admin.masterclasses.create.mutationOptions(),
    onSuccess: async (created) => {
      toast.success("Мастер-класс создан");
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
      toast.success("Сохранено");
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

  const uploadImage = useMutation({
    ...orpc.admin.masterclasses.uploadImage.mutationOptions(),
    onSuccess: async (updated, variables) => {
      toast.success("Изображение загружено");
      if (variables.kind === "cover") {
        setCoverUrl(updated.coverUrl);
      } else {
        setBriefImageUrl(updated.briefImageUrl);
      }
      await invalidate();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const pending = create.isPending || update.isPending;

  function selectImage(kind: MasterclassImageKind, file: File) {
    if (!initialData) return;
    uploadImage.mutate({ masterclassId: initialData.id, kind, file });
  }

  function localizedValues() {
    const translations: Translations = {};
    const frTranslation = toTranslation(fr);
    if (frTranslation) translations.fr = frTranslation;
    const esTranslation = toTranslation(es);
    if (esTranslation) translations.es = esTranslation;
    const ruTranslation = toTranslation(ru);
    if (ruTranslation) translations.ru = ruTranslation;
    const deTranslation = toTranslation(de);
    if (deTranslation) translations.de = deTranslation;

    return {
      title: en.title.trim(),
      subtitle: en.subtitle.trim(),
      description: en.description.trim(),
      whatYouLearn: splitLines(en.whatYouLearn),
      materials: splitLines(en.materials),
      briefHowTo: en.briefHowTo.trim(),
      briefOutro: en.briefOutro.trim(),
      translations,
    };
  }

  function catalogValues() {
    const priceMajor = Number.parseFloat(price.replace(",", "."));
    return {
      category,
      level,
      priceCents: Number.isFinite(priceMajor)
        ? Math.max(0, Math.round(priceMajor * 100))
        : 0,
      currency,
      featured,
      sortOrder: Number.parseInt(sortOrder, 10) || 0,
      releaseAt: releaseAt ? new Date(releaseAt) : null,
      boostyUrl: boostyUrl.trim() || null,
      supportChatUrl: supportChatUrl.trim() || null,
    };
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSlugError(null);

    if (initialData) {
      update.mutate({
        id: initialData.id,
        ...localizedValues(),
        ...catalogValues(),
        status: published ? "published" : "draft",
      });
    } else {
      create.mutate({ slug, ...localizedValues(), ...catalogValues() });
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-2xl space-y-6">
      {!initialData && (
        <div className="space-y-2">
          <Label htmlFor="slug">Слаг (URL)</Label>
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

      <Tabs defaultValue="en">
        <TabsList>
          <TabsTrigger value="en">Английский</TabsTrigger>
          <TabsTrigger value="fr">Французский</TabsTrigger>
          <TabsTrigger value="es">Испанский</TabsTrigger>
          <TabsTrigger value="ru">Русский</TabsTrigger>
          <TabsTrigger value="de">Немецкий</TabsTrigger>
        </TabsList>
        <TabsContent value="en">
          <LocaleFields value={en} onChange={setEn} requireTitle />
        </TabsContent>
        <TabsContent value="fr">
          <p className="text-muted-foreground pt-2 text-sm">
            Пустые поля подставляются из английской версии.
          </p>
          <LocaleFields value={fr} onChange={setFr} requireTitle={false} />
        </TabsContent>
        <TabsContent value="es">
          <p className="text-muted-foreground pt-2 text-sm">
            Пустые поля подставляются из английской версии.
          </p>
          <LocaleFields value={es} onChange={setEs} requireTitle={false} />
        </TabsContent>
        <TabsContent value="ru">
          <p className="text-muted-foreground pt-2 text-sm">
            Пустые поля подставляются из английской версии.
          </p>
          <LocaleFields value={ru} onChange={setRu} requireTitle={false} />
        </TabsContent>
        <TabsContent value="de">
          <p className="text-muted-foreground pt-2 text-sm">
            Пустые поля подставляются из английской версии.
          </p>
          <LocaleFields value={de} onChange={setDe} requireTitle={false} />
        </TabsContent>
      </Tabs>

      {initialData ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <MasterclassImageField
            label="Обложка"
            imageUrl={coverUrl}
            pending={uploadImage.isPending}
            onSelect={(file) => selectImage("cover", file)}
          />
          <MasterclassImageField
            label="Картинка брифа"
            imageUrl={briefImageUrl}
            pending={uploadImage.isPending}
            onSelect={(file) => selectImage("brief", file)}
          />
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">
          Обложку и картинку брифа можно будет загрузить после создания
          мастер-класса.
        </p>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Категория</Label>
          <Select
            value={category}
            onValueChange={(value) => setCategory(value as Category)}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Уровень</Label>
          <Select
            value={level}
            onValueChange={(value) => setLevel(value as Level)}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(LEVEL_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Цена (0 — бесплатно)</Label>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label>Валюта</Label>
          <Select
            value={currency}
            onValueChange={(value) => setCurrency(value ?? "USD")}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="USD">USD</SelectItem>
              <SelectItem value="EUR">EUR</SelectItem>
              <SelectItem value="RUB">RUB</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Порядок сортировки</Label>
          <Input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label>Дата выпуска (необязательно)</Label>
          <Input
            type="datetime-local"
            value={releaseAt}
            onChange={(e) => setReleaseAt(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Ссылка на покупку в Boosty (необязательно)</Label>
        <Input
          type="url"
          value={boostyUrl}
          onChange={(e) => setBoostyUrl(e.target.value)}
          placeholder="https://boosty.to/…"
        />
      </div>

      <div className="space-y-2">
        <Label>Ссылка на чат поддержки (необязательно)</Label>
        <Input
          value={supportChatUrl}
          onChange={(e) => setSupportChatUrl(e.target.value)}
          placeholder="https://t.me/…"
        />
      </div>

      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2">
          <Switch
            id="featured"
            checked={featured}
            onCheckedChange={setFeatured}
          />
          <Label htmlFor="featured">Избранный</Label>
        </div>
        {initialData && (
          <div className="flex items-center gap-2">
            <Switch
              id="published"
              checked={published}
              onCheckedChange={setPublished}
            />
            <Label htmlFor="published">Опубликован</Label>
          </div>
        )}
      </div>

      <Button type="submit" disabled={pending}>
        {initialData ? "Сохранить" : "Создать"}
      </Button>
    </form>
  );
}
