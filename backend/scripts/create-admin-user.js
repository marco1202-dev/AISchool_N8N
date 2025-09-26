const bcrypt = require('bcryptjs');
const { supabaseAdmin } = require('../config/database');
const { logger } = require('../utils/logger');

async function createAdminUser() {
  try {
    const adminCredentials = {
      email: 'admin@eyuboglu.com',
      username: 'admin7752',
      password: 'd32cabd8eBAdcd',
      first_name: 'Admin',
      last_name: 'User',
      role: 'administrator',
      phone: '+90 555 000 0000'
    };

    // Check if admin user already exists
    const { data: existingAdmin } = await supabaseAdmin
      .from('users')
      .select('id, email, username')
      .or(`email.eq.${adminCredentials.email},username.eq.${adminCredentials.username}`)
      .single();

    if (existingAdmin) {
      logger.info('Admin user already exists:', {
        id: existingAdmin.id,
        email: existingAdmin.email,
        username: existingAdmin.username
      });
      return;
    }

    // Hash password
    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
    const password_hash = await bcrypt.hash(adminCredentials.password, saltRounds);

    // Create admin user
    const { data: newAdmin, error } = await supabaseAdmin
      .from('users')
      .insert({
        email: adminCredentials.email,
        username: adminCredentials.username,
        user_password: password_hash,
        name: adminCredentials.first_name,
        surname: adminCredentials.last_name,
        phone: adminCredentials.phone,
        profile: adminCredentials.role,
        is_active: true,
        is_verified: true,
        created_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) {
      logger.error('Failed to create admin user:', error);
      throw error;
    }

    logger.info('Admin user created successfully:', {
      id: newAdmin.id,
      email: newAdmin.email,
      username: newAdmin.username,
      role: newAdmin.profile
    });

    console.log('✅ Admin user created successfully!');
    console.log('📧 Email:', adminCredentials.email);
    console.log('👤 Username:', adminCredentials.username);
    console.log('🔑 Password:', adminCredentials.password);
    console.log('🎭 Role:', adminCredentials.role);

  } catch (error) {
    logger.error('Error creating admin user:', error);
    console.error('❌ Failed to create admin user:', error.message);
    process.exit(1);
  }
}

// Run the script
if (require.main === module) {
  createAdminUser()
    .then(() => {
      console.log('🎉 Admin user setup completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Admin user setup failed:', error);
      process.exit(1);
    });
}

module.exports = { createAdminUser };
