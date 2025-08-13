export interface User {
  id: number;
  email: string;
  name: string;
  role: string; // 'user' | 'mod' | 'admin'
  blacklisted?: boolean;
  created_at?: string;
  updated_at?: string;
  password?: string; // hashed password; should be omitted in responses
}

// Type for user responses (without password)
export type UserResponse = Omit<User, 'password'>;

export interface UserRegistration {
  email: string;
  password: string;
  name: string;
}

export interface LoginData {
  strategy: 'local';
  email: string;
  password: string;
}
