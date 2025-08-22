// 应用配置
const API_BASE = 'http://localhost:3000/api';

// 全局状态
let users = [];
let currentBlocks = [];
let isLoading = false;

// DOM 元素引用
const elements = {
    // 状态显示
    blockchainStatus: document.getElementById('blockchain-status'),
    blockCount: document.getElementById('block-count'),
    difficulty: document.getElementById('difficulty'),
    pendingTx: document.getElementById('pending-tx'),
    miningReward: document.getElementById('mining-reward'),
    userCount: document.getElementById('user-count'),
    chainValid: document.getElementById('chain-valid'),

    // 用户管理
    newUsername: document.getElementById('new-username'),
    createUserBtn: document.getElementById('create-user-btn'),
    usersList: document.getElementById('users-list'),

    // 代币铸造
    mintToAddress: document.getElementById('mint-to-address'),
    mintAmount: document.getElementById('mint-amount'),
    mintTokensBtn: document.getElementById('mint-tokens-btn'),

    // 代币转账
    transferFrom: document.getElementById('transfer-from'),
    transferTo: document.getElementById('transfer-to'),
    transferAmount: document.getElementById('transfer-amount'),
    transferBtn: document.getElementById('transfer-btn'),

    // 挖矿
    minerAddress: document.getElementById('miner-address'),
    mineBtn: document.getElementById('mine-btn'),
    miningProgress: document.getElementById('mining-progress'),

    // 区块浏览器
    blockHeightInput: document.getElementById('block-height-input'),
    searchBlockBtn: document.getElementById('search-block-btn'),
    blocksContainer: document.getElementById('blocks-container'),

    // 待处理交易
    pendingTransactions: document.getElementById('pending-transactions'),

    // 控制按钮
    refreshBtn: document.getElementById('refresh-btn'),
    notifications: document.getElementById('notifications')
};

// 工具函数
class Utils {
    // API 请求
    static async apiRequest(method, endpoint, data = null) {
        try {
            const config = {
                method,
                headers: {
                    'Content-Type': 'application/json'
                }
            };

            if (data) {
                config.body = JSON.stringify(data);
            }

            const response = await fetch(`${API_BASE}${endpoint}`, config);
            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || `HTTP ${response.status}`);
            }

            return result;
        } catch (error) {
            console.error('API请求失败:', error);
            throw error;
        }
    }

    // 显示通知
    static showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;

        notification.addEventListener('click', () => {
            notification.remove();
        });

        elements.notifications.appendChild(notification);

        // 自动移除通知
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 5000);
    }

    // 格式化地址显示
    static formatAddress(address, length = 10) {
        if (!address) return '';
        if (address.length <= length * 2) return address;
        return `${address.substring(0, length)}...${address.substring(address.length - length)}`;
    }

    // 格式化时间
    static formatTime(timestamp) {
        return new Date(timestamp).toLocaleString('zh-CN');
    }

    // 格式化数字
    static formatNumber(num) {
        return new Intl.NumberFormat('zh-CN').format(num);
    }

    // 设置加载状态
    static setLoading(element, loading = true) {
        if (loading) {
            element.innerHTML = '<div class="loading">加载中...</div>';
        }
    }

    // 防抖函数
    static debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
}

// 数据管理类
class DataManager {
    // 获取区块链信息
    static async getBlockchainInfo() {
        try {
            const result = await Utils.apiRequest('GET', '/blockchain/info');
            return result.data;
        } catch (error) {
            Utils.showNotification('获取区块链信息失败: ' + error.message, 'error');
            throw error;
        }
    }

    // 获取用户列表
    static async getUsers() {
        try {
            const result = await Utils.apiRequest('GET', '/users');
            users = result.data;
            return users;
        } catch (error) {
            Utils.showNotification('获取用户列表失败: ' + error.message, 'error');
            throw error;
        }
    }

