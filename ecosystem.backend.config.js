module.exports = {
  apps: [{
    name: 'ai-school-backend',
    script: 'server.js',
    cwd: '/root/AISchool_N8N_v1/backend',
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'development',
      PORT: 5000,
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 5000,
      SSL_KEY_PATH: '/etc/ssl/private/evo.tr.key',
      SSL_CERT_PATH: '/etc/ssl/certs/evo.tr.crt',
      SSL_CA_PATH: '/etc/ssl/certs/evo.tr.ca-bundle',
      N8N_WEBHOOK_URL: 'https://evo.tr/webhook/chat'
    },
    error_file: '/var/log/ai-school/backend-err.log',
    out_file: '/var/log/ai-school/backend-out.log',
    log_file: '/var/log/ai-school/backend-combined.log',
    time: true,
    max_memory_restart: '1G',
    node_args: '--max-old-space-size=1024',
    watch: false,
    ignore_watch: ['node_modules', 'logs'],
    restart_delay: 4000,
    max_restarts: 10,
    min_uptime: '10s'
  }]
};
