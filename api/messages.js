const crypto = require('crypto');

module.exports = async (req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader(
        'Access-Control-Allow-Headers',
        'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
    );

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    const token = process.env.GITHUB_TOKEN;
    const repo = process.env.GITHUB_REPO || 'DHRUV7044/machine-communication-test';
    const filePath = 'data/messages.json';

    if (!token) {
        return res.status(500).json({ error: 'GITHUB_TOKEN environment variable is not configured.' });
    }

    const githubApiUrl = `https://api.github.com/repos/${repo}/contents/${filePath}`;

    const headers = {
        'Accept': 'application/vnd.github+json',
        'Authorization': `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'Vercel-Serverless-Function'
    };

    if (req.method === 'GET') {
        try {
            const response = await fetch(githubApiUrl, { headers });
            
            if (response.status === 404) {
                // File does not exist yet; return empty messages list
                return res.status(200).json({ messages: [] });
            }

            if (!response.ok) {
                const errText = await response.text();
                console.error('GitHub API error:', response.status, errText);
                return res.status(500).json({ error: 'Failed to retrieve messages from storage.' });
            }

            const data = await response.json();
            const decodedContent = Buffer.from(data.content, 'base64').toString('utf-8');
            let parsedData;
            try {
                parsedData = JSON.parse(decodedContent);
            } catch (e) {
                // If JSON is malformed, reset to empty
                parsedData = { messages: [] };
            }

            return res.status(200).json(parsedData);
        } catch (error) {
            console.error('Unexpected error:', error);
            return res.status(500).json({ error: 'Internal server error while fetching messages.' });
        }
    } else if (req.method === 'POST') {
        try {
            const { sender, message } = req.body || {};

            if (!sender || typeof sender !== 'string' || sender.trim() === '') {
                return res.status(400).json({ error: 'Invalid or missing "sender" parameter.' });
            }
            if (!message || typeof message !== 'string' || message.trim() === '') {
                return res.status(400).json({ error: 'Invalid or missing "message" parameter.' });
            }

            // Step 1: Fetch current file to get latest sha and content
            const getResponse = await fetch(githubApiUrl, { headers });
            let currentMessages = [];
            let sha = null;

            if (getResponse.status === 200) {
                const getData = await getResponse.json();
                sha = getData.sha;
                const decodedContent = Buffer.from(getData.content, 'base64').toString('utf-8');
                try {
                    const parsed = JSON.parse(decodedContent);
                    if (parsed && Array.isArray(parsed.messages)) {
                        currentMessages = parsed.messages;
                    }
                } catch (e) {
                    console.error('Failed to parse existing content, initializing empty:', e);
                }
            } else if (getResponse.status !== 404) {
                const errText = await getResponse.text();
                console.error('GitHub fetch failed:', getResponse.status, errText);
                return res.status(500).json({ error: 'Failed to fetch current storage data.' });
            }

            // Step 2: Append the new message
            const newMessage = {
                id: crypto.randomUUID(),
                sender: sender.trim(),
                message: message.trim(),
                timestamp: new Date().toISOString()
            };

            currentMessages.push(newMessage);

            // Cap messages at last 100 to prevent infinite growth
            if (currentMessages.length > 100) {
                currentMessages = currentMessages.slice(-100);
            }

            const updatedData = { messages: currentMessages };
            const updatedContentBase64 = Buffer.from(JSON.stringify(updatedData, null, 2), 'utf-8').toString('base64');

            // Step 3: Write back to GitHub
            const putBody = {
                message: `Add message from ${sender.trim()}`,
                content: updatedContentBase64
            };
            if (sha) {
                putBody.sha = sha;
            }

            const putResponse = await fetch(githubApiUrl, {
                method: 'PUT',
                headers: {
                    ...headers,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(putBody)
            });

            if (!putResponse.ok) {
                const errText = await putResponse.text();
                console.error('GitHub write failed:', putResponse.status, errText);
                return res.status(500).json({ error: 'Failed to save the new message to storage.' });
            }

            return res.status(201).json(newMessage);
        } catch (error) {
            console.error('Unexpected error:', error);
            return res.status(500).json({ error: 'Internal server error while saving message.' });
        }
    } else {
        res.setHeader('Allow', ['GET', 'POST']);
        return res.status(405).json({ error: `Method ${req.method} not allowed.` });
    }
};
