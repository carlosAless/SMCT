import { z } from "zod";

export const loginSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email("E-mail inválido.")
      .max(254)
      .transform((email) => email.toLowerCase()),
    password: z
      .string()
      .min(1, "A senha é obrigatória.")
      .max(72, "A senha excede o limite aceito."),
  })
  .strict();

export type LoginDto = z.infer<typeof loginSchema>;
