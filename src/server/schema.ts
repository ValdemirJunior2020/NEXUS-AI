import {sqliteTable,text,integer,index} from "drizzle-orm/sqlite-core";
export const chats=sqliteTable("chats",{ownerId:text("owner_id").notNull().default("legacy"),id:text("id").primaryKey(),title:text("title").notNull(),updatedAt:integer("updated_at").notNull(),instructions:text("instructions").notNull().default("")});
export const messages=sqliteTable("messages",{id:text("id").primaryKey(),chatId:text("chat_id").notNull().references(()=>chats.id,{onDelete:"cascade"}),role:text("role",{enum:["user","assistant"]}).notNull(),content:text("content").notNull(),status:text("status").notNull(),model:text("model").notNull(),createdAt:integer("created_at").notNull()},t=>[index("messages_chat_time").on(t.chatId,t.createdAt)]);
export const runs=sqliteTable("runs",{id:text("id").primaryKey(),chatId:text("chat_id").notNull().references(()=>chats.id,{onDelete:"cascade"}),messageId:text("message_id").notNull().references(()=>messages.id,{onDelete:"cascade"}),mode:text("mode").notNull(),status:text("status").notNull(),createdAt:integer("created_at").notNull()});
export const events=sqliteTable("events",{id:integer("id").primaryKey({autoIncrement:true}),runId:text("run_id").notNull().references(()=>runs.id,{onDelete:"cascade"}),stage:text("stage").notNull(),status:text("status").notNull(),summary:text("summary").notNull()});

export const memories=sqliteTable("memories",{ownerId:text("owner_id").notNull().default("legacy"),id:text("id").primaryKey(),content:text("content").notNull(),createdAt:integer("created_at").notNull()});

export const users=sqliteTable("users",{id:text("id").primaryKey(),email:text("email").notNull().unique(),passwordHash:text("password_hash").notNull(),role:text("role",{enum:["admin","member"]}).notNull(),active:integer("active").notNull().default(1),createdAt:integer("created_at").notNull()});
export const sessions=sqliteTable("sessions",{id:text("id").primaryKey(),userId:text("user_id").notNull().references(()=>users.id,{onDelete:"cascade"}),expiresAt:integer("expires_at").notNull()});
export const invites=sqliteTable("invites",{id:text("id").primaryKey(),email:text("email").notNull(),expiresAt:integer("expires_at").notNull()});
