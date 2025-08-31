import {
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
  boolean,
  integer,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// Users table - matches Clerk user structure
export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(), // Clerk user ID (user_xxxxx format)
    email: varchar("email", { length: 255 }).notNull().unique(),
    firstName: varchar("first_name", { length: 100 }),
    lastName: varchar("last_name", { length: 100 }),
    username: varchar("username", { length: 50 }).unique(),
    imageUrl: text("image_url"), // Profile picture URL from Clerk

    // Account status
    isActive: boolean("is_active").default(true).notNull(),
    emailVerified: boolean("email_verified").default(false).notNull(),

    // Metadata - useful for storing additional user preferences
    metadata: jsonb("metadata"), // Store JSON data like preferences, settings, etc.

    // Timestamps
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    lastLoginAt: timestamp("last_login_at"),
  },
  (table) => ({
    // Indexes for better query performance
    emailIdx: uniqueIndex("users_email_idx").on(table.email),
    usernameIdx: index("users_username_idx").on(table.username),
    activeUsersIdx: index("users_active_idx").on(table.isActive),
    createdAtIdx: index("users_created_at_idx").on(table.createdAt),
  }),
);

// Enhanced chats table
export const chats = pgTable(
  "chats",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),

    // Chat content
    message: text("message").notNull(),
    response: text("response").notNull(),

    // Chat metadata
    messageType: varchar("message_type", { length: 50 }).default("text"), // 'text', 'image', 'file', etc.
    responseModel: varchar("response_model", { length: 100 }), // Track which AI model was used
    responseTime: integer("response_time"), // Response time in milliseconds
    tokenCount: integer("token_count"), // Number of tokens used

    // Status and flags
    isBookmarked: boolean("is_bookmarked").default(false),
    isArchived: boolean("is_archived").default(false),

    // Additional context data
    context: jsonb("context"), // Store conversation context, settings, etc.

    // Timestamps
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    // Indexes for efficient queries
    userIdIdx: index("chats_user_id_idx").on(table.userId),
    createdAtIdx: index("chats_created_at_idx").on(table.createdAt),
    userCreatedAtIdx: index("chats_user_created_at_idx").on(
      table.userId,
      table.createdAt,
    ),
    bookmarkedIdx: index("chats_bookmarked_idx").on(table.isBookmarked),
    archivedIdx: index("chats_archived_idx").on(table.isArchived),
  }),
);

// Chat sessions/conversations table (optional - for grouping related chats)
export const chatSessions = pgTable(
  "chat_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),

    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),

    // Session settings
    model: varchar("model", { length: 100 }).default("gpt-3.5-turbo"),
    systemPrompt: text("system_prompt"),
    temperature: integer("temperature").default(70), // Store as integer (0-100)

    // Status
    isActive: boolean("is_active").default(true),
    isShared: boolean("is_shared").default(false),

    // Timestamps
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    lastMessageAt: timestamp("last_message_at"),
  },
  (table) => ({
    userIdIdx: index("chat_sessions_user_id_idx").on(table.userId),
    activeSessionsIdx: index("chat_sessions_active_idx").on(
      table.userId,
      table.isActive,
    ),
    lastMessageIdx: index("chat_sessions_last_message_idx").on(
      table.lastMessageAt,
    ),
  }),
);

// Update chats table to link to sessions (optional)
export const chatsWithSession = pgTable("chats", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  sessionId: uuid("session_id").references(() => chatSessions.id, {
    onDelete: "cascade",
  }),

  message: text("message").notNull(),
  response: text("response").notNull(),

  messageType: varchar("message_type", { length: 50 }).default("text"),
  responseModel: varchar("response_model", { length: 100 }),
  responseTime: integer("response_time"),
  tokenCount: integer("token_count"),

  isBookmarked: boolean("is_bookmarked").default(false),
  isArchived: boolean("is_archived").default(false),

  context: jsonb("context"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Define relationships for better querying
export const usersRelations = relations(users, ({ many }) => ({
  chats: many(chats),
  chatSessions: many(chatSessions),
}));

export const chatsRelations = relations(chats, ({ one }) => ({
  user: one(users, {
    fields: [chats.userId],
    references: [users.id],
  }),
}));

export const chatSessionsRelations = relations(
  chatSessions,
  ({ one, many }) => ({
    user: one(users, {
      fields: [chatSessions.userId],
      references: [users.id],
    }),
    chats: many(chats),
  }),
);
