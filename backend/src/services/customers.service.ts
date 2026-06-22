import { AppError } from "../errors/app-error";
import { customersRepository } from "../repositories/customers.repository";
import type { CreateCustomerInput, ListQuery, UpdateCustomerInput } from "../validators/catalog.validators";

function mapCustomer(customer: Awaited<ReturnType<typeof customersRepository.findById>>) {
  if (!customer) {
    return null;
  }

  return {
    id: customer.id,
    name: customer.name,
    phone: customer.phone,
    email: customer.email,
    cpf: customer.cpf,
    birthDate: customer.birthDate?.toISOString().slice(0, 10) ?? null,
    street: customer.street,
    number: customer.number,
    complement: customer.complement,
    city: customer.city,
    state: customer.state,
    zipCode: customer.zipCode,
    notes: customer.notes,
    preferences: customer.preferences,
    dietaryRestrictions: customer.dietaryRestrictions,
    status: customer.status,
    createdAt: customer.createdAt.toISOString(),
    updatedAt: customer.updatedAt.toISOString(),
  };
}

async function getRequiredCustomer(id: string) {
  const customer = await customersRepository.findById(id);

  if (!customer) {
    throw new AppError({
      code: "CUSTOMER_NOT_FOUND",
      message: "Cliente nao encontrado.",
      statusCode: 404,
    });
  }

  return customer;
}

export const customersService = {
  async list(query: ListQuery) {
    const customers = await customersRepository.list(query);
    return customers.map((customer) => mapCustomer(customer)).filter(Boolean);
  },

  async getById(id: string) {
    return mapCustomer(await getRequiredCustomer(id));
  },

  async create(input: CreateCustomerInput) {
    return mapCustomer(await customersRepository.create(input));
  },

  async update(id: string, input: UpdateCustomerInput) {
    await getRequiredCustomer(id);
    return mapCustomer(await customersRepository.update(id, input));
  },

  async deactivate(id: string) {
    await getRequiredCustomer(id);
    return mapCustomer(await customersRepository.deactivate(id));
  },
};
