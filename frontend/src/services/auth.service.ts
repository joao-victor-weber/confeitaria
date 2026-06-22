import axios from "axios";

import { api } from "./api";
import {
  authUserResponseSchema,
  type AuthenticatedUser,
  type LoginCredentials,
} from "../validators/auth.schema";

export async function loginRequest(credentials: LoginCredentials): Promise<AuthenticatedUser> {
  const response = await api.post<unknown>("/auth/login", credentials);
  const parsedResponse = authUserResponseSchema.parse(response.data);

  return parsedResponse.data.user;
}

export async function getCurrentUser(): Promise<AuthenticatedUser> {
  const response = await api.get<unknown>("/auth/me");
  const parsedResponse = authUserResponseSchema.parse(response.data);

  return parsedResponse.data.user;
}

export async function logoutRequest(): Promise<void> {
  await api.post("/auth/logout");
}

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const responseData = error.response?.data;

    if (
      typeof responseData === "object" &&
      responseData !== null &&
      "error" in responseData &&
      typeof responseData.error === "object" &&
      responseData.error !== null &&
      "message" in responseData.error &&
      typeof responseData.error.message === "string"
    ) {
      return responseData.error.message;
    }
  }

  return "Nao foi possivel concluir a operacao.";
}
