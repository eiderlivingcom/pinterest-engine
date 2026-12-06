-- CreateTable
CREATE TABLE `users` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(255) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `avatar_url` TEXT NULL,
    `email_verified` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `workspaces` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(255) NOT NULL,
    `slug` VARCHAR(100) NOT NULL,
    `owner_id` BIGINT NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `workspaces_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `workspace_members` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `workspace_id` BIGINT NOT NULL,
    `user_id` BIGINT NOT NULL,
    `role` VARCHAR(20) NOT NULL DEFAULT 'member',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `workspace_members_workspace_id_user_id_key`(`workspace_id`, `user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_settings` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT NOT NULL,
    `key` VARCHAR(100) NOT NULL,
    `value` TEXT NOT NULL,

    UNIQUE INDEX `user_settings_user_id_key_key`(`user_id`, `key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pinterest_accounts` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `workspace_id` BIGINT NOT NULL,
    `pinterest_user_id` VARCHAR(100) NOT NULL,
    `username` VARCHAR(255) NOT NULL,
    `display_name` VARCHAR(255) NOT NULL,
    `profile_image` TEXT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pinterest_tokens` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `account_id` BIGINT NOT NULL,
    `access_token` TEXT NOT NULL,
    `refresh_token` TEXT NULL,
    `token_type` VARCHAR(50) NOT NULL,
    `scopes` TEXT NOT NULL,
    `expires_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pinterest_boards` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `workspace_id` BIGINT NOT NULL,
    `account_id` BIGINT NULL,
    `pinterest_board_id` VARCHAR(100) NULL,
    `name` VARCHAR(255) NOT NULL,
    `description` TEXT NULL,
    `url` TEXT NULL,
    `board_type` VARCHAR(20) NOT NULL DEFAULT 'owned',
    `topic` VARCHAR(255) NULL,
    `pin_count` INTEGER NULL,
    `relevance_score` DECIMAL(5, 2) NULL,
    `is_publishing_target` BOOLEAN NOT NULL DEFAULT false,
    `last_synced_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `campaigns` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `workspace_id` BIGINT NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `primary_keyword` VARCHAR(255) NOT NULL,
    `destination_url` TEXT NOT NULL,
    `description` TEXT NULL,
    `pin_count_requested` INTEGER NOT NULL,
    `pinterest_account_id` BIGINT NULL,
    `drive_folder_id` VARCHAR(255) NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'draft',
    `autopilot_enabled` BOOLEAN NOT NULL DEFAULT false,
    `autopilot_config` JSON NULL,
    `research_config` JSON NULL,
    `publishing_config` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `research_runs` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `campaign_id` BIGINT NOT NULL,
    `run_type` VARCHAR(20) NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'pending',
    `started_at` DATETIME(3) NULL,
    `completed_at` DATETIME(3) NULL,
    `keywords_found` INTEGER NOT NULL DEFAULT 0,
    `keywords_qualified` INTEGER NOT NULL DEFAULT 0,
    `error_message` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `research_tasks` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `run_id` BIGINT NOT NULL,
    `agent_type` VARCHAR(30) NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'pending',
    `input_data` JSON NULL,
    `output_data` JSON NULL,
    `error_message` TEXT NULL,
    `started_at` DATETIME(3) NULL,
    `completed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `campaign_keywords` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `campaign_id` BIGINT NOT NULL,
    `keyword` VARCHAR(500) NOT NULL,
    `normalized` VARCHAR(500) NOT NULL,
    `source` VARCHAR(30) NOT NULL,
    `intent` VARCHAR(30) NULL,
    `relevance_score` DECIMAL(5, 2) NULL,
    `opportunity_score` DECIMAL(5, 2) NULL,
    `is_primary` BOOLEAN NOT NULL DEFAULT false,
    `is_qualified` BOOLEAN NOT NULL DEFAULT false,
    `first_seen_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `last_seen_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `campaign_keywords_campaign_id_is_qualified_idx`(`campaign_id`, `is_qualified`),
    UNIQUE INDEX `campaign_keywords_campaign_id_normalized_key`(`campaign_id`, `normalized`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `keyword_observations` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `keyword_id` BIGINT NOT NULL,
    `run_id` BIGINT NOT NULL,
    `observation_type` VARCHAR(30) NOT NULL,
    `raw_data` JSON NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `keyword_board_mappings` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `keyword_id` BIGINT NOT NULL,
    `board_id` BIGINT NOT NULL,
    `match_score` DECIMAL(5, 2) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `keyword_board_mappings_keyword_id_board_id_key`(`keyword_id`, `board_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `research_boards` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `run_id` BIGINT NOT NULL,
    `board_id` BIGINT NOT NULL,
    `discovery_method` VARCHAR(30) NOT NULL,
    `relevance_score` DECIMAL(5, 2) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `prompt_templates` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `workspace_id` BIGINT NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `prompt_text` TEXT NOT NULL,
    `category` VARCHAR(100) NULL,
    `ai_provider` VARCHAR(20) NOT NULL,
    `model` VARCHAR(100) NOT NULL,
    `aspect_ratio` VARCHAR(20) NOT NULL DEFAULT '2:3',
    `quality` VARCHAR(50) NULL,
    `negative_prompt` TEXT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `version` INTEGER NOT NULL DEFAULT 1,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `prompt_references` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `prompt_id` BIGINT NOT NULL,
    `file_name` VARCHAR(255) NOT NULL,
    `drive_file_id` VARCHAR(255) NULL,
    `mime_type` VARCHAR(100) NOT NULL,
    `file_size` BIGINT NOT NULL,
    `width` INTEGER NULL,
    `height` INTEGER NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `campaign_prompts` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `campaign_id` BIGINT NOT NULL,
    `prompt_id` BIGINT NOT NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `campaign_prompts_campaign_id_prompt_id_key`(`campaign_id`, `prompt_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `image_generation_jobs` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `campaign_id` BIGINT NOT NULL,
    `prompt_id` BIGINT NOT NULL,
    `keyword_id` BIGINT NULL,
    `provider` VARCHAR(20) NOT NULL,
    `model` VARCHAR(100) NOT NULL,
    `input_params` JSON NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'queued',
    `error_message` TEXT NULL,
    `cost_estimate` DECIMAL(10, 4) NULL,
    `actual_cost` DECIMAL(10, 4) NULL,
    `provider_usage` JSON NULL,
    `started_at` DATETIME(3) NULL,
    `completed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `generated_images` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `job_id` BIGINT NOT NULL,
    `campaign_id` BIGINT NOT NULL,
    `drive_file_id` VARCHAR(255) NULL,
    `drive_folder_id` VARCHAR(255) NULL,
    `file_name` VARCHAR(255) NOT NULL,
    `mime_type` VARCHAR(100) NOT NULL,
    `file_size` BIGINT NULL,
    `width` INTEGER NULL,
    `height` INTEGER NULL,
    `checksum` VARCHAR(64) NULL,
    `upload_status` VARCHAR(20) NOT NULL DEFAULT 'pending',
    `is_available` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `generated_images_job_id_key`(`job_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `google_drive_connections` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `workspace_id` BIGINT NOT NULL,
    `google_email` VARCHAR(255) NOT NULL,
    `access_token` TEXT NOT NULL,
    `refresh_token` TEXT NOT NULL,
    `token_expires_at` DATETIME(3) NOT NULL,
    `scopes` TEXT NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `google_drive_folders` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `connection_id` BIGINT NOT NULL,
    `campaign_id` BIGINT NULL,
    `drive_folder_id` VARCHAR(255) NOT NULL,
    `folder_name` VARCHAR(255) NOT NULL,
    `folder_path` TEXT NULL,
    `purpose` VARCHAR(30) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pins` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `campaign_id` BIGINT NOT NULL,
    `image_id` BIGINT NOT NULL,
    `keyword_id` BIGINT NULL,
    `board_id` BIGINT NULL,
    `title` VARCHAR(100) NOT NULL,
    `description` TEXT NOT NULL,
    `alt_text` VARCHAR(500) NULL,
    `destination_url` TEXT NOT NULL,
    `secondary_keyword` VARCHAR(255) NULL,
    `approval_status` VARCHAR(20) NOT NULL DEFAULT 'pending',
    `approved_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `pins_image_id_key`(`image_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `publishing_queue` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `pin_id` BIGINT NOT NULL,
    `account_id` BIGINT NOT NULL,
    `scheduled_at` DATETIME(3) NULL,
    `publish_method` VARCHAR(20) NOT NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'queued',
    `pinterest_pin_id` VARCHAR(100) NULL,
    `published_url` TEXT NULL,
    `attempt_count` INTEGER NOT NULL DEFAULT 0,
    `last_error` TEXT NULL,
    `published_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `publishing_queue_status_scheduled_at_idx`(`status`, `scheduled_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `publishing_schedules` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `workspace_id` BIGINT NOT NULL,
    `account_id` BIGINT NOT NULL,
    `timezone` VARCHAR(50) NOT NULL DEFAULT 'UTC',
    `max_pins_per_day` INTEGER NOT NULL DEFAULT 25,
    `min_interval_minutes` INTEGER NOT NULL DEFAULT 30,
    `preferred_hours` JSON NOT NULL,
    `active_days` JSON NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `publishing_logs` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `queue_id` BIGINT NOT NULL,
    `action` VARCHAR(100) NOT NULL,
    `status` VARCHAR(50) NOT NULL,
    `details` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `extension_devices` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT NOT NULL,
    `device_id` CHAR(36) NOT NULL,
    `device_name` VARCHAR(255) NULL,
    `browser` VARCHAR(50) NULL,
    `last_active_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `extension_devices_device_id_key`(`device_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `extension_collected_items` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `device_id` BIGINT NOT NULL,
    `campaign_id` BIGINT NULL,
    `item_type` VARCHAR(20) NOT NULL,
    `raw_data` JSON NOT NULL,
    `pinterest_url` TEXT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'collected',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `google_sheets_connections` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `workspace_id` BIGINT NOT NULL,
    `connection_id` BIGINT NOT NULL,
    `spreadsheet_id` VARCHAR(255) NOT NULL,
    `spreadsheet_name` VARCHAR(255) NOT NULL,
    `sync_direction` VARCHAR(20) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `last_synced_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `google_sheets_sync_logs` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `connection_id` BIGINT NOT NULL,
    `direction` VARCHAR(20) NOT NULL,
    `rows_processed` INTEGER NOT NULL DEFAULT 0,
    `rows_created` INTEGER NOT NULL DEFAULT 0,
    `rows_updated` INTEGER NOT NULL DEFAULT 0,
    `errors` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pinterest_analytics` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `pin_id` BIGINT NOT NULL,
    `pinterest_pin_id` VARCHAR(100) NOT NULL,
    `date` DATE NOT NULL,
    `impressions` INTEGER NOT NULL DEFAULT 0,
    `saves` INTEGER NOT NULL DEFAULT 0,
    `pin_clicks` INTEGER NOT NULL DEFAULT 0,
    `outbound_clicks` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `pinterest_analytics_pin_id_date_key`(`pin_id`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ai_provider_settings` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `workspace_id` BIGINT NOT NULL,
    `provider` VARCHAR(20) NOT NULL,
    `api_key` TEXT NOT NULL,
    `default_model` VARCHAR(100) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ai_provider_settings_workspace_id_provider_key`(`workspace_id`, `provider`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `usage_logs` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `workspace_id` BIGINT NOT NULL,
    `campaign_id` BIGINT NULL,
    `service` VARCHAR(100) NOT NULL,
    `operation` VARCHAR(100) NOT NULL,
    `cost` DECIMAL(10, 4) NULL,
    `tokens_input` INTEGER NULL,
    `tokens_output` INTEGER NULL,
    `metadata` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `usage_logs_workspace_id_service_created_at_idx`(`workspace_id`, `service`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `audit_logs` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `workspace_id` BIGINT NOT NULL,
    `user_id` BIGINT NULL,
    `action` VARCHAR(100) NOT NULL,
    `resource_type` VARCHAR(100) NOT NULL,
    `resource_id` BIGINT NULL,
    `details` JSON NULL,
    `ip_address` VARCHAR(45) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `audit_logs_workspace_id_created_at_idx`(`workspace_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `workspaces` ADD CONSTRAINT `workspaces_owner_id_fkey` FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `workspace_members` ADD CONSTRAINT `workspace_members_workspace_id_fkey` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `workspace_members` ADD CONSTRAINT `workspace_members_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_settings` ADD CONSTRAINT `user_settings_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pinterest_accounts` ADD CONSTRAINT `pinterest_accounts_workspace_id_fkey` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pinterest_tokens` ADD CONSTRAINT `pinterest_tokens_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `pinterest_accounts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pinterest_boards` ADD CONSTRAINT `pinterest_boards_workspace_id_fkey` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pinterest_boards` ADD CONSTRAINT `pinterest_boards_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `pinterest_accounts`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `campaigns` ADD CONSTRAINT `campaigns_workspace_id_fkey` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `campaigns` ADD CONSTRAINT `campaigns_pinterest_account_id_fkey` FOREIGN KEY (`pinterest_account_id`) REFERENCES `pinterest_accounts`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `research_runs` ADD CONSTRAINT `research_runs_campaign_id_fkey` FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `research_tasks` ADD CONSTRAINT `research_tasks_run_id_fkey` FOREIGN KEY (`run_id`) REFERENCES `research_runs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `campaign_keywords` ADD CONSTRAINT `campaign_keywords_campaign_id_fkey` FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `keyword_observations` ADD CONSTRAINT `keyword_observations_keyword_id_fkey` FOREIGN KEY (`keyword_id`) REFERENCES `campaign_keywords`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `keyword_observations` ADD CONSTRAINT `keyword_observations_run_id_fkey` FOREIGN KEY (`run_id`) REFERENCES `research_runs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `keyword_board_mappings` ADD CONSTRAINT `keyword_board_mappings_keyword_id_fkey` FOREIGN KEY (`keyword_id`) REFERENCES `campaign_keywords`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `keyword_board_mappings` ADD CONSTRAINT `keyword_board_mappings_board_id_fkey` FOREIGN KEY (`board_id`) REFERENCES `pinterest_boards`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `research_boards` ADD CONSTRAINT `research_boards_run_id_fkey` FOREIGN KEY (`run_id`) REFERENCES `research_runs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `research_boards` ADD CONSTRAINT `research_boards_board_id_fkey` FOREIGN KEY (`board_id`) REFERENCES `pinterest_boards`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `prompt_templates` ADD CONSTRAINT `prompt_templates_workspace_id_fkey` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `prompt_references` ADD CONSTRAINT `prompt_references_prompt_id_fkey` FOREIGN KEY (`prompt_id`) REFERENCES `prompt_templates`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `campaign_prompts` ADD CONSTRAINT `campaign_prompts_campaign_id_fkey` FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `campaign_prompts` ADD CONSTRAINT `campaign_prompts_prompt_id_fkey` FOREIGN KEY (`prompt_id`) REFERENCES `prompt_templates`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `image_generation_jobs` ADD CONSTRAINT `image_generation_jobs_campaign_id_fkey` FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `image_generation_jobs` ADD CONSTRAINT `image_generation_jobs_prompt_id_fkey` FOREIGN KEY (`prompt_id`) REFERENCES `prompt_templates`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `image_generation_jobs` ADD CONSTRAINT `image_generation_jobs_keyword_id_fkey` FOREIGN KEY (`keyword_id`) REFERENCES `campaign_keywords`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `generated_images` ADD CONSTRAINT `generated_images_job_id_fkey` FOREIGN KEY (`job_id`) REFERENCES `image_generation_jobs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `generated_images` ADD CONSTRAINT `generated_images_campaign_id_fkey` FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `google_drive_connections` ADD CONSTRAINT `google_drive_connections_workspace_id_fkey` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `google_drive_folders` ADD CONSTRAINT `google_drive_folders_connection_id_fkey` FOREIGN KEY (`connection_id`) REFERENCES `google_drive_connections`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `google_drive_folders` ADD CONSTRAINT `google_drive_folders_campaign_id_fkey` FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pins` ADD CONSTRAINT `pins_campaign_id_fkey` FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pins` ADD CONSTRAINT `pins_image_id_fkey` FOREIGN KEY (`image_id`) REFERENCES `generated_images`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pins` ADD CONSTRAINT `pins_keyword_id_fkey` FOREIGN KEY (`keyword_id`) REFERENCES `campaign_keywords`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pins` ADD CONSTRAINT `pins_board_id_fkey` FOREIGN KEY (`board_id`) REFERENCES `pinterest_boards`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `publishing_queue` ADD CONSTRAINT `publishing_queue_pin_id_fkey` FOREIGN KEY (`pin_id`) REFERENCES `pins`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `publishing_queue` ADD CONSTRAINT `publishing_queue_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `pinterest_accounts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `publishing_schedules` ADD CONSTRAINT `publishing_schedules_workspace_id_fkey` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `publishing_schedules` ADD CONSTRAINT `publishing_schedules_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `pinterest_accounts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `publishing_logs` ADD CONSTRAINT `publishing_logs_queue_id_fkey` FOREIGN KEY (`queue_id`) REFERENCES `publishing_queue`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `extension_devices` ADD CONSTRAINT `extension_devices_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `extension_collected_items` ADD CONSTRAINT `extension_collected_items_device_id_fkey` FOREIGN KEY (`device_id`) REFERENCES `extension_devices`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `extension_collected_items` ADD CONSTRAINT `extension_collected_items_campaign_id_fkey` FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `google_sheets_connections` ADD CONSTRAINT `google_sheets_connections_workspace_id_fkey` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `google_sheets_connections` ADD CONSTRAINT `google_sheets_connections_connection_id_fkey` FOREIGN KEY (`connection_id`) REFERENCES `google_drive_connections`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `google_sheets_sync_logs` ADD CONSTRAINT `google_sheets_sync_logs_connection_id_fkey` FOREIGN KEY (`connection_id`) REFERENCES `google_sheets_connections`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pinterest_analytics` ADD CONSTRAINT `pinterest_analytics_pin_id_fkey` FOREIGN KEY (`pin_id`) REFERENCES `pins`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ai_provider_settings` ADD CONSTRAINT `ai_provider_settings_workspace_id_fkey` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `usage_logs` ADD CONSTRAINT `usage_logs_workspace_id_fkey` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_workspace_id_fkey` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

