# Pinterest Engine -- Database Schema

## Engine

MariaDB 10.11+ via Prisma ORM (mysql connector).

## Conventions

- All tables use `id` as auto-increment BIGINT primary key.
- All tables include `created_at` and `updated_at` DATETIME(3) columns.
- Soft-delete via `deleted_at` DATETIME(3) nullable where noted.
- Workspace isolation: most tables carry `workspace_id` FK.
- UUIDs stored as CHAR(36) where external identifiers are needed.
- Enums stored as VARCHAR with CHECK constraints or Prisma enums.

---

## Domain 1: Users and Workspaces

### users
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    | Auto-increment               |
| email            | VARCHAR(255) | UNIQUE                       |
| password_hash    | VARCHAR(255) |                              |
| name             | VARCHAR(255) |                              |
| avatar_url       | TEXT         | Nullable                     |
| email_verified   | BOOLEAN      | Default false                |
| created_at       | DATETIME(3)  |                              |
| updated_at       | DATETIME(3)  |                              |

### workspaces
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| name             | VARCHAR(255) |                              |
| slug             | VARCHAR(100) | UNIQUE                       |
| owner_id         | BIGINT FK    | -> users.id                  |
| created_at       | DATETIME(3)  |                              |
| updated_at       | DATETIME(3)  |                              |

### workspace_members
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| workspace_id     | BIGINT FK    | -> workspaces.id             |
| user_id          | BIGINT FK    | -> users.id                  |
| role             | ENUM         | owner, admin, member, viewer |
| created_at       | DATETIME(3)  |                              |
| UNIQUE(workspace_id, user_id) |  |                              |

### user_settings
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| user_id          | BIGINT FK    | -> users.id                  |
| key              | VARCHAR(100) |                              |
| value            | TEXT         | JSON-encoded                 |
| UNIQUE(user_id, key) |          |                              |

---

## Domain 2: Pinterest Accounts

### pinterest_accounts
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| workspace_id     | BIGINT FK    | -> workspaces.id             |
| pinterest_user_id| VARCHAR(100) |                              |
| username         | VARCHAR(255) |                              |
| display_name     | VARCHAR(255) |                              |
| profile_image    | TEXT         | Nullable                     |
| is_active        | BOOLEAN      | Default true                 |
| created_at       | DATETIME(3)  |                              |
| updated_at       | DATETIME(3)  |                              |

### pinterest_tokens
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| account_id       | BIGINT FK    | -> pinterest_accounts.id     |
| access_token     | TEXT         | Encrypted                    |
| refresh_token    | TEXT         | Encrypted, nullable          |
| token_type       | VARCHAR(50)  |                              |
| scopes           | TEXT         | Comma-separated              |
| expires_at       | DATETIME(3)  | Nullable                     |
| created_at       | DATETIME(3)  |                              |
| updated_at       | DATETIME(3)  |                              |

### pinterest_boards
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| workspace_id     | BIGINT FK    | -> workspaces.id             |
| account_id       | BIGINT FK    | -> pinterest_accounts.id, nullable |
| pinterest_board_id| VARCHAR(100)| Nullable (null for external/AI boards) |
| name             | VARCHAR(255) |                              |
| description      | TEXT         | Nullable                     |
| url              | TEXT         | Nullable                     |
| board_type       | ENUM         | owned, external, ai_suggested |
| topic            | VARCHAR(255) | Nullable                     |
| pin_count        | INT          | Nullable                     |
| relevance_score  | DECIMAL(5,2) | Nullable                     |
| is_publishing_target | BOOLEAN  | Default false (true only for owned) |
| last_synced_at   | DATETIME(3)  | Nullable                     |
| created_at       | DATETIME(3)  |                              |
| updated_at       | DATETIME(3)  |                              |

---

## Domain 3: Campaigns

