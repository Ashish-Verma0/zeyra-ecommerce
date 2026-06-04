export type Step = 1 | 2 | 3 | 4;

export type PersonalDetails = {
  firstName: string;
  lastName: string;
  email: string;
  dialCode: string;
  mobile: string;
  addressLine1: string;
  addressLine2: string;
  country: string;
  state: string;
  city: string;
  pin: string;
};

export type PasswordData = {
  password: string;
  confirmPassword: string;
};

