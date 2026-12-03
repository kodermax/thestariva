import { z } from "zod";

type AccountFormMessages = {
  nameMin: string;
  nameMax: string;
  languageRequired: string;
};

export const createAccountFormSchema = (messages: AccountFormMessages) =>
  z.object({
    name: z
      .string()
      .min(2, { message: messages.nameMin })
      .max(30, { message: messages.nameMax }),
    language: z.string({ message: messages.languageRequired }).optional(),
  });

export const accountFormSchema = createAccountFormSchema({
  nameMin: "Имя должно содержать не менее 2 символов.",
  nameMax: "Имя не должно быть длиннее 30 символов.",
  languageRequired: "Выберите язык.",
});

export type AccountFormValues = z.infer<typeof accountFormSchema>;