    // 创建用户
    static async createUser(username) {
        try {
            const result = await Utils.apiRequest('POST', '/users', { username });
            Utils.showNotification(`用户 ${username} 创建成功!`, 'success');
            return result.data;
        } catch (error) {
            Utils.showNotification('创建用户失败: ' + error.message, 'error');
            throw error;
        }
    }

    // 铸造代币
    static async mintTokens(toAddress, amount) {
        try {
            const result = await Utils.apiRequest('POST', '/mint', { toAddress, amount });
            Utils.showNotification(`成功铸造 ${amount} 代币!`, 'success');
            return result.data;
        } catch (error) {
            Utils.showNotification('铸造代币失败: ' + error.message, 'error');
            throw error;
        }
    }

    // 创建交易
    static async createTransaction(fromAddress, toAddress, amount, privateKey) {
        try {
            const result = await Utils.apiRequest('POST', '/transactions', {
                fromAddress,
                toAddress,
                amount,
                privateKey
            });
            Utils.showNotification(`转账 ${amount} 代币成功!`, 'success');
            return result.data;
        } catch (error) {
            Utils.showNotification('创建交易失败: ' + error.message, 'error');
            throw error;
        }
    }

    // 挖矿
    static async mineBlock(minerAddress) {
        try {
            const result = await Utils.apiRequest('POST', '/mine', { minerAddress });
            Utils.showNotification(`挖矿成功! 奖励: ${result.data.minerReward} 代币`, 'success');
            return result.data;
        } catch (error) {
            Utils.showNotification('挖矿失败: ' + error.message, 'error');
            throw error;
        }
    }

    // 获取区块列表
    static async getBlocks() {
        try {
            const result = await Utils.apiRequest('GET', '/blocks');
            currentBlocks = result.data;
            return currentBlocks;
        } catch (error) {
            Utils.showNotification('获取区块列表失败: ' + error.message, 'error');
            throw error;
        }
    }

    // 获取特定区块
    static async getBlock(height) {
        try {
            const result = await Utils.apiRequest('GET', `/blocks/${height}`);
            return result.data;
        } catch (error) {
            Utils.showNotification('获取区块失败: ' + error.message, 'error');
            throw error;
        }
    }

    // 获取待处理交易
    static async getPendingTransactions() {
        try {
            const result = await Utils.apiRequest('GET', '/pending-transactions');
            return result.data;
        } catch (error) {
            Utils.showNotification('获取待处理交易失败: ' + error.message, 'error');
            throw error;
        }
    }

    // 获取用户私钥
    static async getUserPrivateKey(address) {
        try {
            const result = await Utils.apiRequest('GET', `/user/${address}/privatekey`);
            return result.data.privateKey;
        } catch (error) {
            Utils.showNotification('获取用户私钥失败: ' + error.message, 'error');
            throw error;
        }
    }
}

// UI 渲染类
class UIRenderer {
    // 更新区块链状态
    static updateBlockchainStats(stats) {
        elements.blockchainStatus.textContent = stats.isValid ? '✅ 区块链正常' : '❌ 区块链异常';
        elements.blockCount.textContent = Utils.formatNumber(stats.blockCount);
        elements.difficulty.textContent = stats.difficulty;
        elements.pendingTx.textContent = Utils.formatNumber(stats.pendingTransactions);
        elements.miningReward.textContent = Utils.formatNumber(stats.miningReward);
        elements.userCount.textContent = Utils.formatNumber(stats.totalUsers);
        elements.chainValid.textContent = stats.isValid ? '✅ 有效' : '❌ 无效';
    }

    // 渲染用户列表
    static renderUsers(users) {
        if (!users || users.length === 0) {
            elements.usersList.innerHTML = '<div class="loading">暂无用户</div>';
            return;
        }

        const usersHTML = users.map(user => `
            <div class="user-item" data-address="${user.address}">
                <div class="user-name">👤 ${user.username}</div>
                <div class="user-address">📍 ${Utils.formatAddress(user.address)}</div>
                <div class="user-balance">💰 余额: ${Utils.formatNumber(user.balance)} 代币</div>
            </div>
        `).join('');

        elements.usersList.innerHTML = usersHTML;
    }

