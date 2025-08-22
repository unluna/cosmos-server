const crypto = require('crypto-js');
const EC = require('elliptic').ec;
const ec = new EC('secp256k1');

// 交易类
class Transaction {
    constructor(fromAddress, toAddress, amount, timestamp = Date.now()) {
        this.fromAddress = fromAddress;
        this.toAddress = toAddress;
        this.amount = amount;
        this.timestamp = timestamp;
        this.signature = null;
    }

    // 计算交易哈希
    calculateHash() {
        return crypto.SHA256(this.fromAddress + this.toAddress + this.amount + this.timestamp).toString();
    }

    // 签署交易
    signTransaction(signingKey) {
        if (signingKey.getPublic('hex') !== this.fromAddress) {
            throw new Error('You cannot sign transactions for other wallets!');
        }

        const hashTx = this.calculateHash();
        const sig = signingKey.sign(hashTx, 'base64');
        this.signature = sig.toDER('hex');
    }

    // 验证交易
    isValid() {
        if (this.fromAddress === null) return true; // 挖矿奖励交易

        if (!this.signature || this.signature.length === 0) {
            throw new Error('No signature in this transaction');
        }

        const publicKey = ec.keyFromPublic(this.fromAddress, 'hex');
        return publicKey.verify(this.calculateHash(), this.signature);
    }
}

// 区块类
class Block {
    constructor(timestamp, transactions, previousHash = '') {
        this.previousHash = previousHash;
        this.timestamp = timestamp;
        this.transactions = transactions;
        this.nonce = 0;
        this.hash = this.calculateHash();
    }

    // 计算区块哈希
    calculateHash() {
        return crypto.SHA256(this.previousHash + this.timestamp + JSON.stringify(this.transactions) + this.nonce).toString();
    }

    // 挖矿
    mineBlock(difficulty) {
        const target = Array(difficulty + 1).join("0");

        while (this.hash.substring(0, difficulty) !== target) {
            this.nonce++;
            this.hash = this.calculateHash();
        }

        console.log(`Block mined: ${this.hash}`);
    }

    // 验证区块中的所有交易
    hasValidTransactions() {
        for (const tx of this.transactions) {
            if (!tx.isValid()) {
                return false;
            }
        }

        return true;
    }
}

// 区块链类
class Blockchain {
    constructor() {
        this.chain = [this.createGenesisBlock()];
        this.difficulty = 2;
        this.pendingTransactions = [];
        this.miningReward = 100;
        this.users = new Map(); // 存储用户信息
    }

    // 创建创世区块
    createGenesisBlock() {
        return new Block(Date.now(), [], "0");
    }

    // 获取最新区块
    getLatestBlock() {
        return this.chain[this.chain.length - 1];
    }

    // 挖矿处理等待中的交易
    minePendingTransactions(miningRewardAddress) {
        const rewardTransaction = new Transaction(null, miningRewardAddress, this.miningReward);
        this.pendingTransactions.push(rewardTransaction);

        let block = new Block(Date.now(), this.pendingTransactions, this.getLatestBlock().hash);
        block.mineBlock(this.difficulty);

        console.log('Block successfully mined!');
        this.chain.push(block);

        this.pendingTransactions = [];
    }

    // 创建交易
    createTransaction(transaction) {
        // 验证交易
        if (!transaction.fromAddress || !transaction.toAddress) {
            throw new Error('Transaction must include from and to address');
        }

        if (!transaction.isValid()) {
            throw new Error('Cannot add invalid transaction to chain');
        }

        // 检查发送者余额
        if (transaction.fromAddress !== null) {
            const balance = this.getBalance(transaction.fromAddress);
            if (balance < transaction.amount) {
                throw new Error('Not enough balance');
            }
        }

        this.pendingTransactions.push(transaction);
    }

    // 获取地址余额
    getBalance(address) {
        let balance = 0;

        for (const block of this.chain) {
            for (const trans of block.transactions) {
                if (trans.fromAddress === address) {
                    balance -= trans.amount;
                }

                if (trans.toAddress === address) {
                    balance += trans.amount;
                }
            }
        }

        return balance;
    }

    // 获取地址的所有交易
    getAllTransactionsForWallet(address) {
        const txs = [];

        for (const block of this.chain) {
            for (const tx of block.transactions) {
                if (tx.fromAddress === address || tx.toAddress === address) {
                    txs.push(tx);
                }
            }
        }

        return txs;
    }

    // 验证区块链
    // 在 blockchain.js 中修改 isChainValid 方法
// 找到 isChainValid() 方法并替换为以下代码：

    isChainValid() {
        // 检查创世区块的基本属性而不是完全匹配JSON字符串
        const genesisBlock = this.chain[0];
        if (genesisBlock.previousHash !== "0" ||
            genesisBlock.transactions.length !== 0) {
            console.log('创世区块验证失败');
            return false;
        }

        // 验证链中的每个区块
        for (let i = 1; i < this.chain.length; i++) {
            const currentBlock = this.chain[i];
            const previousBlock = this.chain[i - 1];

            // 验证区块中的交易
            if (!currentBlock.hasValidTransactions()) {
                console.log(`区块 ${i} 的交易验证失败`);
                return false;
            }

            // 验证区块哈希
            if (currentBlock.hash !== currentBlock.calculateHash()) {
                console.log(`区块 ${i} 的哈希验证失败`);
                return false;
            }

            // 验证链接
            if (currentBlock.previousHash !== previousBlock.hash) {
                console.log(`区块 ${i} 的链接验证失败`);
                return false;
            }
        }

        return true;
    }

    // 创建用户
    createUser(username) {
        const key = ec.genKeyPair();
        const publicKey = key.getPublic('hex');
        const privateKey = key.getPrivate('hex');

        const user = {
            username,
            publicKey,
            privateKey,
            address: publicKey, // 使用公钥作为地址
            balance: 0,
            createdAt: Date.now()
        };

        this.users.set(publicKey, user);
        return user;
    }

    // 获取用户
    getUser(address) {
        return this.users.get(address);
    }

    // 获取所有用户
    getAllUsers() {
        return Array.from(this.users.values()).map(user => ({
            username: user.username,
            address: user.address,
            balance: this.getBalance(user.address),
            createdAt: user.createdAt
        }));
    }

    // 获取区块链统计信息
    getStats() {
        return {
            blockCount: this.chain.length,
            difficulty: this.difficulty,
            pendingTransactions: this.pendingTransactions.length,
            miningReward: this.miningReward,
            totalUsers: this.users.size,
            isValid: this.isChainValid()
        };
    }

    // 根据高度获取区块
    getBlockByHeight(height) {
        if (height < 0 || height >= this.chain.length) {
            return null;
        }
        return this.chain[height];
    }

    // 根据哈希获取区块
    getBlockByHash(hash) {
        return this.chain.find(block => block.hash === hash);
    }
}

module.exports = { Blockchain, Transaction, Block, ec };