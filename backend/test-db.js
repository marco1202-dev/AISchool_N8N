const { supabaseAdmin } = require('./config/database');

async function testDatabase() {
  try {
    console.log('Testing database connection...');

    // Test basic connection
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('*')
      .limit(1);

    if (error) {
      console.error('Database error:', error);
      return;
    }

    console.log('Database connected successfully!');
    console.log('Sample user data:', data);

    // Test specific fields
    const { data: fields, error: fieldsError } = await supabaseAdmin
      .from('users')
      .select('id, email, username, name, surname, profile, phone, is_active, is_verified, created_at, last_login')
      .limit(1);

    if (fieldsError) {
      console.error('Fields error:', fieldsError);
    } else {
      console.log('Fields test successful:', fields);
    }

  } catch (err) {
    console.error('Test error:', err);
  }
}

testDatabase();
