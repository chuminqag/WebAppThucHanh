const express = require('express');
const sql = require('mssql');
const app = express();
const port = 3000;

app.use(express.urlencoded({ extended: true }));

const config = {
    user: 'sa',
    password: '10052005',
    server: 'localhost',
    database: 'ComputerManagement',
    options: {
        encrypt: true,
        trustServerCertificate: true
    },
    port: 1433
};

function renderTable(data) {
    if (!Array.isArray(data) || data.length === 0) return '<div class="empty-state"><i>Không có dữ liệu trả về.</i></div>';
    
    const cols = Object.keys(data[0]);
    let html = '<div class="table-container"><table>';
    
    // Header
    html += '<thead><tr>' + cols.map(col => `<th>${col}</th>`).join('') + '</tr></thead>';
    
    // Body
    html += '<tbody>' + data.map(row => '<tr>' + cols.map(col => `<td>${row[col] !== null ? row[col] : '<i>NULL</i>'}</td>`).join('') + '</tr>').join('') + '</tbody>';
    
    html += '</table></div>';
    return html;
}

function renderPage(query = '', result = '', error = '') {
    return `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>SQL Workspace</title>
        <style>
            :root {
                --bg-body: #f9fafb;
                --bg-surface: #ffffff;
                --border-color: #e5e7eb;
                --text-main: #111827;
                --text-muted: #6b7280;
                --primary: #0f172a;
                --primary-hover: #334155;
                --error-bg: #fef2f2;
                --error-text: #991b1b;
                --error-border: #fca5a5;
                --radius: 8px;
            }

            * { box-sizing: border-box; }

            body { 
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; 
                background: var(--bg-body); 
                color: var(--text-main); 
                margin: 0; 
                padding: 0; 
                height: 100vh;
                display: flex;
                flex-direction: column;
            }

            .navbar {
                background: var(--bg-surface);
                padding: 12px 24px;
                border-bottom: 1px solid var(--border-color);
                font-weight: 600;
                font-size: 16px;
                display: flex;
                align-items: center;
                gap: 8px;
            }

            .navbar svg { width: 20px; height: 20px; color: var(--text-muted); }

            .container { 
                display: flex; 
                flex: 1; 
                overflow: hidden; 
            }

            .left, .right { 
                flex: 1; 
                display: flex;
                flex-direction: column;
                overflow: hidden;
            }

            .left { 
                background: var(--bg-surface); 
                border-right: 1px solid var(--border-color); 
            }

            .section-header {
                padding: 12px 20px;
                background: #fdfdfd;
                border-bottom: 1px solid var(--border-color);
                font-size: 13px;
                font-weight: 600;
                color: var(--text-muted);
                text-transform: uppercase;
                letter-spacing: 0.05em;
            }

            form { 
                display: flex; 
                flex-direction: column; 
                flex: 1; 
                margin: 0;
            }

            textarea { 
                flex: 1;
                width: 100%; 
                padding: 20px; 
                font-family: "ui-monospace", "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
                font-size: 14px; 
                border: none; 
                resize: none; 
                outline: none;
                background: transparent;
                color: var(--text-main);
                line-height: 1.6;
            }

            .btns { 
                padding: 16px 20px; 
                border-top: 1px solid var(--border-color);
                display: flex;
                gap: 12px;
                background: var(--bg-surface);
            }

            button { 
                background: var(--bg-surface); 
                color: var(--text-main); 
                border: 1px solid var(--border-color); 
                padding: 8px 16px; 
                border-radius: var(--radius); 
                font-size: 14px; 
                font-weight: 500;
                cursor: pointer; 
                transition: all 0.2s ease; 
            }

            button:hover { background: var(--bg-body); }

            button.primary {
                background: var(--primary);
                color: white;
                border-color: var(--primary);
            }

            button.primary:hover { background: var(--primary-hover); }

            .right { 
                background: var(--bg-body); 
            }

            .result-content {
                padding: 24px;
                overflow: auto;
                flex: 1;
            }

            .error { 
                background: var(--error-bg); 
                color: var(--error-text);
                border: 1px solid var(--error-border);
                border-radius: var(--radius); 
                padding: 16px; 
                margin-bottom: 20px;
                font-size: 14px;
                line-height: 1.5;
            }
            
            .error pre { margin: 8px 0 0 0; white-space: pre-wrap; font-family: inherit; }

            .table-container {
                background: var(--bg-surface);
                border: 1px solid var(--border-color);
                border-radius: var(--radius);
                overflow: auto;
                box-shadow: 0 1px 2px rgba(0,0,0,0.03);
            }

            table { 
                width: 100%; 
                border-collapse: collapse; 
                text-align: left; 
                font-size: 14px;
            }

            th, td { 
                padding: 12px 16px; 
                border-bottom: 1px solid var(--border-color); 
                white-space: nowrap;
            }

            th { 
                background: #f8fafc; 
                font-weight: 600; 
                color: var(--text-muted); 
                position: sticky;
                top: 0;
            }

            tr:last-child td { border-bottom: none; }
            tbody tr:hover { background: #f8fafc; }
            
            .empty-state {
                color: var(--text-muted);
                font-size: 14px;
            }

            @media (max-width: 900px) {
                .container { flex-direction: column; overflow: auto; }
                .left { border-right: none; border-bottom: 1px solid var(--border-color); flex: none; height: 50vh; }
                .right { overflow: visible; }
            }
        </style>
    </head>
    <body>
        <div class="navbar">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4"></path></svg>
            SQL Workspace
        </div>
        <div class="container">
            <div class="left">
                <div class="section-header">Editor</div>
                <form method="POST" action="/query">
                    <textarea name="query" placeholder="SELECT * FROM TableName..." spellcheck="false">${query || ''}</textarea>
                    <div class="btns">
                        <button type="submit" class="primary">Run Query</button>
                        <button type="button" onclick="document.querySelector('textarea').value=''">Clear</button>
                    </div>
                </form>
            </div>
            <div class="right">
                <div class="section-header">Results</div>
                <div class="result-content">
                    ${error ? `<div class="error"><b>Lỗi Thực Thi:</b><pre>${error}</pre></div>` : ''}
                    ${result}
                </div>
            </div>
        </div>
    </body>
    </html>
    `;
}

app.get('/', (req, res) => {
    res.send(renderPage());
});

app.post('/query', async (req, res) => {
    const userQuery = req.body.query;
    if (!userQuery) {
        return res.send(renderPage('', '', 'Vui lòng nhập câu lệnh SQL.'));
    }
    try {
        let pool = await sql.connect(config);
        let result = await pool.request().query(userQuery);
        res.send(renderPage(userQuery, renderTable(result.recordset), ''));
    } catch (err) {
        res.send(renderPage(userQuery, '', err));
    } finally {
        sql.close();
    }
});

app.listen(port, () => {
    console.log(`Web app lắng nghe tại http://localhost:${port}`);
});