export interface User {
  id: string,
  email: string,
  password: string,
  createdAt: string
}

export interface AuthPayload {
  id: string,
  email: string
}

export interface Group {
  id: string,
  name: string,
  createdBy: string,
  createdAt: string
}
