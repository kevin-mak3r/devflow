CREATE TABLE IF NOT EXISTS "__EFMigrationsHistory" (
    "MigrationId" character varying(150) NOT NULL,
    "ProductVersion" character varying(32) NOT NULL,
    CONSTRAINT "PK___EFMigrationsHistory" PRIMARY KEY ("MigrationId")
);

START TRANSACTION;
CREATE TABLE organizations (
    "Id" uuid NOT NULL,
    "Name" character varying(150) NOT NULL,
    "Slug" character varying(100) NOT NULL,
    "Description" text,
    "LogoUrl" text,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone,
    CONSTRAINT "PK_organizations" PRIMARY KEY ("Id")
);

CREATE TABLE users (
    "Id" uuid NOT NULL,
    "Email" character varying(256) NOT NULL,
    "PasswordHash" text NOT NULL,
    "FullName" character varying(150) NOT NULL,
    "AvatarUrl" text,
    "JobTitle" text,
    "IsActive" boolean NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone,
    CONSTRAINT "PK_users" PRIMARY KEY ("Id")
);

CREATE TABLE labels (
    "Id" uuid NOT NULL,
    "OrganizationId" uuid NOT NULL,
    "Name" character varying(100) NOT NULL,
    "ColorHex" text NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone,
    CONSTRAINT "PK_labels" PRIMARY KEY ("Id"),
    CONSTRAINT "FK_labels_organizations_OrganizationId" FOREIGN KEY ("OrganizationId") REFERENCES organizations ("Id") ON DELETE CASCADE
);

CREATE TABLE projects (
    "Id" uuid NOT NULL,
    "OrganizationId" uuid NOT NULL,
    "Name" character varying(150) NOT NULL,
    "Key" character varying(10) NOT NULL,
    "Description" text,
    "Status" text NOT NULL,
    "TargetDate" timestamp with time zone,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone,
    CONSTRAINT "PK_projects" PRIMARY KEY ("Id"),
    CONSTRAINT "FK_projects_organizations_OrganizationId" FOREIGN KEY ("OrganizationId") REFERENCES organizations ("Id") ON DELETE CASCADE
);

CREATE TABLE teams (
    "Id" uuid NOT NULL,
    "OrganizationId" uuid NOT NULL,
    "Name" character varying(100) NOT NULL,
    "Description" text,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone,
    CONSTRAINT "PK_teams" PRIMARY KEY ("Id"),
    CONSTRAINT "FK_teams_organizations_OrganizationId" FOREIGN KEY ("OrganizationId") REFERENCES organizations ("Id") ON DELETE CASCADE
);

CREATE TABLE organization_members (
    "Id" uuid NOT NULL,
    "OrganizationId" uuid NOT NULL,
    "UserId" uuid NOT NULL,
    "Role" integer NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone,
    CONSTRAINT "PK_organization_members" PRIMARY KEY ("Id"),
    CONSTRAINT "FK_organization_members_organizations_OrganizationId" FOREIGN KEY ("OrganizationId") REFERENCES organizations ("Id") ON DELETE CASCADE,
    CONSTRAINT "FK_organization_members_users_UserId" FOREIGN KEY ("UserId") REFERENCES users ("Id") ON DELETE CASCADE
);

CREATE TABLE boards (
    "Id" uuid NOT NULL,
    "ProjectId" uuid NOT NULL,
    "Name" character varying(100) NOT NULL,
    "Description" text,
    "IsDefault" boolean NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone,
    CONSTRAINT "PK_boards" PRIMARY KEY ("Id"),
    CONSTRAINT "FK_boards_projects_ProjectId" FOREIGN KEY ("ProjectId") REFERENCES projects ("Id") ON DELETE CASCADE
);

CREATE TABLE project_members (
    "Id" uuid NOT NULL,
    "ProjectId" uuid NOT NULL,
    "UserId" uuid NOT NULL,
    "Role" integer NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone,
    CONSTRAINT "PK_project_members" PRIMARY KEY ("Id"),
    CONSTRAINT "FK_project_members_projects_ProjectId" FOREIGN KEY ("ProjectId") REFERENCES projects ("Id") ON DELETE CASCADE,
    CONSTRAINT "FK_project_members_users_UserId" FOREIGN KEY ("UserId") REFERENCES users ("Id") ON DELETE CASCADE
);

