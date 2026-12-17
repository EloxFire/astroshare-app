export const UserRoles = {
  ADMIN: "admin",
  MEMBER: "member",
  SUBSCRIBER: "subscriber",
  PARTNER: "partner",
  GUEST: "guest",
  BANNED: "banned",
} as const;

export type UserRoles = typeof UserRoles[keyof typeof UserRoles];