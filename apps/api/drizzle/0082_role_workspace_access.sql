CREATE TABLE "instance_role_workspace_access" (
	"id" text PRIMARY KEY NOT NULL,
	"role_id" text NOT NULL,
	"workspace_id" text NOT NULL,
	"workspace_role" text NOT NULL,
	"created_at" timestamp DEFAULT (now() AT TIME ZONE 'utc') NOT NULL,
	CONSTRAINT "instance_role_workspace_access_role_workspace_unique" UNIQUE("role_id","workspace_id")
);
--> statement-breakpoint
CREATE TABLE "oidc_group_role_mapping" (
	"id" text PRIMARY KEY NOT NULL,
	"group" text NOT NULL,
	"role" text NOT NULL,
	"created_at" timestamp DEFAULT (now() AT TIME ZONE 'utc') NOT NULL,
	CONSTRAINT "oidc_group_role_mapping_group_role_unique" UNIQUE("group","role")
);
--> statement-breakpoint
ALTER TABLE "instance_settings" ADD COLUMN "oidc_groups_claim" text;--> statement-breakpoint
ALTER TABLE "workspace_member" ADD COLUMN "granted_by_role" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "instance_role_workspace_access" ADD CONSTRAINT "instance_role_workspace_access_role_id_instance_role_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."instance_role"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instance_role_workspace_access" ADD CONSTRAINT "instance_role_workspace_access_workspace_id_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspace"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "instance_role_workspace_access_workspaceId_idx" ON "instance_role_workspace_access" USING btree ("workspace_id");