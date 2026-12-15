const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(__dirname));

app.get('/api/status', (req, res) => {
    res.json({
        name: 'SASKE BOT',
        status: 'Dashboard Online',
        version: '1.0.0'
    });
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'dashboard.html'));
});

app.listen(PORT, '0.0.0.0', () => {
    console.log('👑 SASKE BOT Dashboard running!');
    console.log(`http://localhost:${PORT}`);
});
