require('dotenv').config();
const axios = require('axios');
const https = require('https');
const http = require('http');

console.log('🔍 N8N Integration Diagnosis');
console.log('============================\n');

async function diagnoseN8NIntegration() {
  // 1. Check Environment Variables
  console.log('1. Checking Environment Variables:');
  console.log('==================================');

  const requiredEnvVars = [
    'N8N_WEBHOOK_URL',
    'N8N_API_KEY',
    'SUPABASE_URL',
    'SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'JWT_SECRET'
  ];

  const missingVars = [];
  const presentVars = [];

  requiredEnvVars.forEach(varName => {
    if (process.env[varName] && process.env[varName] !== `your_${varName.toLowerCase()}_here`) {
      presentVars.push(varName);
      console.log(`✅ ${varName}: ${process.env[varName].substring(0, 20)}...`);
    } else {
      missingVars.push(varName);
      console.log(`❌ ${varName}: Missing or not configured`);
    }
  });

  if (missingVars.length > 0) {
    console.log('\n⚠️  Missing Environment Variables:');
    missingVars.forEach(varName => {
      console.log(`   - ${varName}`);
    });
  }

  // 2. Test N8N Webhook Connectivity
  console.log('\n2. Testing N8N Webhook Connectivity:');
  console.log('=====================================');

  if (process.env.N8N_WEBHOOK_URL) {
    console.log(`Testing URL: ${process.env.N8N_WEBHOOK_URL}`);

    // Create HTTPS agent with relaxed SSL settings for testing
    const httpsAgent = new https.Agent({
      rejectUnauthorized: false, // Only for testing - not recommended for production
      secureProtocol: 'TLSv1_2_method',
      ciphers: 'HIGH:!aNULL:!eNULL:!EXPORT:!DES:!RC4:!MD5:!PSK:!SRP:!CAMELLIA'
    });

    try {
      // Test basic connectivity with SSL configuration
      const response = await axios.get(process.env.N8N_WEBHOOK_URL, {
        timeout: 10000,
        httpsAgent: httpsAgent,
        validateStatus: function (status) {
          return status < 500;
        }
      });

      console.log(`✅ Webhook is accessible (Status: ${response.status})`);

      if (response.status === 404) {
        console.log('⚠️  Webhook not registered - workflow needs to be activated');
        console.log('   Solution: Go to N8N interface and activate the workflow');
      }

    } catch (error) {
      console.log(`❌ Webhook connectivity failed: ${error.message}`);
      
      // Try HTTP fallback if HTTPS fails
      if (process.env.N8N_WEBHOOK_URL.startsWith('https://')) {
        console.log('\n🔄 Trying HTTP fallback...');
        const httpUrl = process.env.N8N_WEBHOOK_URL.replace('https://', 'http://');
        console.log(`Testing HTTP URL: ${httpUrl}`);
        
        try {
          const httpResponse = await axios.get(httpUrl, {
            timeout: 10000,
            validateStatus: function (status) {
              return status < 500;
            }
          });
          console.log(`✅ HTTP fallback successful (Status: ${httpResponse.status})`);
          console.log('⚠️  N8N server is running on HTTP instead of HTTPS');
        } catch (httpError) {
          console.log(`❌ HTTP fallback also failed: ${httpError.message}`);
        }
      }
    }
  } else {
    console.log('❌ N8N_WEBHOOK_URL not configured');
  }

  // 3. Test N8N Webhook with POST
  console.log('\n3. Testing N8N Webhook with POST:');
  console.log('==================================');

  if (process.env.N8N_WEBHOOK_URL) {
    const testPayload = {
      message: "Diagnostic test message",
      user_id: 1,
      session_id: "diagnostic-test-session",
      message_id: "diagnostic-test-123"
    };

    // Create HTTPS agent with relaxed SSL settings for testing
    const httpsAgent = new https.Agent({
      rejectUnauthorized: false, // Only for testing - not recommended for production
      secureProtocol: 'TLSv1_2_method',
      ciphers: 'HIGH:!aNULL:!eNULL:!EXPORT:!DES:!RC4:!MD5:!PSK:!SRP:!CAMELLIA'
    });

    try {
      const response = await axios.post(process.env.N8N_WEBHOOK_URL, testPayload, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': process.env.N8N_API_KEY ? `Bearer ${process.env.N8N_API_KEY}` : undefined
        },
        httpsAgent: httpsAgent,
        timeout: 30000
      });

      console.log(`✅ POST request successful (Status: ${response.status})`);
      console.log('Response:', JSON.stringify(response.data, null, 2));

    } catch (error) {
      console.log(`❌ POST request failed: ${error.message}`);
      
      // Try HTTP fallback if HTTPS fails
      if (process.env.N8N_WEBHOOK_URL.startsWith('https://')) {
        console.log('\n🔄 Trying HTTP POST fallback...');
        const httpUrl = process.env.N8N_WEBHOOK_URL.replace('https://', 'http://');
        console.log(`Testing HTTP POST URL: ${httpUrl}`);
        
        try {
          const httpResponse = await axios.post(httpUrl, testPayload, {
            headers: {
              'Content-Type': 'application/json',
              'Authorization': process.env.N8N_API_KEY ? `Bearer ${process.env.N8N_API_KEY}` : undefined
            },
            timeout: 30000
          });
          console.log(`✅ HTTP POST fallback successful (Status: ${httpResponse.status})`);
          console.log('Response:', JSON.stringify(httpResponse.data, null, 2));
          console.log('⚠️  N8N server is running on HTTP instead of HTTPS');
        } catch (httpError) {
          console.log(`❌ HTTP POST fallback also failed: ${httpError.message}`);
          if (httpError.response) {
            console.log(`   Status: ${httpError.response.status}`);
            console.log(`   Response: ${JSON.stringify(httpError.response.data, null, 2)}`);
          }
        }
      } else if (error.response) {
        console.log(`   Status: ${error.response.status}`);
        console.log(`   Response: ${JSON.stringify(error.response.data, null, 2)}`);
      }
    }
  }

  // 4. Check Backend Server Configuration
  console.log('\n4. Backend Server Configuration:');
  console.log('=================================');

  console.log(`Port: ${process.env.PORT || 'Not set'}`);
  console.log(`Node Environment: ${process.env.NODE_ENV || 'Not set'}`);
  console.log(`Backend Webhook URL: ${process.env.BACKEND_WEBHOOK_URL || 'Not set'}`);

  // 5. SSL/TLS Diagnostics
  console.log('\n5. SSL/TLS Diagnostics:');
  console.log('========================');
  
  if (process.env.N8N_WEBHOOK_URL && process.env.N8N_WEBHOOK_URL.startsWith('https://')) {
    console.log('🔍 Analyzing SSL/TLS Configuration...');
    
    try {
      const url = new URL(process.env.N8N_WEBHOOK_URL);
      console.log(`Host: ${url.hostname}`);
      console.log(`Port: ${url.port || '443 (default HTTPS)'}`);
      console.log(`Protocol: ${url.protocol}`);
      
      // Test SSL certificate
      const tls = require('tls');
      const socket = tls.connect(443, url.hostname, {
        rejectUnauthorized: false
      }, () => {
        console.log('✅ SSL connection established');
        console.log(`Cipher: ${socket.getCipher().name}`);
        console.log(`Protocol: ${socket.getProtocol()}`);
        socket.end();
      });
      
      socket.on('error', (err) => {
        console.log(`❌ SSL connection failed: ${err.message}`);
        console.log('Possible causes:');
        console.log('   - Server not configured for HTTPS');
        console.log('   - SSL certificate issues');
        console.log('   - Firewall blocking port 443');
        console.log('   - Server running on HTTP instead of HTTPS');
      });
      
    } catch (error) {
      console.log(`❌ URL parsing failed: ${error.message}`);
    }
  }

  // 6. Recommendations
  console.log('\n6. Recommendations:');
  console.log('===================');

  if (missingVars.length > 0) {
    console.log('🔧 Fix Missing Environment Variables:');
    missingVars.forEach(varName => {
      if (varName === 'N8N_API_KEY') {
        console.log(`   - Set ${varName} to a valid N8N API key`);
      } else if (varName === 'JWT_SECRET') {
        console.log(`   - Set ${varName} to a secure random string`);
      } else {
        console.log(`   - Configure ${varName} in your .env file`);
      }
    });
  }

  console.log('\n🔧 SSL/TLS Issues - Quick Fixes:');
  console.log('   1. Try HTTP instead of HTTPS:');
  console.log('      - Change N8N_WEBHOOK_URL from https:// to http://');
  console.log('      - Update your .env file: N8N_WEBHOOK_URL=http://n8n.srv884315.hstgr.cloud/webhook-test/chat');
  console.log('   2. If N8N server supports HTTPS:');
  console.log('      - Check SSL certificate is valid');
  console.log('      - Verify server is listening on port 443');
  console.log('      - Check firewall settings');
  console.log('   3. For development/testing:');
  console.log('      - Use HTTP for now, switch to HTTPS in production');

  console.log('\n🔧 N8N Workflow Setup:');
  console.log('   1. Go to https://n8n.srv884315.hstgr.cloud (or http:// if HTTPS fails)');
  console.log('   2. Open your workflow');
  console.log('   3. Make sure the workflow is ACTIVATED (toggle switch ON)');
  console.log('   4. Check that the webhook path is set to "/webhook-test/chat"');
  console.log('   5. Verify all credentials (Supabase, Google Drive) are configured');

  console.log('\n🔧 Test the Integration:');
  console.log('   1. Start your backend server: npm start');
  console.log('   2. Test with: curl -X POST http://localhost:5000/api/chat/test-n8n');
  console.log('   3. Check the logs for any errors');

  // 6. Generate N8N API Key if needed
  if (process.env.N8N_API_KEY === 'your_n8n_api_key_here') {
    console.log('\n🔑 Generate N8N API Key:');
    console.log('========================');
    console.log('Run: node generate-n8n-key.js');
  }
}

diagnoseN8NIntegration().catch(console.error);
