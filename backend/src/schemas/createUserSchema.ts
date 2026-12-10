import { z } from "zod";

export const createUserSchema = z
  .object({
    name: z.string().trim().min(1, "O nome é obrigatório.").max(255),
    email: z
      .string()
      .trim()
      .email("E-mail inválido.")
      .max(254)
      .transform((email) => email.toLowerCase()),
    password: z
      .string()
      .min(6, "A senha deve ter pelo menos 6 caracteres.")
      .regex(/\p{Ll}/u, "A senha deve conter uma letra minúscula.")
      .regex(/\p{Lu}/u, "A senha deve conter uma letra maiúscula.")
      .regex(/\p{N}/u, "A senha deve conter um número.")
      .regex(
        /[\p{P}\p{S}]/u,
        "A senha deve conter pelo menos um símbolo.",
      )
      .refine(
        (password) => Buffer.byteLength(password, "utf8") <= 72,
        "A senha excede o limite aceito pelo bcrypt.",
      ),
    mobile: z.string().trim().min(1, "O celular é obrigatório.").max(30),
    address: z
      .object({
        street: z.string().trim().min(1, "A rua é obrigatória.").max(255),
        number: z.string().trim().min(1, "O número é obrigatório.").max(20),
        complement: z
          .string()
          .trim()
          .max(255)
          .optional()
          .transform((value) => value || undefined),
        neighborhood: z
          .string()
          .trim()
          .min(1, "O bairro é obrigatório.")
          .max(255),
        zipCode: z.string().trim().min(1, "O CEP é obrigatório.").max(20),
        stateCode: z
          .string()
          .trim()
          .toUpperCase()
          .regex(/^[A-Z]{2}$/, "Selecione um estado válido."),
        stateName: z.string().trim().min(1).max(255),
        cityName: z.string().trim().min(1, "A cidade é obrigatória.").max(255),
      })
      .strict(),
  })
  .strict();

export type CreateUserDto = z.infer<typeof createUserSchema>;
