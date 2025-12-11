# 如何让 AI 帮我从小红书上收集有用的旅游攻略

> 用 N8N + Browser Use + Docker + AI,打造智能旅游攻略收集系统

---

## 一、为什么要做这个项目?

### 1.1 传统收集旅游攻略的痛点

假设你计划去成都旅游,想在小红书上找攻略,通常的流程是:

1. 打开小红书,搜索"成都旅游攻略"
2. 一篇一篇点开笔记,复制粘贴到备忘录
3. 收藏了 50+ 篇笔记,但根本看不完
4. 信息混乱:有的说宽窄巷子必去,有的说是游客陷阱
5. 最后出发前匆忙翻看,还是不知道该去哪

**问题核心**:
- ❌ **信息过载**: 几千篇笔记,无从下手
- ❌ **质量参差**: 真实体验 vs 商业推广分不清
- ❌ **整理困难**: 手动复制粘贴,效率低下
- ❌ **无法提炼**: 看了很多,但没有总结归纳

### 1.2 理想的解决方案

如果有一个系统能:

✅ **自动抓取**: AI 帮你浏览小红书,收集热门攻略
✅ **智能筛选**: 过滤广告,只保留真实游记
✅ **结构化存储**: 分类保存到数据库(景点、美食、住宿)
✅ **AI 总结**: 自动提取关键信息,生成专属攻略
✅ **持续更新**: 定时抓取,始终获取最新内容

这就是我们今天要做的!

---

## 二、技术方案设计

### 2.1 整体架构

```
┌─────────────────────────────────────────────────────────┐
│                        N8N 工作流                         │
│  ┌──────────┐   ┌──────────┐   ┌──────────┐   ┌───────┐ │
│  │Schedule  │ → │Browser   │ → │Data      │ → │AI     │ │
│  │Trigger   │   │Use       │   │Process   │   │Analyze│ │
│  └──────────┘   └──────────┘   └──────────┘   └───────┘ │
│                       ↓              ↓             ↓      │
└───────────────────────────────────────────────────────────┘
                        ↓              ↓             ↓
                 ┌──────────┐   ┌──────────┐   ┌──────────┐
                 │小红书网站 │   │PostgreSQL│   │生成报告  │
                 └──────────┘   │ Docker   │   └──────────┘
                                └──────────┘
```

### 2.2 技术栈选择

| 组件 | 技术选型 | 作用 |
|------|---------|------|
| **工作流编排** | N8N | 整个流程的"大脑",协调各个环节 |
| **浏览器自动化** | Browser Use (SYBrowserUse 节点) | AI 驱动,自动浏览小红书并提取数据 |
| **数据存储** | PostgreSQL (Docker) | 本地数据库,存储抓取的攻略数据 |
| **数据处理** | N8N Code 节点 + JavaScript | 清洗、去重、结构化数据 |
| **AI 分析** | OpenAI GPT-4 / Claude | 理解内容,提取关键信息,生成总结 |
| **定时任务** | N8N Schedule Trigger | 每天自动抓取新内容 |

### 2.3 数据流设计

#### 输入
- **搜索关键词**: "成都旅游攻略"、"成都美食推荐"
- **抓取数量**: 每次 20 篇笔记
- **筛选条件**: 点赞 > 1000,评论 > 50

#### 处理流程
1. **Browser Use 抓取** → 获取笔记标题、内容、图片、作者、点赞数
2. **数据清洗** → 去除广告、格式化内容、提取标签
3. **存入数据库** → 按景点/美食/住宿分类存储
4. **AI 分析** → 提取关键信息(推荐理由、注意事项、价格区间)
5. **生成报告** → 汇总成结构化的旅游攻略

#### 输出
- **结构化数据**: 数据库中的分类攻略
- **可视化报告**: Markdown 格式的旅游指南
- **智能推荐**: AI 根据你的偏好推荐行程

---

## 三、环境准备

### 3.1 安装 N8N

如果你还没安装 N8N,参考上一篇文章《AI连接一切?N8N 入门到上手》快速部署:

```bash
# 使用 Docker 部署
docker run -d \
  --name n8n \
  -p 5678:5678 \
  -v ~/.n8n:/home/node/.n8n \
  n8nio/n8n
```

### 3.2 部署 PostgreSQL 数据库

使用 Docker Compose 部署 PostgreSQL:

```yaml
# docker-compose.yml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    container_name: travel_db
    restart: unless-stopped
    environment:
      POSTGRES_DB: travel_guide
      POSTGRES_USER: n8n_user
      POSTGRES_PASSWORD: your_strong_password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./init.sql:/docker-entrypoint-initdb.d/init.sql

  adminer:
    image: adminer
    container_name: db_admin
    restart: unless-stopped
    ports:
      - "8080:8080"

volumes:
  postgres_data:
```

创建数据库初始化脚本 `init.sql`:

