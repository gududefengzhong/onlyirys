-- 聊天系统数据库表结构

-- 对话表
CREATE TABLE conversations (
  id SERIAL PRIMARY KEY,
  conversation_id VARCHAR(255) UNIQUE NOT NULL, -- address1-address2 格式
  manifest_id VARCHAR(255) UNIQUE NOT NULL,     -- Irys Folders manifest ID
  participant_a VARCHAR(42) NOT NULL,           -- 参与者A地址
  participant_b VARCHAR(42) NOT NULL,           -- 参与者B地址
  message_count INTEGER DEFAULT 0,              -- 消息数量
  last_message_at TIMESTAMP,                    -- 最后消息时间
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- 索引
  INDEX idx_conversation_id (conversation_id),
  INDEX idx_participants (participant_a, participant_b),
  INDEX idx_manifest_id (manifest_id)
);

-- 消息表
CREATE TABLE messages (
  id SERIAL PRIMARY KEY,
  message_id VARCHAR(255) UNIQUE NOT NULL,      -- 消息唯一ID
  conversation_id VARCHAR(255) NOT NULL,        -- 对话ID
  irys_id VARCHAR(255) UNIQUE NOT NULL,         -- Irys 存储ID
  from_address VARCHAR(42) NOT NULL,            -- 发送者地址
  to_address VARCHAR(42) NOT NULL,              -- 接收者地址
  content_preview TEXT,                         -- 内容预览（前100字符）
  timestamp BIGINT NOT NULL,                    -- 消息时间戳
  transaction_hash VARCHAR(66),                 -- 区块链交易哈希
  block_number BIGINT,                          -- 区块号
  status VARCHAR(20) DEFAULT 'pending',         -- pending, confirmed, failed
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- 外键
  FOREIGN KEY (conversation_id) REFERENCES conversations(conversation_id),
  
  -- 索引
  INDEX idx_conversation_id (conversation_id),
  INDEX idx_irys_id (irys_id),
  INDEX idx_from_address (from_address),
  INDEX idx_to_address (to_address),
  INDEX idx_timestamp (timestamp),
  INDEX idx_status (status)
);

-- 用户对话关系表（用于快速查询用户的所有对话）
CREATE TABLE user_conversations (
  id SERIAL PRIMARY KEY,
  user_address VARCHAR(42) NOT NULL,
  conversation_id VARCHAR(255) NOT NULL,
  other_user_address VARCHAR(42) NOT NULL,
  unread_count INTEGER DEFAULT 0,
  last_read_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- 外键
  FOREIGN KEY (conversation_id) REFERENCES conversations(conversation_id),
  
  -- 索引
  INDEX idx_user_address (user_address),
  INDEX idx_conversation_id (conversation_id),
  INDEX idx_unread (user_address, unread_count)
);

-- 消息同步状态表（跟踪区块链事件同步）
CREATE TABLE sync_status (
  id SERIAL PRIMARY KEY,
  sync_type VARCHAR(50) NOT NULL,               -- 'messages', 'likes', etc.
  last_block_number BIGINT NOT NULL,
  last_sync_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE KEY unique_sync_type (sync_type)
);
