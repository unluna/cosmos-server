const express = require('express');
const cors = require('cors');
const path = require('path');
const { Blockchain, Transaction, ec } = require('./blockchain');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json());

// 静态文件服务
app.use(express.static(path.join(__dirname, 'public')));

// 初始化区块链
const blockchain = new Blockchain();

// 创建一些初始用户用于测试
const alice = blockchain.createUser('Alice');
const bob = blockchain.createUser('Bob');
const miner = blockchain.createUser('Miner');

console.log('Initial users created:');
console.log('Alice:', alice.address);
console.log('Bob:', bob.address);
console.log('Miner:', miner.address);

// API 路由

// 获取区块链基本信息
app.get('/api/blockchain/info', (req, res) => {
    try {
        const stats = blockchain.getStats();
        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// 获取所有区块
app.get('/api/blocks', (req, res) => {
    try {
        const blocks = blockchain.chain.map((block, index) => ({
            height: index,
            hash: block.hash,
            previousHash: block.previousHash,
            timestamp: block.timestamp,
            transactions: block.transactions,
            nonce: block.nonce
        }));

        res.json({
            success: true,
            data: blocks
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// 根据高度获取区块
app.get('/api/blocks/:height', (req, res) => {
    try {
        const height = parseInt(req.params.height);
        const block = blockchain.getBlockByHeight(height);

        if (!block) {
            return res.status(404).json({
                success: false,
                error: 'Block not found'
            });
        }

        res.json({
            success: true,
            data: {
                height,
                hash: block.hash,
                previousHash: block.previousHash,
                timestamp: block.timestamp,
                transactions: block.transactions,
                nonce: block.nonce
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// 创建新用户
app.post('/api/users', (req, res) => {
    try {
        const { username } = req.body;

        if (!username) {
            return res.status(400).json({
                success: false,
                error: '用户名是必需的'
            });
        }

        // 检查用户名是否已存在
        const existingUsers = blockchain.getAllUsers();
        const userExists = existingUsers.some(user => user.username === username);

        if (userExists) {
            return res.status(400).json({
                success: false,
                error: '用户名已存在'
            });
        }

        const user = blockchain.createUser(username);

        console.log('用户创建成功:', {
            username: user.username,
            address: user.address.substring(0, 20) + '...',
            hasPrivateKey: !!user.privateKey
        });

        res.json({
            success: true,
            data: {
                username: user.username,
                address: user.address,
                publicKey: user.publicKey,
                privateKey: user.privateKey, // 开发环境返回私钥
                balance: blockchain.getBalance(user.address),
                createdAt: user.createdAt
            }
        });
    } catch (error) {
        console.error('用户创建失败:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// 获取所有用户
app.get('/api/users', (req, res) => {
    try {
        const users = blockchain.getAllUsers();
        res.json({
            success: true,
            data: users
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// 获取用户私钥（仅用于开发测试）
app.get('/api/user/:address/privatekey', (req, res) => {
    try {
        const { address } = req.params;
        const user = blockchain.getUser(address);

        if (!user) {
            return res.status(404).json({
                success: false,
                error: '用户不存在'
            });
        }

        res.json({
            success: true,
            data: {
                address: user.address,
                username: user.username,
                privateKey: user.privateKey,
                publicKey: user.publicKey
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// 获取用户余额
app.get('/api/balance/:address', (req, res) => {
    try {
        const { address } = req.params;
        const balance = blockchain.getBalance(address);
        const user = blockchain.getUser(address);

        res.json({
            success: true,
            data: {
                address,
                username: user ? user.username : 'Unknown',
                balance
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// 获取用户交易历史
app.get('/api/transactions/:address', (req, res) => {
    try {
        const { address } = req.params;
        const transactions = blockchain.getAllTransactionsForWallet(address);

        res.json({
            success: true,
            data: transactions
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// 创建交易
app.post('/api/transactions', (req, res) => {
    try {
        const { fromAddress, toAddress, amount, privateKey } = req.body;

        console.log('收到交易请求:', {
            fromAddress: fromAddress ? fromAddress.substring(0, 20) + '...' : 'null',
            toAddress: toAddress ? toAddress.substring(0, 20) + '...' : 'null',
            amount,
            hasPrivateKey: !!privateKey
        });

        // 详细验证参数
        if (!fromAddress || !toAddress || !amount || !privateKey) {
            const missingFields = [];
            if (!fromAddress) missingFields.push('fromAddress');
            if (!toAddress) missingFields.push('toAddress');
            if (!amount) missingFields.push('amount');
            if (!privateKey) missingFields.push('privateKey');

            return res.status(400).json({
                success: false,
                error: `缺少必要字段: ${missingFields.join(', ')}`
            });
        }

        // 验证私钥格式
        if (typeof privateKey !== 'string' || privateKey.length < 32) {
            return res.status(400).json({
                success: false,
                error: '私钥格式无效'
            });
        }

        // 验证地址格式
        if (typeof fromAddress !== 'string' || typeof toAddress !== 'string') {
            return res.status(400).json({
                success: false,
                error: '地址格式无效'
            });
        }

        // 验证金额
        const numAmount = parseFloat(amount);
        if (isNaN(numAmount) || numAmount <= 0) {
            return res.status(400).json({
                success: false,
                error: '金额必须是大于0的数字'
            });
        }

        // 检查发送者是否存在于用户列表中
        const senderUser = blockchain.getUser(fromAddress);
        if (!senderUser) {
            return res.status(400).json({
                success: false,
                error: '发送者地址不存在'
            });
        }

        // 验证私钥是否与发送者地址匹配
        if (senderUser.privateKey !== privateKey) {
            return res.status(400).json({
                success: false,
                error: '私钥与发送者地址不匹配'
            });
        }

        // 创建交易对象
        const transaction = new Transaction(fromAddress, toAddress, numAmount);

        // 使用私钥签署交易
        const key = ec.keyFromPrivate(privateKey);
        transaction.signTransaction(key);

        // 将交易添加到区块链
        blockchain.createTransaction(transaction);

        console.log('交易创建成功:', {
            from: fromAddress.substring(0, 20) + '...',
            to: toAddress.substring(0, 20) + '...',
            amount: numAmount
        });

        res.json({
            success: true,
            data: {
                message: '交易创建成功',
                transaction: {
                    fromAddress: transaction.fromAddress,
                    toAddress: transaction.toAddress,
                    amount: transaction.amount,
                    timestamp: transaction.timestamp
                }
            }
        });
    } catch (error) {
        console.error('交易创建失败:', error);
        res.status(400).json({
            success: false,
            error: error.message
        });
    }
});

// 获取待处理交易
app.get('/api/pending-transactions', (req, res) => {
    try {
        res.json({
            success: true,
            data: blockchain.pendingTransactions
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// 挖矿
app.post('/api/mine', (req, res) => {
    try {
        const { minerAddress } = req.body;

        if (!minerAddress) {
            return res.status(400).json({
                success: false,
                error: 'Miner address is required'
            });
        }

        if (blockchain.pendingTransactions.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'No pending transactions to mine'
            });
        }

        console.log('Starting mining...');
        const startTime = Date.now();

        blockchain.minePendingTransactions(minerAddress);

        const endTime = Date.now();
        const miningTime = endTime - startTime;

        const newBalance = blockchain.getBalance(minerAddress);
        const latestBlock = blockchain.getLatestBlock();

        res.json({
            success: true,
            data: {
                message: 'Block mined successfully!',
                blockHash: latestBlock.hash,
                blockHeight: blockchain.chain.length - 1,
                miningTime,
                minerReward: blockchain.miningReward,
                newBalance,
                transactionsProcessed: latestBlock.transactions.length
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// 铸造代币（仅用于测试）
app.post('/api/mint', (req, res) => {
    try {
        const { toAddress, amount } = req.body;

        if (!toAddress || !amount) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: toAddress, amount'
            });
        }

        // 创建铸币交易（从null地址发送）
        const mintTransaction = new Transaction(null, toAddress, parseFloat(amount));
        blockchain.pendingTransactions.push(mintTransaction);

        res.json({
            success: true,
            data: {
                message: 'Tokens minted successfully',
                transaction: {
                    fromAddress: null,
                    toAddress: mintTransaction.toAddress,
                    amount: mintTransaction.amount,
                    timestamp: mintTransaction.timestamp
                }
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// 验证区块链
app.get('/api/validate', (req, res) => {
    try {
        const isValid = blockchain.isChainValid();
        res.json({
            success: true,
            data: {
                isValid,
                message: isValid ? 'Blockchain is valid' : 'Blockchain is invalid'
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// 区块浏览器首页 - 重定向到前端DApp界面
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 简易的API状态页面
app.get('/explorer', (req, res) => {
    res.send(`
    <!DOCTYPE html>
    <html>
    <head>
        <title>Simple Blockchain Explorer</title>
        <style>
            body { font-family: Arial, sans-serif; margin: 40px; }
            .container { max-width: 800px; margin: 0 auto; }
            .block { border: 1px solid #ddd; padding: 20px; margin: 10px 0; border-radius: 5px; }
            .hash { font-family: monospace; word-break: break-all; font-size: 12px; }
            .stats { background: #f5f5f5; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
            .api-info { background: #e3f2fd; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
            h1, h2 { color: #333; }
            pre { background: #f5f5f5; padding: 10px; border-radius: 3px; overflow-x: auto; }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>简易区块链浏览器</h1>
            
            <div class="api-info">
                <h2>API 接口说明</h2>
                <pre>
GET  /api/blockchain/info     - 区块链基本信息
GET  /api/blocks             - 获取所有区块
GET  /api/blocks/:height     - 根据高度获取区块
POST /api/users              - 创建新用户
GET  /api/users              - 获取所有用户
GET  /api/balance/:address   - 获取余额
GET  /api/transactions/:addr - 获取交易历史
POST /api/transactions       - 创建交易
POST /api/mine               - 挖矿
POST /api/mint               - 铸造代币（测试用）
GET  /api/validate           - 验证区块链
                </pre>
            </div>

            <div id="stats" class="stats">
                <h2>区块链统计</h2>
                <p>加载中...</p>
            </div>

            <div id="blocks">
                <h2>最新区块</h2>
                <p>加载中...</p>
            </div>
        </div>

        <script>
            // 加载区块链信息
            function loadBlockchainInfo() {
                fetch('/api/blockchain/info')
                    .then(res => res.json())
                    .then(data => {
                        if (data.success) {
                            const stats = data.data;
                            document.getElementById('stats').innerHTML = \`
                                <h2>区块链统计</h2>
                                <p><strong>区块数量:</strong> \${stats.blockCount}</p>
                                <p><strong>挖矿难度:</strong> \${stats.difficulty}</p>
                                <p><strong>待处理交易:</strong> \${stats.pendingTransactions}</p>
                                <p><strong>挖矿奖励:</strong> \${stats.miningReward}</p>
                                <p><strong>用户总数:</strong> \${stats.totalUsers}</p>
                                <p><strong>链是否有效:</strong> \${stats.isValid ? '是' : '否'}</p>
                            \`;
                        }
                    });
            }

            // 加载区块信息
            function loadBlocks() {
                fetch('/api/blocks')
                    .then(res => res.json())
                    .then(data => {
                        if (data.success) {
                            const blocks = data.data.slice(-3); // 显示最新3个区块
                            const blocksHtml = blocks.map(block => \`
                                <div class="block">
                                    <h3>区块 #\${block.height}</h3>
                                    <p><strong>哈希:</strong> <span class="hash">\${block.hash}</span></p>
                                    <p><strong>前块哈希:</strong> <span class="hash">\${block.previousHash}</span></p>
                                    <p><strong>时间戳:</strong> \${new Date(block.timestamp).toLocaleString()}</p>
                                    <p><strong>交易数量:</strong> \${block.transactions.length}</p>
                                    <p><strong>Nonce:</strong> \${block.nonce}</p>
                                </div>
                            \`).join('');
                            
                            document.getElementById('blocks').innerHTML = \`
                                <h2>最新区块</h2>
                                \${blocksHtml}
                            \`;
                        }
                    });
            }

            // 初始加载
            loadBlockchainInfo();
            loadBlocks();

            // 每10秒刷新一次
            setInterval(() => {
                loadBlockchainInfo();
                loadBlocks();
            }, 10000);
        </script>
    </body>
    </html>
  `);
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`Simple Blockchain Server running on port ${PORT}`);
    console.log(`Blockchain Explorer: http://localhost:${PORT}`);
    console.log(`API Base URL: http://localhost:${PORT}/api`);

    // 创建一些初始代币给 Alice
    console.log('\n=== Creating initial tokens ===');
    const mintTx = new Transaction(null, alice.address, 1000);
    blockchain.pendingTransactions.push(mintTx);

    // 进行初始挖矿
    console.log('Mining initial block...');
    blockchain.minePendingTransactions(miner.address);

    console.log(`\nAlice balance: ${blockchain.getBalance(alice.address)}`);
    console.log(`Miner balance: ${blockchain.getBalance(miner.address)}`);
});