CREATE TABLE team_members (
    "Id" uuid NOT NULL,
    "TeamId" uuid NOT NULL,
    "UserId" uuid NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone,
    CONSTRAINT "PK_team_members" PRIMARY KEY ("Id"),
    CONSTRAINT "FK_team_members_teams_TeamId" FOREIGN KEY ("TeamId") REFERENCES teams ("Id") ON DELETE CASCADE,
    CONSTRAINT "FK_team_members_users_UserId" FOREIGN KEY ("UserId") REFERENCES users ("Id") ON DELETE CASCADE
);

CREATE TABLE board_columns (
    "Id" uuid NOT NULL,
    "BoardId" uuid NOT NULL,
    "Name" character varying(100) NOT NULL,
    "Position" integer NOT NULL,
    "ColorHex" text NOT NULL,
    "IsDoneColumn" boolean NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone,
    CONSTRAINT "PK_board_columns" PRIMARY KEY ("Id"),
    CONSTRAINT "FK_board_columns_boards_BoardId" FOREIGN KEY ("BoardId") REFERENCES boards ("Id") ON DELETE CASCADE
);

CREATE TABLE tasks (
    "Id" uuid NOT NULL,
    "ProjectId" uuid NOT NULL,
    "ColumnId" uuid NOT NULL,
    "TaskNumber" character varying(50) NOT NULL,
    "Title" character varying(250) NOT NULL,
    "Description" text,
    "Priority" integer NOT NULL,
    "Position" integer NOT NULL,
    "DueDate" timestamp with time zone,
    "CreatedByUserId" uuid NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone,
    CONSTRAINT "PK_tasks" PRIMARY KEY ("Id"),
    CONSTRAINT "FK_tasks_board_columns_ColumnId" FOREIGN KEY ("ColumnId") REFERENCES board_columns ("Id") ON DELETE RESTRICT,
    CONSTRAINT "FK_tasks_projects_ProjectId" FOREIGN KEY ("ProjectId") REFERENCES projects ("Id") ON DELETE CASCADE,
    CONSTRAINT "FK_tasks_users_CreatedByUserId" FOREIGN KEY ("CreatedByUserId") REFERENCES users ("Id") ON DELETE RESTRICT
);

CREATE TABLE activity_logs (
    "Id" uuid NOT NULL,
    "OrganizationId" uuid NOT NULL,
    "ProjectId" uuid,
    "TaskId" uuid,
    "UserId" uuid NOT NULL,
    "Action" character varying(100) NOT NULL,
    "Details" text NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone,
    CONSTRAINT "PK_activity_logs" PRIMARY KEY ("Id"),
    CONSTRAINT "FK_activity_logs_organizations_OrganizationId" FOREIGN KEY ("OrganizationId") REFERENCES organizations ("Id") ON DELETE CASCADE,
    CONSTRAINT "FK_activity_logs_projects_ProjectId" FOREIGN KEY ("ProjectId") REFERENCES projects ("Id") ON DELETE SET NULL,
    CONSTRAINT "FK_activity_logs_tasks_TaskId" FOREIGN KEY ("TaskId") REFERENCES tasks ("Id") ON DELETE SET NULL,
    CONSTRAINT "FK_activity_logs_users_UserId" FOREIGN KEY ("UserId") REFERENCES users ("Id") ON DELETE CASCADE
);

CREATE TABLE subtasks (
    "Id" uuid NOT NULL,
    "TaskId" uuid NOT NULL,
    "Title" character varying(250) NOT NULL,
    "IsCompleted" boolean NOT NULL,
    "Position" integer NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone,
    CONSTRAINT "PK_subtasks" PRIMARY KEY ("Id"),
    CONSTRAINT "FK_subtasks_tasks_TaskId" FOREIGN KEY ("TaskId") REFERENCES tasks ("Id") ON DELETE CASCADE
);

CREATE TABLE task_assignments (
    "Id" uuid NOT NULL,
    "TaskId" uuid NOT NULL,
    "UserId" uuid NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone,
    CONSTRAINT "PK_task_assignments" PRIMARY KEY ("Id"),
    CONSTRAINT "FK_task_assignments_tasks_TaskId" FOREIGN KEY ("TaskId") REFERENCES tasks ("Id") ON DELETE CASCADE,
    CONSTRAINT "FK_task_assignments_users_UserId" FOREIGN KEY ("UserId") REFERENCES users ("Id") ON DELETE CASCADE
);

