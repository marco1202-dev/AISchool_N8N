module.exports = {
  apps: [{
    name: 'ai-school-frontend',
    script: 'npm',
    args: 'run dev',
    cwd: '/root/AISchool_N8N_v1/frontend',
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'development',
      PORT: 3000
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 3000,
      SSL_KEY_PATH: '/etc/ssl/private/evo.tr.key',
      SSL_CERT_PATH: '/etc/ssl/certs/evo.tr.crt'
    },
    error_file: '/var/log/ai-school/frontend-err.log',
    out_file: '/var/log/ai-school/frontend-out.log',
    log_file: '/var/log/ai-school/frontend-combined.log',
    time: true,
    max_memory_restart: '512M',
    watch: false,
    ignore_watch: ['node_modules', 'dist', 'logs'],
    restart_delay: 4000,
    max_restarts: 10,
    min_uptime: '10s'
  }]
};