    // 更新地址选择框
    static updateAddressSelectors(users) {
        const addressOptions = users.map(user =>
            `<option value="${user.address}">${user.username} (${Utils.formatAddress(user.address)})</option>`
        ).join('');

        // 更新所有地址选择框
        elements.mintToAddress.innerHTML = '<option value="">选择接收地址</option>' + addressOptions;
        elements.transferFrom.innerHTML = '<option value="">选择发送者</option>' + addressOptions;
        elements.transferTo.innerHTML = '<option value="">选择接收者</option>' + addressOptions;
        elements.minerAddress.innerHTML = '<option value="">选择矿工地址</option>' + addressOptions;
    }

    // 渲染区块列表
    static renderBlocks(blocks) {
        if (!blocks || blocks.length === 0) {
            elements.blocksContainer.innerHTML = '<div class="loading">暂无区块数据</div>';
            return;
        }

        // 显示最新的5个区块
        const recentBlocks = blocks.slice(-5).reverse();

        const blocksHTML = recentBlocks.map(block => `
            <div class="block-item" data-height="${block.height}">
                <div class="block-header">
                    <div class="block-height">📦 区块 #${block.height}</div>
                    <div class="block-time">🕒 ${Utils.formatTime(block.timestamp)}</div>
                </div>
                <div class="block-hash">🔗 ${block.hash}</div>
                <div class="block-info">
                    <div class="block-info-item">
                        <strong>交易数量</strong><br>
                        ${block.transactions.length}
                    </div>
                    <div class="block-info-item">
                        <strong>Nonce</strong><br>
                        ${Utils.formatNumber(block.nonce)}
                    </div>
                    <div class="block-info-item">
                        <strong>前块哈希</strong><br>
                        ${Utils.formatAddress(block.previousHash, 6)}
                    </div>
                </div>
            </div>
        `).join('');

        elements.blocksContainer.innerHTML = blocksHTML;
    }

    // 渲染待处理交易
    static renderPendingTransactions(transactions) {
        if (!transactions || transactions.length === 0) {
            elements.pendingTransactions.innerHTML = '<div class="loading">暂无待处理交易</div>';
            return;
        }

        const transactionsHTML = transactions.map(tx => {
            const fromUser = users.find(u => u.address === tx.fromAddress);
            const toUser = users.find(u => u.address === tx.toAddress);

            const fromName = tx.fromAddress === null ? '系统' : (fromUser ? fromUser.username : '未知');
            const toName = toUser ? toUser.username : '未知';

            return `
                <div class="transaction-item">
                    <div class="tx-header">
                        <div class="tx-amount">💰 ${Utils.formatNumber(tx.amount)} 代币</div>
                        <div class="tx-time">🕒 ${Utils.formatTime(tx.timestamp)}</div>
                    </div>
                    <div class="tx-addresses">
                        📤 发送者: ${fromName}<br>
                        📥 接收者: ${toName}
                    </div>
                </div>
            `;
        }).join('');

        elements.pendingTransactions.innerHTML = transactionsHTML;
    }

    // 显示挖矿进度
    static showMiningProgress() {
        elements.miningProgress.classList.remove('hidden');
        elements.mineBtn.disabled = true;
        elements.mineBtn.textContent = '挖矿中...';

        // 模拟进度条动画
        const progressFill = elements.miningProgress.querySelector('.progress-fill');
        let progress = 0;
        const interval = setInterval(() => {
            progress += Math.random() * 15;
            if (progress >= 100) {
                progress = 100;
                clearInterval(interval);
            }
            progressFill.style.width = progress + '%';
        }, 200);
    }