```sql
-- 创建攻略表
CREATE TABLE IF NOT EXISTS travel_notes (
    id SERIAL PRIMARY KEY,
    note_id VARCHAR(100) UNIQUE NOT NULL,
    title VARCHAR(500) NOT NULL,
    content TEXT NOT NULL,
    author VARCHAR(100),
    likes INTEGER DEFAULT 0,
    comments INTEGER DEFAULT 0,
    category VARCHAR(50),  -- 'attraction' | 'food' | 'accommodation' | 'other'
    tags TEXT[],           -- 标签数组
    images TEXT[],         -- 图片 URL 数组
    url VARCHAR(500),
    extracted_info JSONB,  -- AI 提取的结构化信息
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建分析结果表
CREATE TABLE IF NOT EXISTS ai_summaries (
    id SERIAL PRIMARY KEY,
    query VARCHAR(200) NOT NULL,
    summary TEXT NOT NULL,
    recommendations JSONB,
    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建索引
CREATE INDEX idx_note_id ON travel_notes(note_id);
CREATE INDEX idx_category ON travel_notes(category);
CREATE INDEX idx_created_at ON travel_notes(created_at DESC);
CREATE INDEX idx_likes ON travel_notes(likes DESC);
```

启动数据库:

```bash
# 启动 PostgreSQL 和 Adminer(数据库管理界面)
docker-compose up -d

# 验证数据库运行
docker ps | grep postgres

# 访问 Adminer 查看数据库: http://localhost:8080
# System: PostgreSQL
# Server: postgres
# Username: n8n_user
# Password: your_strong_password
# Database: travel_guide
```

### 3.3 安装 Browser Use 节点

```bash
# 进入 N8N 数据目录
cd ~/.n8n

# 安装 n8n-nodes-ten-brain(包含 SYBrowserUse 节点)
npm install n8n-nodes-ten-brain

# 重启 N8N
docker restart n8n
```

### 3.4 配置 Browser Use 凭据

#### 方式 1: 使用 Cloud API(推荐新手)

1. 访问 [Browser Use Cloud](https://www.browseruse.com) 注册账号
2. 获取 API Key
3. 在 N8N 中添加凭据:
   - Credentials > New > Browser Use Cloud API
   - API Key: 填入你的密钥

#### 方式 2: 使用 Local Bridge(本地运行)

```bash
# 安装 browser-use Python 包
pip install browser-use playwright

# 安装浏览器
playwright install chromium

# 启动本地桥接服务
browser-use bridge --port 8000 --host 0.0.0.0
```

在 N8N 中配置:
- Credentials > New > Browser Use Local Bridge API
- Bridge URL: `http://localhost:8000`

### 3.5 配置数据库连接

在 N8N 中添加 PostgreSQL 凭据:

1. Credentials > New > Postgres
2. 填写连接信息:
   - Host: `localhost`(或 Docker 容器名 `postgres`)
   - Database: `travel_guide`
   - User: `n8n_user`
   - Password: `your_strong_password`
   - Port: `5432`

### 3.6 配置 AI API

根据你选择的 AI 提供商:

#### OpenAI
- Credentials > New > OpenAI API
- API Key: 你的 OpenAI Key

#### Anthropic Claude
- Credentials > New > Anthropic API
- API Key: 你的 Anthropic Key

---

## 四、工作流搭建

### 4.1 工作流 1: 抓取小红书攻略

#### 节点配置

##### 1. Schedule Trigger - 定时触发器

```
节点名称: 每天定时抓取
配置:
- Trigger Interval: Days
- Days Between Triggers: 1
- Trigger at Hour: 9
- Trigger at Minute: 0
```

##### 2. Code - 设置搜索参数

```javascript
// 定义要搜索的关键词和配置
const queries = [
  {
    keyword: '成都旅游攻略',
    category: 'attraction',
    maxResults: 20
  },
  {
    keyword: '成都美食推荐',
    category: 'food',
    maxResults: 15
  },
  {
    keyword: '成都住宿推荐',
    category: 'accommodation',
    maxResults: 10
  }
];

return queries.map(query => ({ json: query }));
```

##### 3. SYBrowserUse - AI 抓取小红书

```
节点名称: 抓取小红书笔记
配置:
- Connection Type: Local Bridge (或 Cloud API)
- Operation: Run Task
- Instructions:
  打开小红书网站 https://www.xiaohongshu.com,
  搜索"{{ $json.keyword }}",
  提取前 {{ $json.maxResults }} 篇笔记的以下信息:
  - 笔记标题
  - 笔记 ID(从 URL 提取)
  - 作者昵称
  - 点赞数
  - 评论数
  - 笔记内容(前 500 字)
  - 第一张封面图 URL
  - 笔记链接

  只抓取点赞数 > 1000 的笔记。
  返回 JSON 格式,格式为:
  [
    {
      "title": "笔记标题",
      "note_id": "笔记ID",
      "author": "作者",
      "likes": 点赞数,
      "comments": 评论数,
      "content": "内容",
      "image_url": "封面图URL",
      "url": "笔记链接"
    }
  ]

- AI Provider: Anthropic Claude (或 OpenAI)
- Model: claude-3-5-sonnet (或 gpt-4)
- Max Steps: 30
- Wait for completion: true
```

**注意事项**:
- 小红书有反爬虫机制,建议使用 Local Bridge 模式,可以配置浏览器指纹和随机延迟
- 抓取速度不要太快,避免被限流
- 如果遇到登录验证,可以在指令中让 AI 手动登录(需提供账号)

##### 4. Code - 解析和清洗数据

```javascript
// 解析 Browser Use 返回的结果
const items = $input.all();
const category = items[0].json.category;
const results = [];

for (const item of items) {
  try {
    // Browser Use 返回的数据在 result 或 output 字段
    const taskResult = item.json.result || item.json.output || item.json;

    // 如果是字符串,尝试解析为 JSON
    let notes = [];
    if (typeof taskResult === 'string') {
      // 提取 JSON 部分(可能包含其他文本)
      const jsonMatch = taskResult.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        notes = JSON.parse(jsonMatch[0]);
      }
    } else if (Array.isArray(taskResult)) {
      notes = taskResult;
    } else if (taskResult.notes) {
      notes = taskResult.notes;
    }

    // 清洗和标准化数据
    for (const note of notes) {
      // 数据验证和清洗
      if (!note.title || !note.note_id) continue;

      // 清理内容中的广告词
      let content = note.content || '';
      const adKeywords = ['广告', '合作', '推广', '联系微信', '购买链接'];
      const hasAd = adKeywords.some(keyword => content.includes(keyword));

      // 提取标签(从内容中提取 #标签)
      const tags = [];
      const tagMatches = content.match(/#[\u4e00-\u9fa5a-zA-Z0-9]+/g);
      if (tagMatches) {
        tags.push(...tagMatches.map(tag => tag.replace('#', '')));
      }

      results.push({
        note_id: note.note_id,
        title: note.title.trim(),
        content: content.trim(),
        author: note.author || '未知',
        likes: parseInt(note.likes) || 0,
        comments: parseInt(note.comments) || 0,
        category: category,
        tags: tags,
        images: note.image_url ? [note.image_url] : [],
        url: note.url || `https://www.xiaohongshu.com/explore/${note.note_id}`,
        has_ad: hasAd,
        raw_data: note
      });
    }
  } catch (error) {
    console.error('解析数据失败:', error);
  }
}

