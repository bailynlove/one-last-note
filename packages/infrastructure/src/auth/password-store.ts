import type { PasswordAccount, PasswordAuthStore } from '@oln/application';
import { normalizeEmail } from '@oln/domain';
import { and, eq, gt, isNull } from 'drizzle-orm';
import type { Database } from '../db/client';
import { passwordActionTokens, passwordCredentials, sessions, users } from '../db/schema';

type AccountRow = {
  user: typeof users.$inferSelect;
  passwordHash: string | null;
};

function toAccount(row: AccountRow): PasswordAccount {
  return {
    id: row.user.id,
    email: row.user.email,
    displayName: row.user.displayName,
    avatarUrl: row.user.avatarUrl,
    createdAt: row.user.createdAt,
    updatedAt: row.user.updatedAt,
    passwordHash: row.passwordHash,
    verifiedAt: row.user.emailVerifiedAt,
  };
}

export function createPasswordAuthStore(database: Database): PasswordAuthStore {
  return {
    async findAccountByEmail(email) {
      const [row] = await database.db
        .select({ user: users, passwordHash: passwordCredentials.passwordHash })
        .from(users)
        .leftJoin(passwordCredentials, eq(passwordCredentials.userId, users.id))
        .where(eq(users.email, normalizeEmail(email)))
        .limit(1);

      return row ? toAccount(row) : null;
    },

    async createUnverifiedAccount(input) {
      return database.db.transaction(async (tx) => {
        const [user] = await tx
          .insert(users)
          .values({
            email: normalizeEmail(input.email),
            displayName: input.displayName,
            emailVerifiedAt: null,
            createdAt: input.now,
            updatedAt: input.now,
          })
          .onConflictDoNothing({ target: users.email })
          .returning();

        if (!user) {
          return null;
        }

        await tx.insert(passwordCredentials).values({
          userId: user.id,
          passwordHash: input.passwordHash,
          createdAt: input.now,
          updatedAt: input.now,
        });

        return toAccount({ user, passwordHash: input.passwordHash });
      });
    },

    async replacePassword(userId, passwordHash, now) {
      await database.db
        .insert(passwordCredentials)
        .values({
          userId,
          passwordHash,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: passwordCredentials.userId,
          set: { passwordHash, updatedAt: now },
        });
    },

    async markEmailVerified(userId, now) {
      await database.db
        .update(users)
        .set({ emailVerifiedAt: now, updatedAt: now })
        .where(and(eq(users.id, userId), isNull(users.emailVerifiedAt)));
    },

    async createToken(input) {
      await database.db.transaction(async (tx) => {
        await tx
          .update(passwordActionTokens)
          .set({ consumedAt: input.now })
          .where(
            and(
              eq(passwordActionTokens.userId, input.userId),
              eq(passwordActionTokens.purpose, input.purpose),
              isNull(passwordActionTokens.consumedAt),
            ),
          );

        await tx.insert(passwordActionTokens).values({
          userId: input.userId,
          purpose: input.purpose,
          tokenHash: input.tokenHash,
          expiresAt: input.expiresAt,
          createdAt: input.now,
        });
      });
    },

    async consumeToken(input) {
      const [row] = await database.db
        .update(passwordActionTokens)
        .set({ consumedAt: input.now })
        .where(
          and(
            eq(passwordActionTokens.tokenHash, input.tokenHash),
            eq(passwordActionTokens.purpose, input.purpose),
            isNull(passwordActionTokens.consumedAt),
            gt(passwordActionTokens.expiresAt, input.now),
          ),
        )
        .returning({ userId: passwordActionTokens.userId });

      return row?.userId ?? null;
    },

    async revokeSessions(userId, now) {
      await database.db
        .update(sessions)
        .set({ revokedAt: now })
        .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)));
    },
  };
}
