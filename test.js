const axios = require('axios');

const API_BASE = 'http://localhost:3000/api';

// 测试工具函数
async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function makeRequest(method, url, data = null) {
    try {
        const config = {
            method,
            url: `${API_BASE}${url}`,
            headers: { 'Content-Type': 'application/json' }
        };

        if (data) {
            config.data = data;
        }

        const response = await axios(config);
        return response.data;
    } catch (error) {
        console.error(`Request failed: ${error.message}`);
        if (error.response) {
            console.error('Response:', error.response.data);
        }
        return null;
    }
}

// 测试函数
async function testBlockchainSystem() {
    console.log('🚀 开始测试简易区块链系统...\n');

    // 1. 检查区块链初始状态
    console.log('1️⃣ 检查区块链初始状态');
    const info = await makeRequest('GET', '/blockchain/info');
    if (info && info.success) {
        console.log('✅ 区块链信息:', info.data);
    }
    console.log('');

    // 2. 获取现有用户
    console.log('2️⃣ 获取现有用户');
    const users = await makeRequest('GET', '/users');
    if (users && users.success) {
        console.log('✅ 现有用户数量:', users.data.length);
        users.data.forEach(user => {
            console.log(`   - ${user.username}: ${user.address.substring(0, 20)}... (余额: ${user.balance})`);
        });
    }
    console.log('');

    // 3. 创建新用户
    console.log('3️⃣ 创建新用户 Charlie');
    const newUser = await makeRequest('POST', '/users', { username: 'Charlie' });
    if (newUser && newUser.success) {
        console.log('✅ 用户创建成功:', newUser.data.username);
        console.log('   地址:', newUser.data.address);
        console.log('   余额:', newUser.data.balance);
    }
    console.log('');

    // 4. 为新用户铸造代币
    console.log('4️⃣ 为 Charlie 铸造 500 代币');
    const mint = await makeRequest('POST', '/mint', {
        toAddress: newUser.data.address,
        amount: 500
    });
    if (mint && mint.success) {
        console.log('✅ 代币铸造成功');
    }
    console.log('');

    // 5. 挖矿确认交易
    console.log('5️⃣ 挖矿确认铸造交易');
    const allUsers = await makeRequest('GET', '/users');
    const miner = allUsers.data.find(u => u.username === 'Miner');

    const mineResult = await makeRequest('POST', '/mine', {
        minerAddress: miner.address
    });
    if (mineResult && mineResult.success) {
        console.log('✅ 挖矿成功:', mineResult.data.message);
        console.log('   区块高度:', mineResult.data.blockHeight);
        console.log('   挖矿时间:', mineResult.data.miningTime, 'ms');
        console.log('   矿工奖励:', mineResult.data.minerReward);
    }
    console.log('');

    // 6. 检查 Charlie 的余额
    console.log('6️⃣ 检查 Charlie 的余额');
    const charlieBalance = await makeRequest('GET', `/balance/${newUser.data.address}`);
    if (charlieBalance && charlieBalance.success) {
        console.log('✅ Charlie 余额:', charlieBalance.data.balance);
    }
    console.log('');

    // 7. Charlie 向 Bob 转账
    console.log('7️⃣ Charlie 向 Bob 转账 200 代币');
    const bob = allUsers.data.find(u => u.username === 'Bob');

    const transaction = await makeRequest('POST', '/transactions', {
        fromAddress: newUser.data.address,
        toAddress: bob.address,
        amount: 200,
        privateKey: newUser.data.privateKey
    });
    if (transaction && transaction.success) {
        console.log('✅ 交易创建成功');
    }
    console.log('');

    // 8. 再次挖矿确认转账
    console.log('8️⃣ 挖矿确认转账交易');
    const mineResult2 = await makeRequest('POST', '/mine', {
        minerAddress: miner.address
    });
    if (mineResult2 && mineResult2.success) {
        console.log('✅ 挖矿成功:', mineResult2.data.message);
        console.log('   交易处理数量:', mineResult2.data.transactionsProcessed);
    }
    console.log('');

    // 9. 检查所有用户的最新余额
    console.log('9️⃣ 检查所有用户的最新余额');
    const finalUsers = await makeRequest('GET', '/users');
    if (finalUsers && finalUsers.success) {
        finalUsers.data.forEach(user => {
            console.log(`   ${user.username}: ${user.balance} 代币`);
        });
    }
    console.log('');

    // 10. 查看最新的区块
    console.log('🔟 查看最新区块信息');
    const blocks = await makeRequest('GET', '/blocks');
    if (blocks && blocks.success) {
        const latestBlock = blocks.data[blocks.data.length - 1];
        console.log('✅ 最新区块信息:');
        console.log('   高度:', latestBlock.height);
        console.log('   哈希:', latestBlock.hash.substring(0, 32) + '...');
        console.log('   交易数量:', latestBlock.transactions.length);
        console.log('   时间:', new Date(latestBlock.timestamp).toLocaleString());
    }
    console.log('');

    // 11. 验证区块链完整性
    console.log('1️⃣1️⃣ 验证区块链完整性');
    const validation = await makeRequest('GET', '/validate');
    if (validation && validation.success) {
        console.log('✅ 区块链验证结果:', validation.data.message);
    }
    console.log('');

    // 12. 查看 Charlie 的交易历史
    console.log('1️⃣2️⃣ 查看 Charlie 的交易历史');
    const charlieTransactions = await makeRequest('GET', `/transactions/${newUser.data.address}`);
    if (charlieTransactions && charlieTransactions.success) {
        console.log('✅ Charlie 的交易记录:');
        charlieTransactions.data.forEach((tx, index) => {
            const type = tx.fromAddress === null ? '铸造' :
                tx.fromAddress === newUser.data.address ? '发送' : '接收';
            console.log(`   ${index + 1}. ${type}: ${tx.amount} 代币 (${new Date(tx.timestamp).toLocaleString()})`);
        });
    }
    console.log('');

    console.log('🎉 区块链系统测试完成!');
}

// 运行测试
if (require.main === module) {
    testBlockchainSystem().catch(console.error);
}

module.exports = { testBlockchainSystem };