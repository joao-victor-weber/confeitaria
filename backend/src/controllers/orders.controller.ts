import type { RequestHandler } from "express";

import { ordersService } from "../services/orders.service";
import type {
  AvailableDatesQuery,
  CancelOrderInput,
  ChangeOrderStatusInput,
  ConfirmOrderInput,
  CreateOrderInput,
  OrdersListQuery,
  SimulateOrderInput,
  UpdateOrderInput,
} from "../validators/orders.validators";

export const simulateOrderAvailability: RequestHandler<
  unknown,
  unknown,
  SimulateOrderInput
> = async (request, response, next) => {
  try {
    response.status(200).json({
      data: await ordersService.simulate(request.body),
      message: "Disponibilidade simulada com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const calculateOrderDeliveryDate: RequestHandler<
  unknown,
  unknown,
  SimulateOrderInput
> = async (request, response, next) => {
  try {
    response.status(200).json({
      data: await ordersService.calculateDeliveryDate(request.body),
      message: "Data minima calculada com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const listAvailableDates: RequestHandler<
  unknown,
  unknown,
  unknown,
  AvailableDatesQuery
> = async (request, response, next) => {
  try {
    response.status(200).json({
      data: await ordersService.listAvailableDates(request.query),
      message: "Datas disponiveis listadas com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const listProductionSchedule: RequestHandler = async (_request, response, next) => {
  try {
    response.status(200).json({
      data: await ordersService.listProductionSchedule(),
      message: "Agenda de producao listada com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const listOrders: RequestHandler<unknown, unknown, unknown, OrdersListQuery> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await ordersService.list(request.query),
      message: "Pedidos listados com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const createOrder: RequestHandler<unknown, unknown, CreateOrderInput> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(201).json({
      data: await ordersService.create(request.body, request.user!),
      message: "Pedido criado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const getOrder: RequestHandler<{ id: string }> = async (request, response, next) => {
  try {
    response.status(200).json({
      data: await ordersService.getById(request.params.id),
      message: "Pedido encontrado.",
    });
  } catch (error) {
    next(error);
  }
};

export const updateOrder: RequestHandler<{ id: string }, unknown, UpdateOrderInput> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await ordersService.update(request.params.id, request.body, request.user!),
      message: "Pedido atualizado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const confirmOrder: RequestHandler<{ id: string }, unknown, ConfirmOrderInput> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await ordersService.confirm(request.params.id, request.body, request.user!),
      message: "Pedido confirmado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const cancelOrder: RequestHandler<{ id: string }, unknown, CancelOrderInput> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await ordersService.cancel(request.params.id, request.body, request.user!),
      message: "Pedido cancelado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const changeOrderStatus: RequestHandler<
  { id: string },
  unknown,
  ChangeOrderStatusInput
> = async (request, response, next) => {
  try {
    response.status(200).json({
      data: await ordersService.changeStatus(request.params.id, request.body, request.user!),
      message: "Status do pedido atualizado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const listOrderReservations: RequestHandler<{ id: string }> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await ordersService.getReservations(request.params.id),
      message: "Reservas do pedido listadas com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const recalculateOrderReservations: RequestHandler<{ id: string }> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await ordersService.recalculateReservations(request.params.id, request.user!),
      message: "Reservas do pedido recalculadas com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const releaseOrderReservations: RequestHandler<{ id: string }, unknown, CancelOrderInput> =
  async (request, response, next) => {
    try {
      response.status(200).json({
        data: await ordersService.releaseReservations(request.params.id, request.body, request.user!),
        message: "Reservas do pedido liberadas com sucesso.",
      });
    } catch (error) {
      next(error);
    }
  };

export const reprocessPendingOrders: RequestHandler = async (request, response, next) => {
  try {
    response.status(200).json({
      data: await ordersService.reprocessPending(request.user!),
      message: "Pedidos pendentes reprocessados com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};