// 按点赞数排序
results.sort((a, b) => b.likes - a.likes);

return results.map(r => ({ json: r }));
```

##### 5. IF - 过滤广告内容

```
节点名称: 过滤广告
配置:
- Conditions:
  - {{ $json.has_ad }} is false
  - {{ $json.likes }} >= 1000
```

##### 6. Postgres - 存入数据库(插入或更新)

```
节点名称: 保存到数据库
配置:
- Operation: Insert or Update
- Table: travel_notes
- Columns:
  - note_id = {{ $json.note_id }}
  - title = {{ $json.title }}
  - content = {{ $json.content }}
  - author = {{ $json.author }}
  - likes = {{ $json.likes }}
  - comments = {{ $json.comments }}
  - category = {{ $json.category }}
  - tags = {{ JSON.stringify($json.tags) }}
  - images = {{ JSON.stringify($json.images) }}
  - url = {{ $json.url }}
  - updated_at = NOW()
- On Conflict: note_id
- Update Columns: title, content, likes, comments, tags, images, updated_at
```

这样就完成了第一个工作流:定时抓取小红书攻略并存入数据库!

---

### 4.2 工作流 2: AI 分析与总结

创建第二个工作流,用于分析数据库中的攻略并生成总结。

#### 节点配置

##### 1. Manual Trigger - 手动触发

```
节点名称: 手动生成攻略
配置:
- 无需配置,点击执行即可
```

##### 2. Code - 设置分析参数

```javascript
// 定义要生成攻略的目的地和偏好
return [{
  json: {
    destination: '成都',
    categories: ['attraction', 'food', 'accommodation'],
    minLikes: 2000,  // 只分析高赞内容
    daysPlanned: 3    // 计划游玩天数
  }
}];
```

##### 3. Postgres - 查询高质量攻略

```
节点名称: 查询热门攻略
配置:
- Operation: Execute Query
- Query:
  SELECT
    category,
    title,
    content,
    author,
    likes,
    comments,
    tags,
    url
  FROM travel_notes
  WHERE category = ANY(ARRAY[{{ $json.categories.map(c => `'${c}'`).join(',') }}])
    AND likes >= {{ $json.minLikes }}
  ORDER BY likes DESC, created_at DESC
  LIMIT 50;
```

##### 4. Code - 按类别分组数据

```javascript
// 按类别分组攻略
const items = $input.all();
const destination = items[0].json.destination;