CREATE TABLE task_comments (
    "Id" uuid NOT NULL,
    "TaskId" uuid NOT NULL,
    "UserId" uuid NOT NULL,
    "Content" text NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone,
    CONSTRAINT "PK_task_comments" PRIMARY KEY ("Id"),
    CONSTRAINT "FK_task_comments_tasks_TaskId" FOREIGN KEY ("TaskId") REFERENCES tasks ("Id") ON DELETE CASCADE,
    CONSTRAINT "FK_task_comments_users_UserId" FOREIGN KEY ("UserId") REFERENCES users ("Id") ON DELETE CASCADE
);

CREATE TABLE task_labels (
    "Id" uuid NOT NULL,
    "TaskId" uuid NOT NULL,
    "LabelId" uuid NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone,
    CONSTRAINT "PK_task_labels" PRIMARY KEY ("Id"),
    CONSTRAINT "FK_task_labels_labels_LabelId" FOREIGN KEY ("LabelId") REFERENCES labels ("Id") ON DELETE CASCADE,
    CONSTRAINT "FK_task_labels_tasks_TaskId" FOREIGN KEY ("TaskId") REFERENCES tasks ("Id") ON DELETE CASCADE
);

CREATE INDEX "IX_activity_logs_OrganizationId" ON activity_logs ("OrganizationId");

CREATE INDEX "IX_activity_logs_ProjectId" ON activity_logs ("ProjectId");

CREATE INDEX "IX_activity_logs_TaskId" ON activity_logs ("TaskId");

CREATE INDEX "IX_activity_logs_UserId" ON activity_logs ("UserId");

CREATE INDEX "IX_board_columns_BoardId" ON board_columns ("BoardId");

CREATE INDEX "IX_boards_ProjectId" ON boards ("ProjectId");

CREATE INDEX "IX_labels_OrganizationId" ON labels ("OrganizationId");

CREATE UNIQUE INDEX "IX_organization_members_OrganizationId_UserId" ON organization_members ("OrganizationId", "UserId");

CREATE INDEX "IX_organization_members_UserId" ON organization_members ("UserId");

CREATE UNIQUE INDEX "IX_organizations_Slug" ON organizations ("Slug");

CREATE UNIQUE INDEX "IX_project_members_ProjectId_UserId" ON project_members ("ProjectId", "UserId");

CREATE INDEX "IX_project_members_UserId" ON project_members ("UserId");

CREATE UNIQUE INDEX "IX_projects_OrganizationId_Key" ON projects ("OrganizationId", "Key");

CREATE INDEX "IX_subtasks_TaskId" ON subtasks ("TaskId");

CREATE UNIQUE INDEX "IX_task_assignments_TaskId_UserId" ON task_assignments ("TaskId", "UserId");

CREATE INDEX "IX_task_assignments_UserId" ON task_assignments ("UserId");

CREATE INDEX "IX_task_comments_TaskId" ON task_comments ("TaskId");

CREATE INDEX "IX_task_comments_UserId" ON task_comments ("UserId");

CREATE INDEX "IX_task_labels_LabelId" ON task_labels ("LabelId");

CREATE UNIQUE INDEX "IX_task_labels_TaskId_LabelId" ON task_labels ("TaskId", "LabelId");

CREATE INDEX "IX_tasks_ColumnId" ON tasks ("ColumnId");

CREATE INDEX "IX_tasks_CreatedByUserId" ON tasks ("CreatedByUserId");

CREATE UNIQUE INDEX "IX_tasks_ProjectId_TaskNumber" ON tasks ("ProjectId", "TaskNumber");

CREATE UNIQUE INDEX "IX_team_members_TeamId_UserId" ON team_members ("TeamId", "UserId");

CREATE INDEX "IX_team_members_UserId" ON team_members ("UserId");

CREATE INDEX "IX_teams_OrganizationId" ON teams ("OrganizationId");

CREATE UNIQUE INDEX "IX_users_Email" ON users ("Email");

INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
VALUES ('20261122224042_InitialCreate', '9.0.2');

COMMIT;

