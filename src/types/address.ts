export type CustomerAddress = {
  id: string;
  fullName: string;
  phone: string;
  streetAddress: string;
  apartment?: string;
  city: string;
  state: string;
  isDefault: boolean;
};

export type AddressDetails = Omit<CustomerAddress, "id" | "isDefault">;