// 分组数据
const grouped = {
  attraction: [],
  food: [],
  accommodation: []
};

for (const item of items) {
  const category = item.json.category;
  if (grouped[category]) {
    grouped[category].push({
      title: item.json.title,
      content: item.json.content,
      likes: item.json.likes,
      tags: item.json.tags,
      url: item.json.url
    });
  }
}

return [{
  json: {
    destination: destination,
    attractions: grouped.attraction,
    foods: grouped.food,
    accommodations: grouped.accommodation
  }
}];
```

##### 5. OpenAI / Anthropic - AI 分析景点

```
节点名称: AI 分析景点推荐
配置:
- Resource: Message / Chat
- Operation: Create / Send
- Model: gpt-4 (或 claude-3-5-sonnet)
- Messages:
  System:
    你是一位专业的旅游顾问,擅长从大量用户游记中提取有价值的信息。
    你的任务是分析小红书上关于{{ $json.destination }}的旅游攻略,
    总结出最值得去的景点,并给出实用建议。

  User:
    以下是从小红书收集的{{ $json.destination }}景点相关攻略(已按点赞数排序):

    {{ JSON.stringify($json.attractions, null, 2) }}

    请帮我:
    1. 总结出最受欢迎的 TOP 10 景点
    2. 每个景点给出:
       - 推荐理由(为什么值得去?)
       - 游玩时长建议
       - 最佳游览时间
       - 注意事项(如避坑提示)
       - 门票/费用信息(如果提到)
    3. 按照"必去景点"、"推荐景点"、"可选景点"分类

    请以 JSON 格式返回,格式如下:
    {
      "must_visit": [
        {
          "name": "景点名称",
          "reason": "推荐理由",
          "duration": "游玩时长",
          "best_time": "最佳时间",
          "tips": "注意事项",
          "price": "门票价格"
        }
      ],
      "recommended": [...],
      "optional": [...]
    }
```

##### 6. OpenAI / Anthropic - AI 分析美食

```
节点名称: AI 分析美食推荐
配置:
- 类似景点分析,但针对美食
- System Prompt:
  你是一位美食评论家,擅长从用户评价中提取餐厅和菜品信息。

- User Prompt:
  以下是{{ $json.destination }}的美食攻略:
  {{ JSON.stringify($json.foods, null, 2) }}

  请总结:
  1. 必吃美食 TOP 10(菜品或餐厅)
  2. 每个美食给出:
     - 特色描述
     - 推荐餐厅/店铺
     - 人均价格
     - 地址/位置
     - 排队/预约建议
  3. 按"川菜"、"火锅"、"小吃"、"咖啡/甜品"分类

  返回 JSON 格式:
  {
    "categories": {
      "川菜": [...],
      "火锅": [...],
      "小吃": [...],
      "咖啡甜品": [...]
    }
  }
```

##### 7. OpenAI / Anthropic - AI 分析住宿

```
节点名称: AI 分析住宿推荐
配置:
- System Prompt:
  你是一位住宿顾问,帮助旅行者选择合适的酒店/民宿。

- User Prompt:
  以下是{{ $json.destination }}的住宿攻略:
  {{ JSON.stringify($json.accommodations, null, 2) }}

  请推荐:
  1. 不同预算的住宿选择(经济型、舒适型、豪华型)
  2. 每个住宿给出:
     - 酒店/民宿名称
     - 位置优势(靠近哪些景点?)
     - 价格区间
     - 特色亮点
     - 预订建议

  返回 JSON 格式:
  {
    "budget": [住宿列表],
    "mid_range": [住宿列表],
    "luxury": [住宿列表]
  }
```

##### 8. Code - 合并所有分析结果

```javascript
// 合并景点、美食、住宿的分析结果
const items = $input.all();

// 假设前面有 3 个 AI 节点分别分析了景点、美食、住宿
const attractionsResult = items.find(i => i.json.must_visit);
const foodsResult = items.find(i => i.json.categories);
const accommodationsResult = items.find(i => i.json.budget);

// 解析 JSON(如果是字符串)
const parseResult = (data) => {
  if (typeof data === 'string') {
    const jsonMatch = data.match(/\{[\s\S]*\}/);
    return jsonMatch ? JSON.parse(jsonMatch[0]) : {};
  }
  return data;
};

const attractions = parseResult(attractionsResult.json);
const foods = parseResult(foodsResult.json);
const accommodations = parseResult(accommodationsResult.json);

return [{
  json: {
    destination: '成都',
    generated_at: new Date().toISOString(),
    attractions: attractions,
    foods: foods,
    accommodations: accommodations
  }
}];
```

##### 9. OpenAI / Anthropic - 生成最终攻略

```
节点名称: 生成完整旅游攻略
配置:
- System Prompt:
  你是一位资深旅游策划师,擅长设计高质量的旅行路线。
  基于前面分析的数据,为用户生成一份详细的旅游攻略。