### campaigns
| Column                | Type         | Notes                        |
|-----------------------|--------------|------------------------------|
| id                    | BIGINT PK    |                              |
| workspace_id          | BIGINT FK    | -> workspaces.id             |
| name                  | VARCHAR(255) |                              |
| primary_keyword       | VARCHAR(255) |                              |
| destination_url       | TEXT         |                              |
| description           | TEXT         | Nullable                     |
| pin_count_requested   | INT          |                              |
| pinterest_account_id  | BIGINT FK    | -> pinterest_accounts.id, nullable |
| drive_folder_id       | VARCHAR(255) | Nullable (Google Drive folder ID) |
| status                | ENUM         | draft, active, paused, completed, archived |
| autopilot_enabled     | BOOLEAN      | Default false                |
| autopilot_config      | JSON         | Nullable (gates, intervals)  |
| research_config       | JSON         | Nullable (depth, providers)  |
| publishing_config     | JSON         | Nullable (schedule prefs)    |
| created_at            | DATETIME(3)  |                              |
| updated_at            | DATETIME(3)  |                              |
| deleted_at            | DATETIME(3)  | Nullable, soft-delete        |

---

## Domain 4: Research

### research_runs
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| campaign_id      | BIGINT FK    | -> campaigns.id              |
| run_type         | ENUM         | initial, refresh, manual     |
| status           | ENUM         | pending, running, completed, failed |
| started_at       | DATETIME(3)  | Nullable                     |
| completed_at     | DATETIME(3)  | Nullable                     |
| keywords_found   | INT          | Default 0                    |
| keywords_qualified| INT         | Default 0                    |
| error_message    | TEXT         | Nullable                     |
| created_at       | DATETIME(3)  |                              |

### research_tasks
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| run_id           | BIGINT FK    | -> research_runs.id          |
| agent_type       | ENUM         | planner, autocomplete, pin_research, board_discovery, ai_expansion, quality |
| status           | ENUM         | pending, running, completed, failed, skipped |
| input_data       | JSON         | Nullable                     |
| output_data      | JSON         | Nullable                     |
| error_message    | TEXT         | Nullable                     |
| started_at       | DATETIME(3)  | Nullable                     |
| completed_at     | DATETIME(3)  | Nullable                     |
| created_at       | DATETIME(3)  |                              |

### campaign_keywords
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| campaign_id      | BIGINT FK    | -> campaigns.id              |
| keyword          | VARCHAR(500) |                              |
| normalized       | VARCHAR(500) | Lowercase, trimmed           |
| source           | ENUM         | autocomplete, pin_content, board, ai_generated, manual, extension |
| intent           | ENUM         | product, commercial, informational, inspirational, seasonal, audience, problem, comparison |
| relevance_score  | DECIMAL(5,2) | 0-100                        |
| opportunity_score| DECIMAL(5,2) | 0-100, nullable              |
| is_primary       | BOOLEAN      | Default false                |
| is_qualified     | BOOLEAN      | Default false                |
| first_seen_at    | DATETIME(3)  |                              |
| last_seen_at     | DATETIME(3)  |                              |
| created_at       | DATETIME(3)  |                              |
| updated_at       | DATETIME(3)  |                              |
| UNIQUE(campaign_id, normalized) |  |                            |

### keyword_board_mappings
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| keyword_id       | BIGINT FK    | -> campaign_keywords.id      |
| board_id         | BIGINT FK    | -> pinterest_boards.id       |
| match_score      | DECIMAL(5,2) |                              |
| created_at       | DATETIME(3)  |                              |
| UNIQUE(keyword_id, board_id) |   |                              |

### keyword_observations
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| keyword_id       | BIGINT FK    | -> campaign_keywords.id      |
| run_id           | BIGINT FK    | -> research_runs.id          |
| observation_type | ENUM         | search_suggestion, pin_title, board_match, trend_signal |
| raw_data         | JSON         |                              |
| created_at       | DATETIME(3)  |                              |

### research_boards
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| run_id           | BIGINT FK    | -> research_runs.id          |
| board_id         | BIGINT FK    | -> pinterest_boards.id       |
| discovery_method | ENUM         | pin_association, search, ai_suggested |
| relevance_score  | DECIMAL(5,2) |                              |
| created_at       | DATETIME(3)  |                              |

---

## Domain 5: Prompts and Generation

