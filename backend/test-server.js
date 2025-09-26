const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 5002;

app.use(cors());
app.use(express.json());

// Test admin login
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;

  if (username === 'admin7752' && password === 'd32cabd8eBAdcd') {
    res.json({
      success: true,
      token: 'test-token',
      user: {
        id: 'admin-7752',
        email: 'admin@eyuboglu.com',
        username: 'admin7752',
        first_name: 'Admin',
        last_name: 'User',
        role: 'administrator'
      }
    });
  } else {
    res.status(401).json({ success: false, error: 'Invalid credentials' });
  }
});

// Test admin dashboard
app.get('/api/admin/dashboard', (req, res) => {
  res.json({
    success: true,
    data: {
      users: { total: 1, active: 1, by_role: { administrator: 1 }, recent_logins: 1 },
      files: { total: 0, processed: 0, total_size: 0, by_type: {} },
      chats: { total_sessions: 0, active_sessions: 0, recent_sessions: 0 },
      training_data: { total_chunks: 0, completed: 0, pending: 0, processing: 0 },
      recent_activity: [{ action: 'admin_login', created_at: new Date().toISOString() }]
    }
  });
});

// Test admin users
app.get('/api/admin/users', (req, res) => {
  res.json({
    success: true,
    data: {
      users: [{
        id: 'admin-7752',
        email: 'admin@eyuboglu.com',
        username: 'admin7752',
        first_name: 'Admin',
        last_name: 'User',
        role: 'administrator',
        phone: '+90 555 000 0000',
        is_active: true,
        is_verified: true,
        created_at: new Date().toISOString(),
        last_login: new Date().toISOString()
      }],
      pagination: { page: 1, limit: 20, total: 1, pages: 1 }
    }
  });
});

// Test admin logs
app.get('/api/admin/logs', (req, res) => {
  res.json({
    success: true,
    data: {
      logs: [{
        id: 1,
        action: 'admin_login',
        resource_type: 'authentication',
        created_at: new Date().toISOString(),
        users: { email: 'admin@eyuboglu.com', first_name: 'Admin', last_name: 'User' }
      }],
      pagination: { page: 1, limit: 50, total: 1, pages: 1 }
    }
  });
});

app.listen(PORT, () => {
  console.log(`Test server running on port ${PORT}`);
});