- User Prompt:
  我计划去成都旅游 3 天,请根据以下分析结果生成攻略:

  景点分析:
  {{ JSON.stringify($json.attractions, null, 2) }}

  美食分析:
  {{ JSON.stringify($json.foods, null, 2) }}

  住宿分析:
  {{ JSON.stringify($json.accommodations, null, 2) }}

  请生成:
  1. 3 天详细行程安排(每天的景点、用餐、住宿)
  2. 预算估算(分低/中/高预算)
  3. 交通建议(市内交通方式)
  4. 必备物品清单
  5. 特别提示(天气、安全、风俗等)

  请以清晰的 Markdown 格式输出,适合直接保存为旅游指南。
```

##### 10. Code - 格式化 Markdown 输出

```javascript
const result = $input.first().json;

// 提取 AI 生成的 Markdown 内容
let markdown = result.choices?.[0]?.message?.content ||
               result.content?.[0]?.text ||
               result;

// 添加标题和元信息
const finalMarkdown = `# 成都旅游攻略
> 基于小红书真实用户分享,由 AI 智能生成
> 生成时间: ${new Date().toLocaleString('zh-CN')}
> 数据来源: ${$('Postgres').all().length} 篇高质量攻略

---

${markdown}

---

## 数据统计
- 分析笔记总数: ${$('Postgres').all().length}
- 景点推荐: ${$json.attractions?.must_visit?.length || 0} 个必去 + ${$json.attractions?.recommended?.length || 0} 个推荐
- 美食推荐: ${Object.values($json.foods?.categories || {}).flat().length} 家
- 住宿推荐: ${($json.accommodations?.budget?.length || 0) + ($json.accommodations?.mid_range?.length || 0) + ($json.accommodations?.luxury?.length || 0)} 家

## 免责声明
本攻略基于小红书用户分享的内容自动生成,仅供参考。
实际情况可能因时间、季节、个人偏好等因素而异,请以实地体验为准。

---
*Generated by N8N + Browser Use + AI*
`;

return [{
  json: {
    markdown: finalMarkdown,
    destination: '成都',
    generated_at: new Date().toISOString()
  }
}];
```

##### 11. Postgres - 保存攻略到数据库

```
节点名称: 保存攻略
配置:
- Operation: Insert
- Table: ai_summaries
- Columns:
  - query = '成都旅游攻略'
  - summary = {{ $json.markdown }}
  - recommendations = {{ JSON.stringify($json) }}
  - generated_at = NOW()
```

##### 12. 输出选项(可选)

你可以添加以下任一节点来输出攻略:

**选项 1: 保存为本地文件**
```
节点: Write Binary File
配置:
- File Name: 成都旅游攻略_{{ $now.format('YYYY-MM-DD') }}.md
- Data: {{ $json.markdown }}
```

**选项 2: 发送到邮箱**
```
节点: Email
配置:
- To: your-email@example.com
- Subject: 你的成都旅游攻略已生成
- Text: {{ $json.markdown }}
```

**选项 3: 发送到 Notion**
```
节点: Notion
配置:
- Resource: Page
- Operation: Create
- Database ID: 你的 Notion 数据库 ID
- Content: {{ $json.markdown }}
```

---

### 4.3 工作流优化

#### 增量抓取(避免重复)

在"抓取小红书笔记"之后添加去重逻辑:

```javascript
// Code 节点: 检查是否已存在
const notes = $input.all();
const noteIds = notes.map(n => n.json.note_id);

// 查询数据库已存在的 note_id
const existingNotes = $('Postgres').all().map(n => n.json.note_id);

// 过滤出新笔记
const newNotes = notes.filter(n => !existingNotes.includes(n.json.note_id));

return newNotes;
```

#### 错误处理和重试

在关键节点上启用"Continue On Fail":

1. 点击节点设置(Settings)
2. 勾选"Continue On Fail"
3. 添加 Error Trigger 工作流

```
Error Trigger Workflow:
  → Get Error Details
  → Send Slack/Email Alert
  → Log to Database
```

#### 性能优化

**分批处理**:如果抓取大量数据,使用 Split In Batches 节点:

```
Split In Batches:
- Batch Size: 10
- Options: Keep Input Data
```

**并行执行**:将不同类别的抓取任务并行运行:

```
Schedule Trigger
    ├─→ 抓取景点(并行)
    ├─→ 抓取美食(并行)
    └─→ 抓取住宿(并行)
    ↓
  等待全部完成(Merge)
    ↓
  存入数据库
```

---

## 五、实际效果展示

### 5.1 数据库数据示例

执行工作流后,数据库中的数据:

```sql
-- 查询成都景点攻略
SELECT title, likes, comments, tags
FROM travel_notes
WHERE category = 'attraction'
ORDER BY likes DESC
LIMIT 5;

