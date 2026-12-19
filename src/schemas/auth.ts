import { z } from '@/lib/zod';

/** The shortest password an account may have: Better Auth enforces it, the form says it first. */
export const MIN_PASSWORD_LENGTH = 8;

const NewPasswordSchema = z
  .string()
  .min(
    MIN_PASSWORD_LENGTH,
    `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères`,
  );

export const SignInSchema = z.object({
  email: z.email(),
  password: z.string().min(1, 'Entre ton mot de passe'),
});

export const SignUpSchema = z.object({
  name: z.string().trim().min(1, 'Entre ton prénom').max(50),
  email: z.email(),
  password: NewPasswordSchema,
});

export const ForgotPasswordSchema = z.object({ email: z.email() });

export const ResetPasswordSchema = z.object({ password: NewPasswordSchema });
