import { z } from "zod";

export const loginBodySchema = z.object({
  email: z.string().trim().email("E-mail invalido.").transform((email) => email.toLowerCase()),
  password: z.string().min(8, "A senha deve ter pelo menos 8 caracteres."),
});

export type LoginBody = z.infer<typeof loginBodySchema>;