结果示例:
| title                          | likes | comments | tags                        |
|--------------------------------|-------|----------|-----------------------------|
| 成都3天2夜保姆级攻略!避雷指南   | 15234 | 892      | {成都旅游, 春熙路, 宽窄巷子} |
| 本地人推荐!成都小众景点合集     | 12890 | 654      | {小众景点, 文艺打卡}        |
| 成都熊猫基地最全游玩攻略       | 11567 | 723      | {熊猫基地, 亲子游}          |
```

### 5.2 AI 生成的攻略示例

```markdown
# 成都旅游攻略
> 基于 127 篇小红书真实用户分享,由 AI 智能生成

## 📍 必去景点 TOP 5

### 1. 成都大熊猫繁育研究基地 🐼
**推荐理由**: 世界上最大的大熊猫保护研究中心,可以近距离观看萌萌的国宝

**游玩时长**: 3-4 小时
**最佳时间**: 早上 8:00-10:00(熊猫最活跃)
**门票**: 55 元
**注意事项**:
- 一定要早去!熊猫上午活跃,下午都在睡觉
- 门口不要买竹子,景区内免费观看喂食
- 建议路线:月亮产房 → 太阳产房 → 成年熊猫区

### 2. 宽窄巷子
**推荐理由**: 成都最具代表性的历史文化街区

**游玩时长**: 2-3 小时
**最佳时间**: 下午 4 点后,避开人流高峰
**门票**: 免费
**注意事项**:
- 商业化严重,但拍照很出片
- 推荐小吃:叶儿粑、三大炮
- 避坑:巷子里的茶馆价格较贵

(后续省略...)

## 🍜 必吃美食 TOP 5

### 1. 火锅 - 小龙坎/大龙燚/蜀大侠
**特色**: 正宗川味火锅,麻辣鲜香
**人均**: 80-120 元
**推荐菜品**: 毛肚、鸭肠、酥肉、脑花
**预订建议**: 提前美团/大众点评排号,晚上 6-8 点高峰

### 2. 串串 - 冒椒火辣/玉林串串香
**特色**: 成都特色小吃,竹签串串麻辣烫
**人均**: 50-80 元
**推荐**: 素菜必点土豆、藕片,肉菜要肥牛、鸡皮

(后续省略...)

## 🏨 住宿推荐

### 经济型(200-400 元/晚)
- **春熙路附近**: 交通便利,靠近商圈
- **太古里附近**: 文艺范,周边餐厅多

### 舒适型(400-800 元/晚)
- **人民公园附近**: 环境安静,适合度假
- **宽窄巷子附近**: 四合院民宿,体验老成都

(后续省略...)

## 📅 3 天行程安排

### Day 1: 熊猫基地 + 春熙路商圈
- 08:00 - 熊猫基地(提前网上购票)
- 12:00 - 午餐:大龙燚火锅
- 14:00 - 春熙路逛街 + IFS 熊猫打卡
- 18:00 - 晚餐:蜀大侠火锅
- 20:00 - 太古里夜景

### Day 2: 武侯祠 + 锦里 + 宽窄巷子
- 09:00 - 武侯祠(三国文化)
- 11:30 - 锦里午餐 + 逛小吃街
- 14:00 - 人民公园喝茶(体验掏耳朵)
- 16:00 - 宽窄巷子
- 18:00 - 冒椒火辣串串

(后续省略...)

## 💰 预算参考

| 项目 | 低预算 | 中预算 | 高预算 |
|------|--------|--------|--------|
| 住宿(3 晚) | 600 | 1200 | 2400 |
| 餐饮(3 天) | 300 | 600 | 1200 |
| 门票 | 150 | 200 | 300 |
| 交通 | 100 | 200 | 500 |
| 其他 | 150 | 300 | 600 |
| **总计** | **1300** | **2500** | **5000** |

## 🚇 交通建议

- **机场到市区**: 地铁 10 号线直达春熙路(约 40 分钟,10 元)
- **市内交通**:
  - 地铁:推荐办天府通卡或用支付宝/微信乘车码
  - 打车:滴滴/高德打车,市区内 20-40 元
  - 共享单车:青桔/美团单车,适合短途

(后续省略...)
```

---

## 六、进阶优化与扩展

### 6.1 多目的地支持

修改工作流,支持任意城市:

```javascript
// 在 Code 节点中定义多个目的地
const destinations = [
  { city: '成都', keywords: ['成都旅游', '成都美食', '成都住宿'] },
  { city: '重庆', keywords: ['重庆旅游', '重庆火锅', '重庆民宿'] },
  { city: '西安', keywords: ['西安旅游', '西安美食', '西安住宿'] }
];

return destinations.map(dest => ({ json: dest }));
```

### 6.2 个性化推荐

根据用户偏好过滤:

```javascript
// 用户偏好配置
const userPreferences = {
  budget: 'mid_range',        // 'budget' | 'mid_range' | 'luxury'
  travelStyle: 'cultural',    // 'cultural' | 'adventure' | 'relaxation'
  dietaryRestrictions: [],    // ['vegetarian', 'no_spicy']
  interests: ['history', 'food', 'photography']
};

