import { SignJWT, jwtVerify } from 'jose'
import { env } from '../../config/env.js'

const secret = new TextEncoder().encode(env.JWT_ACCESS_SECRET)
const ISSUER = 'spendwise-api'

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60 // short-lived on purpose

// The token only says "this is user X until time T". It carries no other data.
export function signAccessToken(userId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuer(ISSUER)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(secret)
}

// Returns the user id if the token is genuine and not expired; throws otherwise.
export async function verifyAccessToken(token: string): Promise<string> {
  const { payload } = await jwtVerify(token, secret, {
    issuer: ISSUER,
    algorithms: ['HS256'], // accept only the algorithm we use
  })
  if (!payload.sub) throw new Error('Token has no subject')
  return payload.sub
}