import { isTeacher } from './auth';
import { err } from './http';

export async function guard() {
  if (!(await isTeacher())) return err('unauthorized', 'Мұғалім ретінде кіріңіз', 401);
  return null;
}
