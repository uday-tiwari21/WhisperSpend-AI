import { hash, verify } from '@node-rs/argon2'

// Argon2id with the library's secure defaults. The result contains the salt and
// settings, so a single string is all we need to store.
export function hashPassword(plain: string): Promise<string> {
  return hash(plain)
}

export async function verifyPassword(storedHash: string, plain: string): Promise<boolean> {
  try {
    return await verify(storedHash, plain)
  } catch {
    return false // a malformed hash never counts as a match
  }
}

// A real hash of a throwaway password. Login checks against it when the email is
// unknown, so "no such account" takes about as long as "wrong password".
let dummyHash: Promise<string> | undefined
export function getDummyHash(): Promise<string> {
  dummyHash ??= hash('this-is-not-a-real-password')
  return dummyHash
}