// AI 分析时传入偏好
const prompt = `
基于以下用户偏好生成攻略:
- 预算: ${userPreferences.budget}
- 旅行风格: ${userPreferences.travelStyle}
- 兴趣: ${userPreferences.interests.join(', ')}

请针对这些偏好推荐景点和美食...
`;
```

### 6.3 实时监控和告警

添加数据质量监控:

```javascript
// Code 节点: 检查抓取质量
const notes = $input.all();

// 统计指标
const stats = {
  total: notes.length,
  highQuality: notes.filter(n => n.json.likes > 5000).length,
  hasContent: notes.filter(n => n.json.content.length > 100).length,
  successRate: notes.length / 20  // 期望抓取 20 篇
};

// 如果质量过低,发送告警
if (stats.successRate < 0.5 || stats.highQuality < 5) {
  return [{
    json: {
      alert: true,
      message: `抓取质量异常:成功率 ${stats.successRate * 100}%,高质量内容仅 ${stats.highQuality} 篇`,
      stats: stats
    }
  }];
}

return [{ json: { alert: false, stats } }];
```

### 6.4 数据可视化

使用 N8N 的 Dashboard 或对接 Grafana:

```sql
-- 创建视图用于可视化
CREATE VIEW travel_stats AS
SELECT
  category,
  COUNT(*) as note_count,
  AVG(likes) as avg_likes,
  AVG(comments) as avg_comments,
  DATE(created_at) as date
FROM travel_notes
GROUP BY category, DATE(created_at)
ORDER BY date DESC;
```

### 6.5 自动发布到社交媒体

在工作流末尾添加发布节点:

```
AI 生成攻略
    ↓
  → 发布到微信公众号(通过 API)
  → 发布到知乎文章
  → 发布到个人博客(WordPress API)
```

---

## 七、常见问题与解决方案

### Q1: Browser Use 抓取失败,报"反爬虫检测"

**解决方案**:

1. **使用 Local Bridge 模式**,配置浏览器指纹:

```bash
browser-use bridge \
  --port 8000 \
  --user-agent "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)" \
  --headless false  # 有头模式,模拟真人操作
```

2. **添加随机延迟**,在 Instructions 中指示:

```
在每个操作之间随机等待 2-5 秒,模拟人类浏览行为。
如果遇到验证码,暂停并等待 30 秒。
```

3. **登录账号**(如果需要):

```
首先访问 https://www.xiaohongshu.com,
点击登录按钮,输入账号 xxx 和密码 xxx,
然后开始搜索...
```

### Q2: AI 提取的数据格式不一致

**解决方案**:

在 Instructions 中严格定义 JSON Schema:

```
返回的 JSON 必须严格遵循以下格式,不要添加任何额外文本:
{
  "notes": [
    {
      "title": "string",
      "note_id": "string",
      "likes": number,
      "content": "string"
    }
  ]
}

注意:
- title 必须是字符串,不能为空
- likes 必须是数字,不能是字符串 "1.2万"
- 如果某个字段无法获取,填 null
```

### Q3: 数据库存储中文乱码

**解决方案**:

确保 PostgreSQL 使用 UTF-8 编码:

```sql
-- 检查数据库编码
SHOW SERVER_ENCODING;

-- 如果不是 UTF8,重新创建数据库
DROP DATABASE travel_guide;
CREATE DATABASE travel_guide
  WITH ENCODING 'UTF8'
  LC_COLLATE='zh_CN.UTF-8'
  LC_CTYPE='zh_CN.UTF-8';
```

### Q4: AI 生成的攻略太长,超过 token 限制

**解决方案**:

1. **分阶段生成**:先生成景点攻略,再生成美食攻略,最后合并
2. **使用 Summarization**:先用 AI 总结每篇笔记,再分析总结后的数据
3. **升级模型**:使用更大 context window 的模型(如 Claude 3.5 Sonnet 200K)

### Q5: 如何定期自动更新攻略?

**解决方案**:

创建一个"更新检查"工作流:

```
Schedule Trigger (每天检查)
    ↓
Postgres: 查询最近 7 天新增笔记数
    ↓
IF: 新增 > 10 篇?
    ├─ Yes → 触发"AI 分析"工作流(通过 Webhook)
    └─ No  → 跳过
