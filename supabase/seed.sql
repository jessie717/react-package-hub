-- ==========================================
-- 第一步：启用扩展
-- ==========================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- 第二步：核心表
-- ==========================================

-- npm 包信息
CREATE TABLE packages (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                TEXT NOT NULL UNIQUE,
  description         TEXT,
  version             TEXT,
  license             TEXT,
  homepage            TEXT,
  npm_url             TEXT GENERATED ALWAYS AS ('https://www.npmjs.com/package/' || name) STORED,
  repo_url            TEXT,
  repo_owner          TEXT,
  repo_name           TEXT,

  -- npm 数据
  weekly_downloads    BIGINT DEFAULT 0,
  last_publish        TIMESTAMPTZ,
  maintainers         JSONB DEFAULT '[]',

  -- GitHub 数据（后续补充）
  stars               INTEGER DEFAULT 0,
  forks               INTEGER DEFAULT 0,
  open_issues         INTEGER DEFAULT 0,
  last_commit_at      TIMESTAMPTZ,
  github_synced_at    TIMESTAMPTZ,

  -- 自定义字段
  health_score        INTEGER DEFAULT 0 CHECK (health_score BETWEEN 0 AND 100),
  is_deprecated       BOOLEAN DEFAULT FALSE,
  is_recommended      BOOLEAN DEFAULT FALSE,
  tags                TEXT[] DEFAULT '{}',        -- 额外标签，如 ["hooks","server-component"]

  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now()
);

