import { User } from '../models';
import { hashPassword, verifyPassword } from '../utils/password';

/**
 * Faz a senha do admin seguir a variável ADMIN_PASSWORD.
 *
 * O seed só usa ADMIN_PASSWORD na primeira vez, quando cria o admin. Sem isto, trocar a variável
 * depois (por exemplo, no painel do Render) não mudava nada: o banco continuava com a senha antiga.
 * Agora, a cada subida da API, se ADMIN_PASSWORD estiver definida e for diferente da senha guardada,
 * a senha do admin é atualizada. Sem a variável, nada muda.
 */
export async function syncAdminPassword(
  password = process.env.ADMIN_PASSWORD,
  email = 'admin@conecta.dev',
): Promise<boolean> {
  if (!password) return false;
  const admin = await User.findOne({ where: { email, role: 'admin' } });
  if (!admin || (await verifyPassword(password, admin.passwordHash))) return false;
  await admin.update({ passwordHash: await hashPassword(password) });
  return true;
}