```

---

## 八、成本分析

### 8.1 技术成本

| 服务 | 方案 | 成本 |
|------|------|------|
| **N8N** | 自托管(Docker) | 免费 |
| **PostgreSQL** | 本地 Docker | 免费 |
| **Browser Use** | Local Bridge | 免费(仅 AI API 费用) |
| **Browser Use** | Cloud API | $0.02-0.05/任务 |
| **AI API** | OpenAI GPT-4 | $0.03/1K tokens(input) + $0.06/1K tokens(output) |
| **AI API** | Claude 3.5 Sonnet | $0.003/1K tokens(input) + $0.015/1K tokens(output) |

### 8.2 实际使用成本估算

**场景**: 抓取成都旅游攻略,生成 3 天行程

- **抓取阶段**:
  - 3 次搜索(景点/美食/住宿),每次 20 篇 = 60 篇笔记
  - Browser Use Cloud: 3 × $0.03 = $0.09
  - 或 Local Bridge + Claude API: 3 × 5K tokens × $0.003 = $0.045

- **分析阶段**:
  - 输入 50 篇笔记摘要(约 30K tokens)
  - 生成攻略(约 5K tokens 输出)
  - Claude 3.5: 30K × $0.003 + 5K × $0.015 = $0.165

- **总成本**: 约 $0.25/次(使用 Local Bridge + Claude)

**月度成本**(每天更新):
- $0.25 × 30 = $7.5/月

相比人工收集整理(至少 2-3 小时),成本极低!

### 8.3 成本优化建议

1. **使用 Local Bridge**: 节省 Browser Use Cloud 费用
2. **优先 Claude 3.5**: 比 GPT-4 便宜 10 倍,质量相近
3. **增量更新**: 只抓取新内容,避免重复分析
4. **批量处理**: 积累一定数据后再生成攻略,而不是每次都调用 AI

---

## 九、安全与隐私

### 9.1 数据安全

- **本地存储**: 所有数据存在自己的数据库,不上传第三方
- **API Key 保护**: 使用 N8N 的 Credentials 系统,加密存储
- **访问控制**: N8N 设置密码保护,避免未授权访问

### 9.2 遵守法律法规

- ⚠️ **小红书用户协议**: 爬取数据仅供个人使用,不得商业用途
- ⚠️ **频率控制**: 不要高频抓取,避免对平台造成压力
- ⚠️ **版权声明**: 生成的攻略应注明数据来源于小红书用户分享

### 9.3 伦理使用建议

- ✅ 尊重原创者,引用时注明来源
- ✅ 用于个人旅行规划,不用于商业推广
- ✅ 发现有价值的内容,可以给原作者点赞支持

---

## 十、总结与展望

### 10.1 我们实现了什么?

通过这个项目,我们构建了一个完整的 **AI 驱动的旅游攻略收集系统**:

✅ **自动化**: 无需手动浏览,AI 自动抓取小红书攻略
✅ **智能化**: AI 理解内容,提取关键信息,生成个性化攻略
✅ **结构化**: 数据存入数据库,方便查询和二次利用
✅ **可扩展**: 可适配其他平台(马蜂窝、抖音)和场景(美食探店、酒店预订)

### 10.2 技能收获

通过这个实战项目,你掌握了:

- N8N 工作流的高级用法(多节点协作、数据流转)
- Browser Use AI 浏览器自动化实战
- Docker 部署和管理数据库
- 与 AI API(OpenAI/Claude)的深度集成
- 数据清洗、分析和可视化的完整流程

### 10.3 未来扩展方向

这个系统还可以扩展为:

1. **多平台聚合**: 同时抓取小红书、马蜂窝、抖音、B 站的攻略
2. **实时更新**: 监控热门话题,第一时间获取最新攻略
3. **社交分享**: 自动发布到朋友圈、公众号、博客
4. **路线规划**: 集成地图 API,生成最优游览路线
5. **价格监控**: 跟踪机票、酒店价格,提醒最佳预订时机
6. **AI 对话助手**: 做成聊天机器人,随时询问旅游问题

### 10.4 写在最后

AI 时代,**信息获取不再是问题,信息的整理和利用才是关键**。

这个项目展示了如何用 AI 和自动化工具,把散落在互联网上的碎片信息,转化为真正有价值的知识。

希望这篇教程能激发你的灵感,去创造更多有趣的自动化项目!

**下一步行动**:

1. 🚀 部署你自己的攻略收集系统
2. 🎯 为你下一次旅行生成专属攻略
3. 💡 思考:你还能用这个架构解决什么问题?
4. 🌟 Star 本项目,分享给更多朋友

---

**项目仓库**: [n8n-nodes-ten-brain](https://github.com/Cshiyuan/n8n-nodes-ten-brain)

**相关文章**:
- [AI连接一切?N8N 入门到上手](./ai-n8n-getting-started.md)
- [n8n 自定义节点开发完全指南](./n8n-custom-node-development.md)

**作者**: Cshiyuan
**联系方式**: 826718591@qq.com
**最后更新**: 2025-12-10

---

*本文所有代码和配置均已在实际项目中测试,可直接使用。*
*如有问题,欢迎在 GitHub 提 Issue 或联系作者。*

> 💡 **声明**: 本教程仅用于学习和个人使用,请遵守相关平台的用户协议和法律法规。
