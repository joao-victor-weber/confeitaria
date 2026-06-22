import { z } from "zod";

export const roleSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
  permissions: z.array(z.string()),
});

export const authenticatedUserSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().email(),
  status: z.enum(["ACTIVE", "INACTIVE", "LOCKED"]),
  roles: z.array(roleSchema),
  permissions: z.array(z.string()),
});

export const loginFormSchema = z.object({
  email: z.string().trim().email("Informe um e-mail valido.").transform((email) => email.toLowerCase()),
  password: z.string().min(8, "Informe uma senha com pelo menos 8 caracteres."),
});

export const authUserResponseSchema = z.object({
  data: z.object({
    user: authenticatedUserSchema,
  }),
  message: z.string(),
});

export type LoginFormValues = z.input<typeof loginFormSchema>;
export type LoginCredentials = z.infer<typeof loginFormSchema>;
export type AuthenticatedUser = z.infer<typeof authenticatedUserSchema>;