-- 分类
CREATE TABLE categories (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  slug            TEXT NOT NULL UNIQUE,
  description     TEXT,
  icon            TEXT,
  sort_order      INTEGER DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- 包-分类 多对多
CREATE TABLE package_categories (
  package_id      UUID REFERENCES packages(id) ON DELETE CASCADE,
  category_id     UUID REFERENCES categories(id) ON DELETE CASCADE,
  PRIMARY KEY (package_id, category_id)
);

-- 组合方案
CREATE TABLE stacks (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  slug            TEXT NOT NULL UNIQUE,
  description     TEXT,
  use_case        TEXT,
  difficulty      TEXT DEFAULT 'beginner' CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);

-- 组合方案-包 多对多
CREATE TABLE stack_packages (
  stack_id        UUID REFERENCES stacks(id) ON DELETE CASCADE,
  package_id      UUID REFERENCES packages(id) ON DELETE CASCADE,
  role            TEXT NOT NULL,                  -- 如 "状态管理" "UI框架" "路由"
  PRIMARY KEY (stack_id, package_id)
);

-- 对比文章
CREATE TABLE comparisons (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title           TEXT NOT NULL,
  slug            TEXT NOT NULL UNIQUE,
  category_id     UUID REFERENCES categories(id),
  content         TEXT,                           -- Markdown 格式
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);

-- 对比-包 多对多
CREATE TABLE comparison_packages (
  comparison_id   UUID REFERENCES comparisons(id) ON DELETE CASCADE,
  package_id      UUID REFERENCES packages(id) ON DELETE CASCADE,
  PRIMARY KEY (comparison_id, package_id)
);

-- ==========================================
-- 第三步：索引（查询性能）
-- ==========================================

CREATE INDEX idx_packages_weekly_downloads ON packages (weekly_downloads DESC);
CREATE INDEX idx_packages_stars ON packages (stars DESC);
CREATE INDEX idx_packages_health_score ON packages (health_score DESC);
CREATE INDEX idx_packages_is_deprecated ON packages (is_deprecated) WHERE is_deprecated = FALSE;
CREATE INDEX idx_packages_is_recommended ON packages (is_recommended) WHERE is_recommended = TRUE;
CREATE INDEX idx_packages_last_publish ON packages (last_publish DESC);
CREATE INDEX idx_packages_tags ON packages USING GIN (tags);
CREATE INDEX idx_categories_slug ON categories (slug);
CREATE INDEX idx_stacks_slug ON stacks (slug);

-- 全文搜索索引（按包名和描述搜索）
CREATE INDEX idx_packages_search ON packages USING GIN (
  to_tsvector('english', coalesce(name, '') || ' ' || coalesce(description, ''))
);

-- ==========================================
-- 第四步：自动更新 updated_at 的触发器
-- ==========================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_packages_updated_at
  BEFORE UPDATE ON packages
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_stacks_updated_at
  BEFORE UPDATE ON stacks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_comparisons_updated_at
  BEFORE UPDATE ON comparisons
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ==========================================
-- 第五步：RLS 策略
-- ==========================================

-- 公开读
ALTER TABLE packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE stacks ENABLE ROW LEVEL SECURITY;
ALTER TABLE stack_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE comparisons ENABLE ROW LEVEL SECURITY;
ALTER TABLE comparison_packages ENABLE ROW LEVEL SECURITY;

-- 匿名用户和已认证用户都可以读
CREATE POLICY "public_read_packages" ON packages FOR SELECT USING (true);
CREATE POLICY "public_read_categories" ON categories FOR SELECT USING (true);
CREATE POLICY "public_read_package_categories" ON package_categories FOR SELECT USING (true);
CREATE POLICY "public_read_stacks" ON stacks FOR SELECT USING (true);
CREATE POLICY "public_read_stack_packages" ON stack_packages FOR SELECT USING (true);
CREATE POLICY "public_read_comparisons" ON comparisons FOR SELECT USING (true);
CREATE POLICY "public_read_comparison_packages" ON comparison_packages FOR SELECT USING (true);

-- 只有 service_role 可以写入（通过后端脚本）
CREATE POLICY "service_insert_packages" ON packages FOR INSERT WITH CHECK (auth.role() = 'service_role');
CREATE POLICY "service_update_packages" ON packages FOR UPDATE USING (auth.role() = 'service_role');
CREATE POLICY "service_delete_packages" ON packages FOR DELETE USING (auth.role() = 'service_role');

CREATE POLICY "service_insert_categories" ON categories FOR INSERT WITH CHECK (auth.role() = 'service_role');
CREATE POLICY "service_update_categories" ON categories FOR UPDATE USING (auth.role() = 'service_role');

CREATE POLICY "service_insert_package_categories" ON package_categories FOR INSERT WITH CHECK (auth.role() = 'service_role');
CREATE POLICY "service_delete_package_categories" ON package_categories FOR DELETE USING (auth.role() = 'service_role');

CREATE POLICY "service_insert_stacks" ON stacks FOR INSERT WITH CHECK (auth.role() = 'service_role');
CREATE POLICY "service_update_stacks" ON stacks FOR UPDATE USING (auth.role() = 'service_role');

CREATE POLICY "service_insert_stack_packages" ON stack_packages FOR INSERT WITH CHECK (auth.role() = 'service_role');
CREATE POLICY "service_delete_stack_packages" ON stack_packages FOR DELETE USING (auth.role() = 'service_role');

CREATE POLICY "service_insert_comparisons" ON comparisons FOR INSERT WITH CHECK (auth.role() = 'service_role');
CREATE POLICY "service_update_comparisons" ON comparisons FOR UPDATE USING (auth.role() = 'service_role');

CREATE POLICY "service_insert_comparison_packages" ON comparison_packages FOR INSERT WITH CHECK (auth.role() = 'service_role');
CREATE POLICY "service_delete_comparison_packages" ON comparison_packages FOR DELETE USING (auth.role() = 'service_role');

-- ==========================================
-- 第六步：种子数据 - 分类
-- ==========================================

INSERT INTO categories (name, slug, description, icon, sort_order) VALUES
  ('UI 组件库', 'ui-components', '预制的 UI 组件集合', '🎨', 1),
  ('状态管理', 'state-management', '应用状态管理方案', '📦', 2),
  ('路由', 'routing', '客户端和服务端路由', '🔀', 3),
  ('表单', 'forms', '表单验证和管理', '📝', 4),
  ('数据请求', 'data-fetching', 'API 请求和缓存', '🌐', 5),
  ('表格', 'table', '数据表格组件', '📊', 6),
  ('图表', 'charts', '数据可视化图表', '📈', 7),
  ('动画', 'animation', '动画和过渡效果', '✨', 8),
  ('样式方案', 'styling', 'CSS-in-JS、Tailwind 等', '💅', 9),
  ('类型检查', 'typescript', 'TypeScript 工具和类型', '🔷', 10),
  ('测试', 'testing', '单元测试和端到端测试', '🧪', 11),
  ('认证', 'authentication', '用户认证和权限', '🔐', 12),
  ('国际化', 'i18n', '多语言支持', '🌍', 13),
  ('日期时间', 'datetime', '日期处理和选择器', '📅', 14),
  ('拖拽', 'drag-and-drop', '拖拽交互', '👆', 15),
  ('富文本编辑器', 'rich-text-editor', 'WYSIWYG 编辑器', '✏️', 16),
  ('图标', 'icons', '图标库', '⭐', 17),
  ('通知提示', 'notification', 'Toast、Alert 等提示组件', '🔔', 18),
  ('模态框/弹窗', 'modal', '对话框和弹出层', '💬', 19),
  ('开发工具', 'devtools', '调试和开发辅助工具', '🛠️', 20);
