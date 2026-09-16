export interface User {
  id: number
  name: string
  email: string
}

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput extends LoginInput {
  name: string
  password_confirmation: string
}

export interface ResetPasswordInput extends LoginInput {
  token: string
  password_confirmation: string
}

export type FieldErrors = Record<string, string[]>
