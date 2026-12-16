import type { Request } from 'express';

export interface StaffActor {
  id: string;
  username: string;
  name: string;
  roles: string[];
}

export type StaffAuthenticatedRequest = Request & {
  staff?: StaffActor;
};
