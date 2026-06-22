import type { RequestHandler } from "express";
import type { ZodSchema } from "zod";

export function validateBody<TBody>(schema: ZodSchema<TBody>): RequestHandler {
  return (request, _response, next) => {
    const parsedBody = schema.parse(request.body);
    request.body = parsedBody;
    next();
  };
}

export function validateParams<TParams>(schema: ZodSchema<TParams>): RequestHandler {
  return (request, _response, next) => {
    const parsedParams = schema.parse(request.params);
    request.params = parsedParams as typeof request.params;
    next();
  };
}

export function validateQuery<TQuery>(schema: ZodSchema<TQuery>): RequestHandler {
  return (request, _response, next) => {
    const parsedQuery = schema.parse(request.query);
    request.query = parsedQuery as typeof request.query;
    next();
  };
}