    // 隐藏挖矿进度
    static hideMiningProgress() {
        elements.miningProgress.classList.add('hidden');
        elements.mineBtn.disabled = false;
        elements.mineBtn.textContent = '开始挖矿';
        const progressFill = elements.miningProgress.querySelector('.progress-fill');
        progressFill.style.width = '0%';
    }
}

// 事件处理类
class EventHandlers {
    // 刷新所有数据
    static async refreshAll() {
        if (isLoading) return;

        isLoading = true;
        elements.refreshBtn.disabled = true;
        elements.refreshBtn.textContent = '🔄 刷新中...';

        try {
            await Promise.all([
                App.loadBlockchainInfo(),
                App.loadUsers(),
                App.loadBlocks(),
                App.loadPendingTransactions()
            ]);
            Utils.showNotification('数据刷新成功!', 'success');
        } catch (error) {
            Utils.showNotification('刷新数据失败: ' + error.message, 'error');
        } finally {
            isLoading = false;
            elements.refreshBtn.disabled = false;
            elements.refreshBtn.textContent = '🔄 刷新';
        }
    }

    // 创建用户
    static async createUser() {
        const username = elements.newUsername.value.trim();

        if (!username) {
            Utils.showNotification('请输入用户名', 'warning');
            return;
        }

        if (username.length > 20) {
            Utils.showNotification('用户名不能超过20个字符', 'warning');
            return;
        }

        // 检查用户名是否已存在
        if (users.some(u => u.username === username)) {
            Utils.showNotification('用户名已存在', 'warning');
            return;
        }

        try {
            elements.createUserBtn.disabled = true;
            elements.createUserBtn.textContent = '创建中...';

            await DataManager.createUser(username);
            elements.newUsername.value = '';
            await App.loadUsers();
        } catch (error) {
            // 错误已在DataManager中处理
        } finally {
            elements.createUserBtn.disabled = false;
            elements.createUserBtn.textContent = '创建用户';
        }
    }

    // 铸造代币
    static async mintTokens() {
        const toAddress = elements.mintToAddress.value;
        const amount = parseFloat(elements.mintAmount.value);

        if (!toAddress) {
            Utils.showNotification('请选择接收地址', 'warning');
            return;
        }

        if (!amount || amount <= 0) {
            Utils.showNotification('请输入有效的铸造数量', 'warning');
            return;
        }

        try {
            elements.mintTokensBtn.disabled = true;
            elements.mintTokensBtn.textContent = '铸造中...';

            await DataManager.mintTokens(toAddress, amount);
            elements.mintAmount.value = '';
            elements.mintToAddress.value = '';
            await App.loadPendingTransactions();
        } catch (error) {
            // 错误已在DataManager中处理
        } finally {
            elements.mintTokensBtn.disabled = false;
            elements.mintTokensBtn.textContent = '铸造代币';
        }
    }

    // 转账
    static async transferTokens() {
        const fromAddress = elements.transferFrom.value;
        const toAddress = elements.transferTo.value;
        const amount = parseFloat(elements.transferAmount.value);

        if (!fromAddress || !toAddress) {
            Utils.showNotification('请选择发送者和接收者地址', 'warning');
            return;
        }

        if (fromAddress === toAddress) {
            Utils.showNotification('发送者和接收者不能是同一个地址', 'warning');
            return;
        }

        if (!amount || amount <= 0) {
            Utils.showNotification('请输入有效的转账金额', 'warning');
            return;
        }

        // 检查余额
        const sender = users.find(u => u.address === fromAddress);
        if (sender && sender.balance < amount) {
            Utils.showNotification('余额不足', 'warning');
            return;
        }

        try {
            elements.transferBtn.disabled = true;
            elements.transferBtn.textContent = '转账中...';

            // 获取发送者私钥
            const privateKey = await DataManager.getUserPrivateKey(fromAddress);

            await DataManager.createTransaction(fromAddress, toAddress, amount, privateKey);

            // 清空表单
            elements.transferFrom.value = '';
            elements.transferTo.value = '';
            elements.transferAmount.value = '';

            await App.loadPendingTransactions();
        } catch (error) {
            // 错误已在DataManager中处理
        } finally {
            elements.transferBtn.disabled = false;
            elements.transferBtn.textContent = '发送转账';
        }
    }

