import { useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../contexts/AuthContext";
import { getApiErrorMessage } from "../services/auth.service";
import { loginFormSchema, type LoginFormValues } from "../validators/auth.schema";

type LocationState = {
  from?: {
    pathname?: string;
  };
};

export function LoginPage(): JSX.Element {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { login, isLoggingIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState | null;
  const redirectTo = state?.from?.pathname ?? "/";

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginFormValues>({
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);

    const parsedValues = loginFormSchema.safeParse(values);

    if (!parsedValues.success) {
      for (const issue of parsedValues.error.issues) {
        const field = issue.path[0];

        if (field === "email" || field === "password") {
          setError(field, {
            message: issue.message,
          });
        }
      }

      return;
    }

    try {
      await login(parsedValues.data);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setSubmitError(getApiErrorMessage(error));
    }
  });

  return (
    <main className="min-h-screen bg-[#FFF8FB] text-confectionery-graphite">
      <section className="mx-auto grid min-h-screen w-full max-w-5xl items-center gap-8 px-6 py-8 md:grid-cols-[1fr_380px]">
        <div>
          <p className="text-sm font-medium uppercase text-confectionery-muted">
            Amor e biscoito
          </p>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Gestao da confeitaria</h1>
        </div>

        <form
          className="rounded-lg border border-[#E9D4DE] bg-white p-6 shadow-sm"
          onSubmit={onSubmit}
          noValidate
        >
          <h2 className="text-xl font-semibold">Entrar</h2>

          <div className="mt-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-confectionery-muted" htmlFor="email">
                E-mail
              </label>
              <input
                id="email"
                className="mt-2 w-full rounded-md border border-[#D8C7CF] bg-white px-3 py-2 text-base outline-none transition focus:border-confectionery-info"
                type="email"
                autoComplete="email"
                {...register("email")}
              />
              {errors.email?.message ? (
                <p className="mt-2 text-sm text-[#A63B31]">{errors.email.message}</p>
              ) : null}
            </div>

            <div>
              <label className="text-sm font-medium text-confectionery-muted" htmlFor="password">
                Senha
              </label>
              <input
                id="password"
                className="mt-2 w-full rounded-md border border-[#D8C7CF] bg-white px-3 py-2 text-base outline-none transition focus:border-confectionery-info"
                type="password"
                autoComplete="current-password"
                {...register("password")}
              />
              {errors.password?.message ? (
                <p className="mt-2 text-sm text-[#A63B31]">{errors.password.message}</p>
              ) : null}
            </div>
          </div>

          {submitError ? (
            <p className="mt-5 rounded-md border border-[#F0B7AF] bg-[#FFF5F3] px-3 py-2 text-sm text-[#8A2F27]">
              {submitError}
            </p>
          ) : null}

          <button
            className="mt-6 w-full rounded-md bg-confectionery-pink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#C6447A] disabled:cursor-not-allowed disabled:bg-[#D8A8BD]"
            type="submit"
            disabled={isLoggingIn}
          >
            {isLoggingIn ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </section>
    </main>
  );
}
