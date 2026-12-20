import { sqliteTable, text, integer, uniqueIndex, index, primaryKey } from 'drizzle-orm/sqlite-core';
export const accounts = sqliteTable('accounts', {
  id:text('id').primaryKey(), subject:text('subject').notNull(), email:text('email').notNull(), displayName:text('display_name').notNull(), createdAt:integer('created_at').notNull(),
  phone:text('phone').notNull().default(''), authProvider:text('auth_provider').notNull().default('legacy'),
}, table => [uniqueIndex('accounts_subject_unique').on(table.subject)]);
export const accountData = sqliteTable('account_data', {
  accountId:text('account_id').primaryKey().references(() => accounts.id, {onDelete:'cascade'}), dataJson:text('data_json').notNull().default('{}'), revision:integer('revision').notNull().default(0), updatedAt:integer('updated_at').notNull(),
});
export const accountFiles = sqliteTable('account_files', {
  id:text('id').primaryKey(), accountId:text('account_id').notNull().references(() => accounts.id, {onDelete:'cascade'}), objectKey:text('object_key').notNull(), contentType:text('content_type').notNull(), createdAt:integer('created_at').notNull(),
}, table => [index('account_files_owner').on(table.accountId)]);

// Metadata only: one durable in-flight AI request per authenticated account.
export const checklistAiRequests = sqliteTable('checklist_ai_requests', {
  accountId:text('account_id').primaryKey().references(() => accounts.id,{onDelete:'cascade'}),
  token:text('token').notNull(),leaseUntil:integer('lease_until').notNull(),requestedAt:integer('requested_at').notNull(),
});

export const communityProfiles = sqliteTable('community_profiles', {
  accountId:text('account_id').primaryKey().references(() => accounts.id,{onDelete:'cascade'}),
  displayName:text('display_name').notNull(), friendCode:text('friend_code').notNull(), createdAt:integer('created_at').notNull(),
  showActivity:integer('show_activity').notNull().default(1),
  bio:text('bio').notNull().default(''),interestsJson:text('interests_json').notNull().default('[]'),
  statusText:text('status_text').notNull().default(''),mood:text('mood').notNull().default(''),theme:text('theme').notNull().default('sunny'),
  profileAudience:text('profile_audience').notNull().default('private'),updatedAt:integer('updated_at').notNull().default(0),
  avatarId:text('avatar_id').references(()=>accountFiles.id,{onDelete:'set null'}),coverId:text('cover_id').references(()=>accountFiles.id,{onDelete:'set null'}),
  avatarUpdatedAt:integer('avatar_updated_at').notNull().default(0),
}, table => [uniqueIndex('community_profile_code').on(table.friendCode)]);
export const communityGroups = sqliteTable('community_groups', {
  id:text('id').primaryKey(),ownerId:text('owner_id').notNull().references(() => communityProfiles.accountId,{onDelete:'cascade'}),
  name:text('name').notNull(),description:text('description').notNull().default(''),joinCode:text('join_code').notNull(),createdAt:integer('created_at').notNull(),
}, table => [uniqueIndex('community_group_code').on(table.joinCode)]);
export const communityGroupMembers = sqliteTable('community_group_members', {
  id:text('id').primaryKey(),groupId:text('group_id').notNull().references(() => communityGroups.id,{onDelete:'cascade'}),
  accountId:text('account_id').notNull().references(() => communityProfiles.accountId,{onDelete:'cascade'}),joinedAt:integer('joined_at').notNull(),
}, table => [uniqueIndex('community_group_members_once').on(table.groupId,table.accountId),index('community_group_members_account').on(table.accountId,table.groupId)]);
export const communityPresence = sqliteTable('community_presence', {
  id:text('id').primaryKey(),accountId:text('account_id').notNull().references(() => communityProfiles.accountId,{onDelete:'cascade'}),
  connectionId:text('connection_id').notNull(),seenAt:integer('seen_at').notNull(),
}, table => [uniqueIndex('community_presence_connection').on(table.accountId,table.connectionId),index('community_presence_seen').on(table.seenAt,table.accountId)]);
export const communityActivityReads = sqliteTable('community_activity_reads', {
  id:text('id').primaryKey(),accountId:text('account_id').notNull().references(() => accounts.id,{onDelete:'cascade'}),
  channel:text('channel').notNull(),seenAt:integer('seen_at').notNull(),
}, table => [uniqueIndex('community_activity_read_once').on(table.accountId,table.channel)]);
export const communityPosts = sqliteTable('community_posts', {
  id:text('id').primaryKey(),authorId:text('author_id').notNull().references(() => communityProfiles.accountId,{onDelete:'cascade'}),
  audience:text('audience').notNull(),topic:text('topic').notNull(),body:text('body').notNull(),createdAt:integer('created_at').notNull(),
  groupId:text('group_id').references(() => communityGroups.id,{onDelete:'cascade'}),
  kind:text('kind').notNull().default('post'),mood:text('mood').notNull().default(''),occurredOn:text('occurred_on').notNull().default(''),
  photosJson:text('photos_json').notNull().default('[]'),pinned:integer('pinned').notNull().default(0),
}, table => [index('community_posts_date').on(table.createdAt,table.id),index('community_posts_author_date').on(table.authorId,table.createdAt),index('community_posts_group_date').on(table.groupId,table.createdAt)]);
export const communityMedia=sqliteTable('community_media',{
  id:text('id').primaryKey().references(()=>accountFiles.id,{onDelete:'cascade'}),
  postId:text('post_id').references(()=>communityPosts.id,{onDelete:'cascade'}),
},table=>[index('community_media_post').on(table.postId)]);
export const communityComments = sqliteTable('community_comments', {
  id:text('id').primaryKey(),postId:text('post_id').notNull().references(() => communityPosts.id,{onDelete:'cascade'}),
  authorId:text('author_id').notNull().references(() => communityProfiles.accountId,{onDelete:'cascade'}),body:text('body').notNull(),createdAt:integer('created_at').notNull(),
}, table => [index('community_comments_post').on(table.postId,table.createdAt)]);
export const communityReactions = sqliteTable('community_reactions', {
  id:text('id').primaryKey(),postId:text('post_id').notNull().references(() => communityPosts.id,{onDelete:'cascade'}),
  accountId:text('account_id').notNull().references(() => accounts.id,{onDelete:'cascade'}),
}, table => [uniqueIndex('community_reactions_once').on(table.postId,table.accountId)]);
export const communityFriends = sqliteTable('community_friends', {
  id:text('id').primaryKey(),lowId:text('low_id').notNull().references(() => communityProfiles.accountId,{onDelete:'cascade'}),
  highId:text('high_id').notNull().references(() => communityProfiles.accountId,{onDelete:'cascade'}),requesterId:text('requester_id').notNull(),status:text('status').notNull(),createdAt:integer('created_at').notNull(),
}, table => [uniqueIndex('community_friend_pair').on(table.lowId,table.highId),index('community_friends_high').on(table.highId,table.status)]);
export const communitySaves = sqliteTable('community_saves', {
  id:text('id').primaryKey(),accountId:text('account_id').notNull().references(() => accounts.id,{onDelete:'cascade'}),entryId:text('entry_id').notNull(),createdAt:integer('created_at').notNull(),
}, table => [uniqueIndex('community_saves_once').on(table.accountId,table.entryId)]);

