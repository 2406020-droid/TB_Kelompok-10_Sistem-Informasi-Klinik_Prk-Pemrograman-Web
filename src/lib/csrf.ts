import { randomBytes } from 'crypto'
import { getSession } from './session'

/**
 * Token CSRF (pola double-submit) untuk Server Action yang menerima form POST.
 *
 * Catatan status: helper ini tersedia dan sudah diuji, tetapi belum dipasang
 * pada form mana pun. Saat ini perlindungan Server Action bersandar pada
 * pemeriksaan `Origin` yang dilakukan Next.js, ditambah guard role di setiap
 * action.
 */
export async function getCsrfToken(): Promise<string> {
  const session = await getSession()
  if (!session.csrfToken) {
    session.csrfToken = randomBytes(32).toString('hex')
    await session.save()
  }
  return session.csrfToken ?? ''
}

export async function verifyCsrfToken(token: string | undefined): Promise<boolean> {
  if (!token) return false
  const session = await getSession()
  return session.csrfToken === token
}

export async function invalidateCsrfToken(): Promise<void> {
  const session = await getSession()
  session.csrfToken = undefined
  await session.save()
}