    // 挖矿
    static async mineBlock() {
        const minerAddress = elements.minerAddress.value;

        if (!minerAddress) {
            Utils.showNotification('请选择矿工地址', 'warning');
            return;
        }

        try {
            UIRenderer.showMiningProgress();

            await DataManager.mineBlock(minerAddress);

            // 刷新相关数据
            await Promise.all([
                App.loadBlockchainInfo(),
                App.loadUsers(),
                App.loadBlocks(),
                App.loadPendingTransactions()
            ]);

            elements.minerAddress.value = '';
        } catch (error) {
            // 错误已在DataManager中处理
        } finally {
            UIRenderer.hideMiningProgress();
        }
    }

    // 搜索区块
    static async searchBlock() {
        const height = parseInt(elements.blockHeightInput.value);

        if (isNaN(height) || height < 0) {
            Utils.showNotification('请输入有效的区块高度', 'warning');
            return;
        }

        try {
            elements.searchBlockBtn.disabled = true;
            elements.searchBlockBtn.textContent = '搜索中...';

            const block = await DataManager.getBlock(height);

            // 渲染单个区块
            const blockHTML = `
                <div class="block-item" data-height="${block.height}">
                    <div class="block-header">
                        <div class="block-height">📦 区块 #${block.height}</div>
                        <div class="block-time">🕒 ${Utils.formatTime(block.timestamp)}</div>
                    </div>
                    <div class="block-hash">🔗 ${block.hash}</div>
                    <div class="block-info">
                        <div class="block-info-item">
                            <strong>交易数量</strong><br>
                            ${block.transactions.length}
                        </div>
                        <div class="block-info-item">
                            <strong>Nonce</strong><br>
                            ${Utils.formatNumber(block.nonce)}
                        </div>
                        <div class="block-info-item">
                            <strong>前块哈希</strong><br>
                            ${Utils.formatAddress(block.previousHash, 6)}
                        </div>
                    </div>
                    <div style="margin-top: 15px;">
                        <strong>区块交易详情:</strong>
                        ${block.transactions.map(tx => {
                const fromUser = users.find(u => u.address === tx.fromAddress);
                const toUser = users.find(u => u.address === tx.toAddress);
                const fromName = tx.fromAddress === null ? '系统' : (fromUser ? fromUser.username : '未知');
                const toName = toUser ? toUser.username : '未知';

                return `
                                <div style="background: rgba(255,255,255,0.2); padding: 10px; margin: 5px 0; border-radius: 5px;">
                                    💰 ${Utils.formatNumber(tx.amount)} 代币<br>
                                    📤 ${fromName} → 📥 ${toName}<br>
                                    🕒 ${Utils.formatTime(tx.timestamp)}
                                </div>
                            `;
            }).join('')}
                    </div>
                </div>
            `;

            elements.blocksContainer.innerHTML = blockHTML;
            elements.blockHeightInput.value = '';

        } catch (error) {
            // 错误已在DataManager中处理
        } finally {
            elements.searchBlockBtn.disabled = false;
            elements.searchBlockBtn.textContent = '查找区块';
        }
    }
}

// 主应用类
class App {
    // 初始化应用
    static async init() {
        console.log('🚀 初始化区块链DApp...');

        // 绑定事件监听器
        this.bindEventListeners();

        // 加载初始数据
        await this.loadInitialData();

        // 设置定时刷新
        this.setupAutoRefresh();

        console.log('✅ DApp初始化完成');
    }