export const communityReports = sqliteTable('community_reports', {
  id:text('id').primaryKey(),postId:text('post_id').references(() => communityPosts.id,{onDelete:'set null'}),
  reporterId:text('reporter_id').notNull().references(() => accounts.id,{onDelete:'cascade'}),
  reason:text('reason').notNull(),detail:text('detail').notNull().default(''),bodySnapshot:text('body_snapshot').notNull(),
  authorName:text('author_name').notNull(),status:text('status').notNull().default('pending'),createdAt:integer('created_at').notNull(),
  targetKind:text('target_kind').notNull().default('post'),targetId:text('target_id'),
}, table => [uniqueIndex('community_reports_once').on(table.postId,table.reporterId),index('community_reports_status_date').on(table.status,table.createdAt),uniqueIndex('community_reports_target_once').on(table.targetKind,table.targetId,table.reporterId)]);
// A block hides both people from each other in feeds, profiles, comments and friend requests.
export const communityBlocks = sqliteTable('community_blocks', {
  blockerId:text('blocker_id').notNull().references(() => accounts.id,{onDelete:'cascade'}),blockedId:text('blocked_id').notNull().references(() => accounts.id,{onDelete:'cascade'}),createdAt:integer('created_at').notNull(),
}, table => [primaryKey({columns:[table.blockerId,table.blockedId]}),index('community_blocks_blocked').on(table.blockedId,table.blockerId)]);
// One row per sign-in (Firebase auth_time) so people can see their devices and sign one out remotely.
// A revoked row keeps blocking that sign-in, including tokens refreshed from it; a new sign-in gets a new row.
export const accountSessions = sqliteTable('account_sessions', {
  accountId:text('account_id').notNull().references(() => accounts.id,{onDelete:'cascade'}),authTime:integer('auth_time').notNull(),
  label:text('label').notNull().default(''),createdAt:integer('created_at').notNull(),lastSeen:integer('last_seen').notNull(),revokedAt:integer('revoked_at'),
}, table => [primaryKey({columns:[table.accountId,table.authTime]}),index('account_sessions_seen').on(table.accountId,table.lastSeen)]);
// Community terms must be accepted once (per version) before sharing with others.
export const communityTerms = sqliteTable('community_terms', {
  accountId:text('account_id').primaryKey().references(() => accounts.id,{onDelete:'cascade'}),version:text('version').notNull(),acceptedAt:integer('accepted_at').notNull(),
});