### prompt_templates
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| workspace_id     | BIGINT FK    | -> workspaces.id             |
| name             | VARCHAR(255) |                              |
| prompt_text      | TEXT         |                              |
| category         | VARCHAR(100) | Nullable                     |
| ai_provider      | ENUM         | gemini, openai               |
| model            | VARCHAR(100) |                              |
| aspect_ratio     | VARCHAR(20)  | Default '2:3'                |
| quality          | VARCHAR(50)  | Nullable                     |
| negative_prompt  | TEXT         | Nullable                     |
| is_active        | BOOLEAN      | Default true                 |
| version          | INT          | Default 1                    |
| created_at       | DATETIME(3)  |                              |
| updated_at       | DATETIME(3)  |                              |

### prompt_references
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| prompt_id        | BIGINT FK    | -> prompt_templates.id       |
| file_name        | VARCHAR(255) |                              |
| drive_file_id    | VARCHAR(255) | Nullable                     |
| mime_type        | VARCHAR(100) |                              |
| file_size        | BIGINT       |                              |
| width            | INT          | Nullable                     |
| height           | INT          | Nullable                     |
| sort_order       | INT          | Default 0                    |
| created_at       | DATETIME(3)  |                              |

### campaign_prompts (join table)
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| campaign_id      | BIGINT FK    | -> campaigns.id              |
| prompt_id        | BIGINT FK    | -> prompt_templates.id       |
| sort_order       | INT          | Default 0                    |
| created_at       | DATETIME(3)  |                              |
| UNIQUE(campaign_id, prompt_id) |  |                             |

### image_generation_jobs
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| campaign_id      | BIGINT FK    | -> campaigns.id              |
| prompt_id        | BIGINT FK    | -> prompt_templates.id       |
| keyword_id       | BIGINT FK    | -> campaign_keywords.id, nullable |
| provider         | ENUM         | gemini, openai               |
| model            | VARCHAR(100) |                              |
| input_params     | JSON         | Full generation parameters   |
| status           | ENUM         | queued, processing, completed, failed, cancelled |
| error_message    | TEXT         | Nullable                     |
| cost_estimate    | DECIMAL(10,4)| Nullable                     |
| actual_cost      | DECIMAL(10,4)| Nullable                     |
| provider_usage   | JSON         | Nullable (tokens, etc.)      |
| started_at       | DATETIME(3)  | Nullable                     |
| completed_at     | DATETIME(3)  | Nullable                     |
| created_at       | DATETIME(3)  |                              |

### generated_images
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| job_id           | BIGINT FK    | -> image_generation_jobs.id  |
| campaign_id      | BIGINT FK    | -> campaigns.id              |
| drive_file_id    | VARCHAR(255) | Nullable (set after upload)  |
| drive_folder_id  | VARCHAR(255) | Nullable                     |
| file_name        | VARCHAR(255) |                              |
| mime_type        | VARCHAR(100) |                              |
| file_size        | BIGINT       | Nullable                     |
| width            | INT          | Nullable                     |
| height           | INT          | Nullable                     |
| checksum         | VARCHAR(64)  | Nullable                     |
| upload_status    | ENUM         | pending, uploading, uploaded, failed |
| is_available     | BOOLEAN      | Default true                 |
| created_at       | DATETIME(3)  |                              |
| updated_at       | DATETIME(3)  |                              |

---

## Domain 6: Google Drive

### google_drive_connections
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| workspace_id     | BIGINT FK    | -> workspaces.id             |
| google_email     | VARCHAR(255) |                              |
| access_token     | TEXT         | Encrypted                    |
| refresh_token    | TEXT         | Encrypted                    |
| token_expires_at | DATETIME(3)  |                              |
| scopes           | TEXT         |                              |
| is_active        | BOOLEAN      | Default true                 |
| created_at       | DATETIME(3)  |                              |
| updated_at       | DATETIME(3)  |                              |

### google_drive_folders
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| connection_id    | BIGINT FK    | -> google_drive_connections.id |
| campaign_id      | BIGINT FK    | -> campaigns.id, nullable    |
| drive_folder_id  | VARCHAR(255) |                              |
| folder_name      | VARCHAR(255) |                              |
| folder_path      | TEXT         | Nullable                     |
| purpose          | ENUM         | root, generated, approved, published, reference, metadata |
| created_at       | DATETIME(3)  |                              |

