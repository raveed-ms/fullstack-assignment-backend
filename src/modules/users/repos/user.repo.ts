import { User, UserRegistration } from '../types';

export interface UserRepo {
  find(query?: any): Promise<User[]>;
  count(query?: any): Promise<number>;
  get(id: number): Promise<User>;
  create(data: UserRegistration): Promise<User>;
  patch(id: number, data: Partial<User>): Promise<User>;
  remove(id: number): Promise<void>;
}
