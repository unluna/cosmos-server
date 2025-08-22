# 简易区块链系统

一个使用 Node.js 实现的简易区块链系统，支持代币转账、挖矿和基本的区块浏览器功能。

## 功能特性

- ✅ 代币生产（铸造）
- ✅ 用户创建和管理
- ✅ 代币转账
- ✅ 挖矿机制
- ✅ 基本的区块链浏览器
- ✅ RESTful API 接口
- ✅ 数字签名验证
- ✅ 区块链验证

## 安装和运行

### 1. 安装依赖

```bash
npm install
```

### 2. 启动服务器

```bash
npm start
# 或者使用开发模式
npm run dev
```

### 3. 访问区块链浏览器

打开浏览器访问：`http://localhost:3000`

## API 接口说明

### 区块链信息

- `GET /api/blockchain/info` - 获取区块链基本信息

### 区块操作

- `GET /api/blocks` - 获取所有区块
- `GET /api/blocks/:height` - 根据高度获取特定区块

### 用户管理

- `POST /api/users` - 创建新用户
- `GET /api/users` - 获取所有用户
- `GET /api/balance/:address` - 获取用户余额

### 交易操作

- `POST /api/transactions` - 创建新交易
- `GET /api/transactions/:address` - 获取用户交易历史
- `GET /api/pending-transactions` - 获取待处理交易

### 挖矿

- `POST /api/mine` - 执行挖矿操作

### 代币铸造（测试用）

- `POST /api/mint` - 铸造新代币

### 验证

- `GET /api/validate` - 验证区块链完整性

## 使用示例

### 1. 创建新用户

```bash
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"username": "Charlie"}'
```

### 2. 铸造代币

```bash
curl -X POST http://localhost:3000/api/mint \
  -H "Content-Type: application/json" \
  -d '{"toAddress": "用户地址", "amount": 500}'
```

### 3. 创建交易

```bash
curl -X POST http://localhost:3000/api/transactions \
  -H "Content-Type: application/json" \
  -d '{
    "fromAddress": "发送者地址",
    "toAddress": "接收者地址", 
    "amount": 100,
    "privateKey": "发送者私钥"
  }'
```

### 4. 挖矿

```bash
curl -X POST http://localhost:3000/api/mine \
  -H "Content-Type: application/json" \
  -d '{"minerAddress": "矿工地址"}'
```

### 5. 查看余额

```bash
curl http://localhost:3000/api/balance/用户地址
```

## 系统架构

### 核心组件

1. **Transaction (交易类)**
    - 处理代币转账
    - 数字签名验证
    - 交易哈希计算

2. **Block (区块类)**
    - 包含交易数据
    - 工作量证明（挖矿）
    - 区块链接验证

3. **Blockchain (区块链类)**
    - 管理整个区块链
    - 处理用户和交易
    - 挖矿奖励机制
    - 余额计算

### 安全特性

- 使用椭圆曲线数字签名算法 (ECDSA)
- 基于工作量证明的共识机制
- 交易签名验证
- 区块链完整性检查

## 测试数据

系统启动时会自动创建三个测试用户：
- Alice：初始拥有 1000 代币
- Bob：余额为 0
- Miner：初始挖矿奖励

## 注意事项

1. 这是一个简化的区块链实现，仅用于学习和测试目的
2. 在生产环境中不应返回用户的私钥
3. 实际应用需要更复杂的网络层和持久化存储
4. 挖矿难度设置较低（difficulty=2）以便快速测试

## 与 Cosmos JS 集成

该系统提供标准的 RESTful API，可以很容易地与前端 DApp 集成：

1. 使用 `/api/users` 创建和管理用户钱包
2. 使用 `/api/transactions` 发送交易
3. 使用 `/api/blocks` 查询区块数据
4. 使用 `/api/balance/:address` 查询账户余额

### 前端集成示例

```javascript
// 连接到区块链节点
const API_BASE = 'http://localhost:3000/api';

// 创建用户钱包
async function createWallet(username) {
  const response = await fetch(`${API_BASE}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username })
  });
  return response.json();
}

// 发送交易
async function sendTransaction(fromAddress, toAddress, amount, privateKey) {
  const response = await fetch(`${API_BASE}/transactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fromAddress, toAddress, amount, privateKey })
  });
  return response.json();
}

// 查询余额
async function getBalance(address) {
  const response = await fetch(`${API_BASE}/balance/${address}`);
  return response.json();
}

// 查询区块信息
async function getBlockchainInfo() {
  const response = await fetch(`${API_BASE}/blockchain/info`);
  return response.json();
}
```

## 开发计划

### 未来改进

- [ ] 添加数据持久化（数据库存储）
- [ ] 实现 P2P 网络通信
- [ ] 增加更复杂的共识算法
- [ ] 添加智能合约支持
- [ ] 实现多重签名钱包
- [ ] 添加交易手续费机制
- [ ] 实现更详细的区块浏览器界面

### 性能优化

- [ ] 实现 UTXO 模型提高查询效率
- [ ] 添加区块索引和缓存
- [ ] 优化挖矿算法
- [ ] 实现交易池管理

## 故障排除

### 常见问题

1. **交易创建失败**
    - 检查发送者余额是否充足
    - 验证私钥和地址是否匹配
    - 确保交易参数正确

2. **挖矿失败**
    - 确保有待处理的交易
    - 检查矿工地址是否有效

3. **余额不正确**
    - 确保所有交易都已被挖矿确认
    - 检查区块链是否有效

### 调试技巧

```bash
# 查看区块链状态
curl http://localhost:3000/api/blockchain/info

# 验证区块链完整性
curl http://localhost:3000/api/validate

# 查看待处理交易
curl http://localhost:3000/api/pending-transactions
```

## 许可证

MIT License

## 贡献

欢迎提交 Issue 和 Pull Request 来改进这个项目！