---

## Domain 7: Pins and Publishing

### pins
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| campaign_id      | BIGINT FK    | -> campaigns.id              |
| image_id         | BIGINT FK    | -> generated_images.id       |
| keyword_id       | BIGINT FK    | -> campaign_keywords.id, nullable |
| board_id         | BIGINT FK    | -> pinterest_boards.id, nullable |
| title            | VARCHAR(100) |                              |
| description      | TEXT         |                              |
| alt_text         | VARCHAR(500) | Nullable                     |
| destination_url  | TEXT         |                              |
| secondary_keyword| VARCHAR(255) | Nullable                     |
| approval_status  | ENUM         | pending, approved, rejected  |
| approved_at      | DATETIME(3)  | Nullable                     |
| created_at       | DATETIME(3)  |                              |
| updated_at       | DATETIME(3)  |                              |

### publishing_queue
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| pin_id           | BIGINT FK    | -> pins.id                   |
| account_id       | BIGINT FK    | -> pinterest_accounts.id     |
| scheduled_at     | DATETIME(3)  | Nullable                     |
| publish_method   | ENUM         | api, chrome_assisted         |
| status           | ENUM         | queued, scheduled, submitted, published, failed, awaiting_human, verification_pending |
| pinterest_pin_id | VARCHAR(100) | Nullable (set after publish) |
| published_url    | TEXT         | Nullable                     |
| attempt_count    | INT          | Default 0                    |
| last_error       | TEXT         | Nullable                     |
| published_at     | DATETIME(3)  | Nullable                     |
| created_at       | DATETIME(3)  |                              |
| updated_at       | DATETIME(3)  |                              |

### publishing_schedules
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| workspace_id     | BIGINT FK    | -> workspaces.id             |
| account_id       | BIGINT FK    | -> pinterest_accounts.id     |
| timezone         | VARCHAR(50)  | Default 'UTC'                |
| max_pins_per_day | INT          | Default 25                   |
| min_interval_minutes | INT      | Default 30                   |
| preferred_hours  | JSON         | Array of hours [9,12,15,18]  |
| active_days      | JSON         | Array of weekdays [1,2,3,4,5,6,7] |
| is_active        | BOOLEAN      | Default true                 |
| created_at       | DATETIME(3)  |                              |
| updated_at       | DATETIME(3)  |                              |

### publishing_logs
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| queue_id         | BIGINT FK    | -> publishing_queue.id       |
| action           | VARCHAR(100) |                              |
| status           | VARCHAR(50)  |                              |
| details          | JSON         | Nullable                     |
| created_at       | DATETIME(3)  |                              |

---

## Domain 8: Chrome Extension

### extension_devices
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| user_id          | BIGINT FK    | -> users.id                  |
| device_id        | CHAR(36)     | UNIQUE, generated UUID       |
| device_name      | VARCHAR(255) | Nullable                     |
| browser          | VARCHAR(50)  | Nullable                     |
| last_active_at   | DATETIME(3)  |                              |
| is_active        | BOOLEAN      | Default true                 |
| created_at       | DATETIME(3)  |                              |

### extension_collected_items
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| device_id        | BIGINT FK    | -> extension_devices.id      |
| campaign_id      | BIGINT FK    | -> campaigns.id, nullable    |
| item_type        | ENUM         | keyword, pin, board          |
| raw_data         | JSON         |                              |
| pinterest_url    | TEXT         | Nullable                     |
| status           | ENUM         | collected, submitted, processed, rejected |
| created_at       | DATETIME(3)  |                              |

---

## Domain 9: Google Sheets

### google_sheets_connections
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| workspace_id     | BIGINT FK    | -> workspaces.id             |
| connection_id    | BIGINT FK    | -> google_drive_connections.id |
| spreadsheet_id   | VARCHAR(255) |                              |
| spreadsheet_name | VARCHAR(255) |                              |
| sync_direction   | ENUM         | import, export, bidirectional |
| is_active        | BOOLEAN      | Default true                 |
| last_synced_at   | DATETIME(3)  | Nullable                     |
| created_at       | DATETIME(3)  |                              |
| updated_at       | DATETIME(3)  |                              |