    // 绑定事件监听器
    static bindEventListeners() {
        // 刷新按钮
        elements.refreshBtn.addEventListener('click', EventHandlers.refreshAll);

        // 创建用户
        elements.createUserBtn.addEventListener('click', EventHandlers.createUser);
        elements.newUsername.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') EventHandlers.createUser();
        });

        // 铸造代币
        elements.mintTokensBtn.addEventListener('click', EventHandlers.mintTokens);

        // 转账
        elements.transferBtn.addEventListener('click', EventHandlers.transferTokens);

        // 挖矿
        elements.mineBtn.addEventListener('click', EventHandlers.mineBlock);

        // 搜索区块
        elements.searchBlockBtn.addEventListener('click', EventHandlers.searchBlock);
        elements.blockHeightInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') EventHandlers.searchBlock();
        });

        // 表单验证
        elements.mintAmount.addEventListener('input', (e) => {
            if (e.target.value < 0) e.target.value = 0;
        });

        elements.transferAmount.addEventListener('input', (e) => {
            if (e.target.value < 0) e.target.value = 0;
        });

        // 点击通知关闭
        elements.notifications.addEventListener('click', (e) => {
            if (e.target.classList.contains('notification')) {
                e.target.remove();
            }
        });
    }

    // 加载初始数据
    static async loadInitialData() {
        elements.blockchainStatus.textContent = '🔄 连接中...';

        try {
            await Promise.all([
                this.loadBlockchainInfo(),
                this.loadUsers(),
                this.loadBlocks(),
                this.loadPendingTransactions()
            ]);

            Utils.showNotification('DApp连接成功!', 'success');
        } catch (error) {
            console.error('加载初始数据失败:', error);
            elements.blockchainStatus.textContent = '❌ 连接失败';
            Utils.showNotification('连接区块链失败，请检查服务器状态', 'error');
        }
    }

    // 加载区块链信息
    static async loadBlockchainInfo() {
        try {
            const stats = await DataManager.getBlockchainInfo();
            UIRenderer.updateBlockchainStats(stats);
        } catch (error) {
            console.error('加载区块链信息失败:', error);
        }
    }

    // 加载用户列表
    static async loadUsers() {
        try {
            const userData = await DataManager.getUsers();
            UIRenderer.renderUsers(userData);
            UIRenderer.updateAddressSelectors(userData);
        } catch (error) {
            console.error('加载用户列表失败:', error);
        }
    }

    // 加载区块列表
    static async loadBlocks() {
        try {
            const blocks = await DataManager.getBlocks();
            UIRenderer.renderBlocks(blocks);
        } catch (error) {
            console.error('加载区块列表失败:', error);
        }
    }

    // 加载待处理交易
    static async loadPendingTransactions() {
        try {
            const transactions = await DataManager.getPendingTransactions();
            UIRenderer.renderPendingTransactions(transactions);
        } catch (error) {
            console.error('加载待处理交易失败:', error);
        }
    }

    // 设置自动刷新
    static setupAutoRefresh() {
        // 每30秒自动刷新统计信息和待处理交易
        setInterval(async () => {
            if (!isLoading) {
                try {
                    await Promise.all([
                        this.loadBlockchainInfo(),
                        this.loadPendingTransactions()
                    ]);
                } catch (error) {
                    console.error('自动刷新失败:', error);
                }
            }
        }, 30000);
    }
}

// 当DOM加载完成时初始化应用
document.addEventListener('DOMContentLoaded', () => {
    App.init().catch(console.error);
});

// 全局错误处理
window.addEventListener('error', (event) => {
    console.error('全局错误:', event.error);
    Utils.showNotification('发生未预期的错误，请刷新页面重试', 'error');
});

// 网络状态检测
window.addEventListener('online', () => {
    Utils.showNotification('网络连接已恢复', 'success');
    EventHandlers.refreshAll();
});

window.addEventListener('offline', () => {
    Utils.showNotification('网络连接已断开', 'warning');
});