// A deletion manifest survives account FK cascades until owned blobs and Firebase are gone.
export const accountDeletions=sqliteTable('account_deletions',{
 id:text('id').primaryKey(),accountId:text('account_id').notNull(),subject:text('subject').notNull(),secretHash:text('secret_hash').notNull(),createdAt:integer('created_at').notNull(),leaseUntil:integer('lease_until').notNull().default(0),prepared:integer('prepared').notNull().default(0),
},table=>[uniqueIndex('account_deletions_subject').on(table.subject)]);
export const accountDeletionFiles=sqliteTable('account_deletion_files',{
 objectKey:text('object_key').primaryKey(),jobId:text('job_id').notNull().references(()=>accountDeletions.id,{onDelete:'cascade'}),
},table=>[index('account_deletion_files_job').on(table.jobId)]);
// A single global generation blocks registration requests authenticated before
// a completed deletion. It contains no per-account identifier or tombstone.
export const accountDeletionGeneration=sqliteTable('account_deletion_generation',{
 id:integer('id').primaryKey(),generation:integer('generation').notNull(),
});
// Upload permits and failed blob cleanups outlive account rows. Never expire an
// active upload automatically: deletion must not finish while a PUT may arrive.
export const accountUploads=sqliteTable('account_uploads',{
 id:text('id').primaryKey(),accountId:text('account_id').notNull(),objectKey:text('object_key').notNull(),state:text('state').notNull(),createdAt:integer('created_at').notNull(),
},table=>[index('account_uploads_owner_state').on(table.accountId,table.state)]);

export const editorialDrafts = sqliteTable('editorial_drafts', {
  contentKey: text('content_key').primaryKey(), revision: integer('revision').notNull(),
  entryJson: text('entry_json').notNull(), updatedAt: integer('updated_at').notNull(),
});
export const editorialReleases = sqliteTable('editorial_releases', {
  contentKey: text('content_key').notNull(), revision: integer('revision').notNull(),
  entryJson: text('entry_json').notNull(), imageId: text('image_id'),
  action: text('action').notNull(), restoredFrom: integer('restored_from'),
  publishedAt: integer('published_at').notNull(), actor: text('actor').notNull(),
}, table => [
  primaryKey({columns: [table.contentKey, table.revision]}),
  index('editorial_releases_image').on(table.contentKey, table.imageId),
]);
export const editorialAuthenticators = sqliteTable('editorial_authenticators', {
  subject: text('subject').primaryKey(), sealedSecret: text('sealed_secret').notNull(),
  setupUntil: integer('setup_until').notNull(), enabledAt: integer('enabled_at'),
  lastStep: integer('last_step').notNull().default(-1),
  attempts: integer('attempts').notNull().default(0), windowUntil: integer('window_until').notNull().default(0),
});

export const cmsGuideItems = sqliteTable("cms_guide_items", {
  id: text("id").primaryKey(),
  area: text("area").notNull(),
  category: text("category").notNull(),
  title: text("title").notNull(),
  createdAt: integer("created_at").notNull(),
}, table => [index("cms_guide_items_area").on(table.area)]);

// Item-level personal records (habits first). Each row belongs to one account and
// leaves with it; `seq` orders changes so a device only pulls what is new.
export const lifeItems = sqliteTable("life_items", {
  accountId: text("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  space: text("space").notNull(),
  id: text("id").notNull(),
  kind: text("kind").notNull(),
  day: text("day"),
  dataJson: text("data_json").notNull(),
  deleted: integer("deleted").notNull().default(0),
  seq: integer("seq").notNull(),
  updatedAt: integer("updated_at").notNull(),
}, table => [
  primaryKey({ columns: [table.accountId, table.space, table.id] }),
  index("life_items_changes").on(table.accountId, table.space, table.seq),
  index("life_items_seq").on(table.accountId, table.seq),
]);