### google_sheets_sync_logs
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| connection_id    | BIGINT FK    | -> google_sheets_connections.id |
| direction        | ENUM         | import, export               |
| rows_processed   | INT          | Default 0                    |
| rows_created     | INT          | Default 0                    |
| rows_updated     | INT          | Default 0                    |
| errors           | JSON         | Nullable                     |
| created_at       | DATETIME(3)  |                              |

---

## Domain 10: Analytics

### pinterest_analytics
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| pin_id           | BIGINT FK    | -> pins.id                   |
| pinterest_pin_id | VARCHAR(100) |                              |
| date             | DATE         |                              |
| impressions      | INT          | Default 0                    |
| saves            | INT          | Default 0                    |
| pin_clicks       | INT          | Default 0                    |
| outbound_clicks  | INT          | Default 0                    |
| created_at       | DATETIME(3)  |                              |
| UNIQUE(pin_id, date) |          |                              |

---

## Domain 11: Settings and Usage

### ai_provider_settings
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| workspace_id     | BIGINT FK    | -> workspaces.id             |
| provider         | ENUM         | gemini, openai               |
| api_key          | TEXT         | Encrypted                    |
| default_model    | VARCHAR(100) | Nullable                     |
| is_active        | BOOLEAN      | Default true                 |
| created_at       | DATETIME(3)  |                              |
| updated_at       | DATETIME(3)  |                              |
| UNIQUE(workspace_id, provider) | |                              |

### usage_logs
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| workspace_id     | BIGINT FK    | -> workspaces.id             |
| campaign_id      | BIGINT FK    | -> campaigns.id, nullable    |
| service          | VARCHAR(100) | gemini, openai, drive, pinterest, sheets |
| operation        | VARCHAR(100) |                              |
| cost             | DECIMAL(10,4)| Nullable                     |
| tokens_input     | INT          | Nullable                     |
| tokens_output    | INT          | Nullable                     |
| metadata         | JSON         | Nullable                     |
| created_at       | DATETIME(3)  |                              |

### audit_logs
| Column           | Type         | Notes                        |
|------------------|--------------|------------------------------|
| id               | BIGINT PK    |                              |
| workspace_id     | BIGINT FK    | -> workspaces.id             |
| user_id          | BIGINT FK    | -> users.id, nullable        |
| action           | VARCHAR(100) |                              |
| resource_type    | VARCHAR(100) |                              |
| resource_id      | BIGINT       | Nullable                     |
| details          | JSON         | Nullable                     |
| ip_address       | VARCHAR(45)  | Nullable                     |
| created_at       | DATETIME(3)  |                              |

---

## Entity Relationship Summary

```
users 1--* workspace_members *--1 workspaces
workspaces 1--* campaigns
workspaces 1--* pinterest_accounts
workspaces 1--* prompt_templates
workspaces 1--* google_drive_connections
workspaces 1--* ai_provider_settings

campaigns 1--* research_runs 1--* research_tasks
campaigns 1--* campaign_keywords 1--* keyword_observations
campaigns 1--* campaign_keywords 1--* keyword_board_mappings
campaigns *--* prompt_templates (via campaign_prompts)
campaigns 1--* image_generation_jobs
campaigns 1--* generated_images
campaigns 1--* pins

pinterest_accounts 1--* pinterest_tokens
pinterest_accounts 1--* pinterest_boards

prompt_templates 1--* prompt_references

image_generation_jobs 1--1 generated_images
generated_images 1--1 pins

pins 1--* publishing_queue 1--* publishing_logs
pins 1--* pinterest_analytics

users 1--* extension_devices 1--* extension_collected_items
```

## Index Strategy

- All FK columns get indexes.
- `campaign_keywords(campaign_id, normalized)` UNIQUE.
- `campaign_keywords(campaign_id, is_qualified)` for qualified keyword queries.
- `publishing_queue(status, scheduled_at)` for scheduler worker.
- `pinterest_analytics(pin_id, date)` UNIQUE.
- `usage_logs(workspace_id, service, created_at)` for cost queries.
- `audit_logs(workspace_id, created_at)` for recent activity.
