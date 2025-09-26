# SSL/HTTPS Setup Guide for evo.tr

This guide will help you set up HTTPS for your AI School project running on evo.tr domain.

## Prerequisites

- Domain: evo.tr
- Server with root access
- PM2 installed and configured

## SSL Certificate Setup

### Option 1: Let's Encrypt (Recommended - Free)

1. **Install Certbot:**
   ```bash
   sudo apt update
   sudo apt install certbot
   ```

2. **Obtain SSL Certificate:**
   ```bash
   sudo certbot certonly --standalone -d evo.tr -d www.evo.tr
   ```

3. **Verify Certificate Files:**
   ```bash
   sudo ls -la /etc/letsencrypt/live/evo.tr/
   ```

4. **Create Symbolic Links (if needed):**
   ```bash
   sudo ln -sf /etc/letsencrypt/live/evo.tr/privkey.pem /etc/ssl/private/evo.tr.key
   sudo ln -sf /etc/letsencrypt/live/evo.tr/fullchain.pem /etc/ssl/certs/evo.tr.crt
   sudo ln -sf /etc/letsencrypt/live/evo.tr/chain.pem /etc/ssl/certs/evo.tr.ca-bundle
   ```

5. **Set Proper Permissions:**
   ```bash
   sudo chmod 600 /etc/ssl/private/evo.tr.key
   sudo chmod 644 /etc/ssl/certs/evo.tr.crt
   sudo chmod 644 /etc/ssl/certs/evo.tr.ca-bundle
   ```

### Option 2: Commercial SSL Certificate

If you have a commercial SSL certificate:

1. **Place certificate files:**
   - Private key: `/etc/ssl/private/evo.tr.key`
   - Certificate: `/etc/ssl/certs/evo.tr.crt`
   - CA bundle: `/etc/ssl/certs/evo.tr.ca-bundle`

2. **Set proper permissions:**
   ```bash
   sudo chmod 600 /etc/ssl/private/evo.tr.key
   sudo chmod 644 /etc/ssl/certs/evo.tr.crt
   sudo chmod 644 /etc/ssl/certs/evo.tr.ca-bundle
   ```

## Auto-renewal Setup (Let's Encrypt)

1. **Create renewal script:**
   ```bash
   sudo nano /etc/cron.d/certbot-renewal
   ```

2. **Add cron job:**
   ```
   0 12 * * * root certbot renew --quiet --post-hook "systemctl reload nginx"
   ```

## Environment Configuration

1. **Create production .env file:**
   ```bash
   cp /root/AISchool_N8N_v1/backend/env.example /root/AISchool_N8N_v1/backend/.env
   ```

2. **Update .env for production:**
   ```bash
   nano /root/AISchool_N8N_v1/backend/.env
   ```
   
   Set:
   ```
   NODE_ENV=production
   SSL_KEY_PATH=/etc/ssl/private/evo.tr.key
   SSL_CERT_PATH=/etc/ssl/certs/evo.tr.crt
   SSL_CA_PATH=/etc/ssl/certs/evo.tr.ca-bundle
   ```

## Deploy with HTTPS

1. **Stop current services:**
   ```bash
   pm2 stop all
   ```

2. **Start with production configuration:**
   ```bash
   pm2 start ecosystem.backend.config.js --env production
   pm2 start ecosystem.frontend.config.js --env production
   ```

3. **Check status:**
   ```bash
   pm2 status
   pm2 logs
   ```

## Verification

1. **Test HTTPS endpoints:**
   ```bash
   curl -I https://evo.tr/api/health
   ```

2. **Check SSL certificate:**
   ```bash
   openssl s_client -connect evo.tr:443 -servername evo.tr
   ```

3. **Browser test:**
   - Visit: https://evo.tr
   - Check for green lock icon
   - Verify no mixed content warnings

## Troubleshooting

### Common Issues:

1. **Permission denied on SSL files:**
   ```bash
   sudo chown root:root /etc/ssl/private/evo.tr.key
   sudo chmod 600 /etc/ssl/private/evo.tr.key
   ```

2. **Certificate not found:**
   - Verify file paths in .env
   - Check certificate file permissions
   - Ensure certificate is valid and not expired

3. **Port conflicts:**
   - Ensure ports 80 and 443 are available
   - Check if nginx/apache is running on these ports

4. **CORS issues:**
   - Verify CORS configuration in server.js
   - Check that HTTPS URLs are properly configured

### Logs to Check:

```bash
# PM2 logs
pm2 logs ai-school-backend
pm2 logs ai-school-frontend

# System logs
sudo journalctl -u nginx
sudo tail -f /var/log/letsencrypt/letsencrypt.log
```

## Security Notes

1. **Firewall Configuration:**
   ```bash
   sudo ufw allow 80
   sudo ufw allow 443
   sudo ufw enable
   ```

2. **HTTP to HTTPS Redirect:**
   Consider setting up nginx as a reverse proxy to handle HTTP to HTTPS redirects.

3. **HSTS Headers:**
   The application already includes security headers via helmet middleware.

## Testing Commands

```bash
# Test SSL certificate
openssl x509 -in /etc/ssl/certs/evo.tr.crt -text -noout

# Test HTTPS endpoint
curl -v https://evo.tr/api/health

# Check certificate expiration
openssl x509 -in /etc/ssl/certs/evo.tr.crt -noout -dates
```

## Next Steps

After successful HTTPS setup:

1. Update any hardcoded HTTP URLs in your application
2. Update external service configurations to use HTTPS
3. Test all functionality with HTTPS
4. Set up monitoring for certificate expiration
5. Consider implementing HTTP to HTTPS redirects

