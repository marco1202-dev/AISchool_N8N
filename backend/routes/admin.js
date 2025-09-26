const express = require('express');
const { supabaseAdmin } = require('../config/database');
const { authenticateToken, adminOnly } = require('../middleware/auth');
const { validateUserRegistration, validateId } = require('../middleware/validation');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { logger } = require('../utils/logger');

const router = express.Router();

// All admin routes require admin authentication
router.use(authenticateToken);
router.use(adminOnly);

// @desc    Get system dashboard statistics
// @route   GET /api/admin/dashboard
// @access  Private/Admin
router.get('/dashboard', asyncHandler(async (req, res) => {
  try {
    // Check if database is available
    if (!supabaseAdmin) {
      // Return mock data when database is not available
      res.json({
        success: true,
        data: {
          users: {
            total: 1,
            active: 1,
            by_role: { administrator: 1 },
            recent_logins: 1
          },
          files: {
            total: 0,
            processed: 0,
            total_size: 0,
            by_type: {}
          },
          chats: {
            total_sessions: 0,
            active_sessions: 0,
            recent_sessions: 0
          },
          training_data: {
            total_chunks: 0,
            completed: 0,
            pending: 0,
            processing: 0
          },
          recent_activity: [
            {
              action: 'admin_login',
              created_at: new Date().toISOString(),
              details: { login_method: 'admin_credentials' }
            }
          ]
        }
      });
      return;
    }

    // Get user statistics
    const { data: userStats } = await supabaseAdmin
      .from('users')
      .select('role, is_active, created_at, last_login');

    // Get file statistics
    const { data: fileStats } = await supabaseAdmin
      .from('user_files')
      .select('file_type, is_processed, file_size, created_at');

    // Get chat statistics
    const { data: chatStats } = await supabaseAdmin
      .from('chat_sessions')
      .select('created_at, is_active');

    // Get training data statistics
    const { data: trainingStats } = await supabaseAdmin
      .from('training_data')
      .select('training_status, created_at');

    // Get recent system logs
    const { data: recentLogs } = await supabaseAdmin
      .from('system_logs')
      .select('action, created_at, user_id, details')
      .order('created_at', { ascending: false })
      .limit(10);

    // Calculate statistics
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const userStatsCalculated = {
      total: userStats?.length || 0,
      active: userStats?.filter(u => u.is_active).length || 0,
      by_role: userStats?.reduce((acc, u) => {
        acc[u.role] = (acc[u.role] || 0) + 1;
        return acc;
      }, {}) || {},
      recent_logins: userStats?.filter(u =>
        u.last_login && new Date(u.last_login) > thirtyDaysAgo
      ).length || 0
    };

    const fileStatsCalculated = {
      total: fileStats?.length || 0,
      processed: fileStats?.filter(f => f.is_processed).length || 0,
      total_size: fileStats?.reduce((sum, f) => sum + (f.file_size || 0), 0) || 0,
      by_type: fileStats?.reduce((acc, f) => {
        acc[f.file_type] = (acc[f.file_type] || 0) + 1;
        return acc;
      }, {}) || {}
    };

    const chatStatsCalculated = {
      total_sessions: chatStats?.length || 0,
      active_sessions: chatStats?.filter(c => c.is_active).length || 0,
      recent_sessions: chatStats?.filter(c =>
        new Date(c.created_at) > thirtyDaysAgo
      ).length || 0
    };

    const trainingStatsCalculated = {
      total_chunks: trainingStats?.length || 0,
      completed: trainingStats?.filter(t => t.training_status === 'completed').length || 0,
      pending: trainingStats?.filter(t => t.training_status === 'pending').length || 0,
      processing: trainingStats?.filter(t => t.training_status === 'processing').length || 0
    };

    res.json({
      success: true,
      data: {
        users: userStatsCalculated,
        files: fileStatsCalculated,
        chats: chatStatsCalculated,
        training_data: trainingStatsCalculated,
        recent_activity: recentLogs || []
      }
    });

  } catch (error) {
    logger.error('Dashboard stats error:', error);
    throw new AppError('Failed to fetch dashboard statistics', 500, 'DASHBOARD_STATS_FAILED');
  }
}));

// @desc    Create new user (Admin only)
// @route   POST /api/admin/users
// @access  Private/Admin
router.post('/users', validateUserRegistration, asyncHandler(async (req, res) => {
  const {
    email,
    username,
    first_name,
    last_name,
    password,
    tc_id_no,
    schoolid,
    school_name,
    google_drive_link,
    profile,
    is_active = true,
    is_verified = false
  } = req.body;

  // Check if database is available
  if (!supabaseAdmin) {
    // Return mock response when database is not available
    res.status(201).json({
      success: true,
      message: 'User created successfully (mock)',
      user: {
        id: `user-${Date.now()}`,
        email,
        username,
        first_name,
        last_name,
        profile,
        tc_id_no,
        schoolid,
        school_name,
        google_drive_link,
        is_active,
        is_verified
      }
    });
    return;
  }

  // Check if user already exists
  const { data: existingUser } = await supabaseAdmin
    .from('users')
    .select('id')
    .or(`email.eq.${email},username.eq.${username}`)
    .single();

  if (existingUser) {
    throw new AppError('User already exists with this email or username', 400, 'USER_EXISTS');
  }

  // Hash password
  const bcrypt = require('bcryptjs');
  const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
  const password_hash = await bcrypt.hash(password, saltRounds);

  // Create user
  const { data: newUser, error } = await supabaseAdmin
    .from('users')
    .insert({
      email,
      username,
      user_password: password_hash, // Note: using user_password field as per existing schema
      name: first_name,
      surname: last_name,
      profile,
      tc_id_no: tc_id_no || '',
      schoolid: schoolid || 'default',
      school_name: school_name || '',
      is_active,
      is_verified,
      created_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) {
    logger.error('Admin user creation error:', error);
    throw new AppError('Failed to create user', 500, 'USER_CREATION_FAILED');
  }

  // Log user creation
  await supabaseAdmin
    .from('system_logs')
    .insert({
      user_id: req.user.id,
      action: 'admin_user_created',
      resource_type: 'user',
      resource_id: newUser.id,
      details: {
        role: profile,
        created_user_email: email,
        created_by: req.user.email
      },
      ip_address: req.ip
    });

  logger.info(`User created by admin: ${email} by ${req.user.email}`);

  res.status(201).json({
    success: true,
    message: 'User created successfully',
    user: {
      id: newUser.id,
      email: newUser.email,
      username: newUser.username,
      first_name: newUser.name,
      last_name: newUser.surname,
      role: newUser.profile,
      is_active: newUser.is_active,
      is_verified: newUser.is_verified
    }
  });
}));

// @desc    Get all users with pagination and filtering
// @route   GET /api/admin/users
// @access  Private/Admin
router.get('/users', asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    role,
    is_active,
    search,
    sort_by = 'created_at',
    sort_order = 'desc'
  } = req.query;

  const offset = (page - 1) * limit;

  // Check if database is available
  if (!supabaseAdmin) {
    // Return mock data when database is not available
    const mockUsers = [
      {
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
        last_login: new Date().toISOString(),
        google_drive_folder_id: null
      }
    ];

    res.json({
      success: true,
      data: {
        users: mockUsers,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: 1,
          pages: 1
        }
      }
    });
    return;
  }

  try {

    let query = supabaseAdmin
      .from('users')
      .select(`
            id, email, username, name, surname, profile,
            tc_id_no, schoolid, school_name,
            is_active, is_verified, created_at, last_login
        `, { count: 'exact' });

    // Apply filters
    if (role) {
      query = query.eq('profile', role);
    }

    if (is_active !== undefined) {
      query = query.eq('is_active', is_active === 'true');
    }

    if (search) {
      query = query.or(`name.ilike.%${search}%,surname.ilike.%${search}%,email.ilike.%${search}%`);
    }

    // Apply sorting
    query = query.order(sort_by, { ascending: sort_order === 'asc' });

    const { data: users, error, count } = await query.range(offset, offset + limit - 1);

    if (error) {
      logger.error('Users fetch error:', error);
      throw new AppError('Failed to fetch users', 500, 'USERS_FETCH_FAILED');
    }

    // Map database fields to frontend field names
    const mappedUsers = (users || []).map(user => ({
      id: user.id,
      email: user.email,
      username: user.username,
      first_name: user.name,
      last_name: user.surname,
      profile: user.profile,
      tc_id_no: user.tc_id_no || '',
      schoolid: user.schoolid || '',
      school_name: user.school_name || '',
      google_drive_link: '', // Default value since column doesn't exist
      is_active: user.is_active,
      is_verified: user.is_verified,
      created_at: user.created_at,
      last_login: user.last_login
    }));

    res.json({
      success: true,
      data: {
        users: mappedUsers,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: count,
          pages: Math.ceil(count / limit)
        }
      }
    });

  } catch (error) {
    logger.error('Users fetch error:', error);
    throw new AppError('Failed to fetch users', 500, 'USERS_FETCH_FAILED');
  }
}));

// @desc    Get user details with related data
// @route   GET /api/admin/users/:userId
// @access  Private/Admin
router.get('/users/:userId', validateId, asyncHandler(async (req, res) => {
  const { userId } = req.params;

  // Get user with related data
  const { data: user, error: userError } = await supabaseAdmin
    .from('users')
    .select(`
            *,
            user_files(count),
            chat_sessions(count),
            training_data(count)
        `)
    .eq('id', userId)
    .single();

  if (userError || !user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  // Get user relationships
  const { data: relationships } = await supabaseAdmin
    .from('user_relationships')
    .select(`
            relationship_type, is_active,
            parent:parent_user_id(first_name, last_name, email, role),
            child:child_user_id(first_name, last_name, email, role)
        `)
    .or(`parent_user_id.eq.${userId},child_user_id.eq.${userId}`);

  // Get recent activity
  const { data: recentActivity } = await supabaseAdmin
    .from('system_logs')
    .select('action, created_at, details')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(10);

  res.json({
    success: true,
    data: {
      user,
      relationships: relationships || [],
      recent_activity: recentActivity || []
    }
  });
}));

// @desc    Update user (admin can update any user)
// @route   PUT /api/admin/users/:userId
// @access  Private/Admin
router.put('/users/:userId', validateId, asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const allowedFields = [
    'first_name', 'last_name', 'tc_id_no', 'schoolid', 'school_name',
    'google_drive_link', 'profile', 'is_active', 'is_verified'
  ];

  // Check if database is available
  if (!supabaseAdmin) {
    // Return mock response when database is not available
    res.json({
      success: true,
      message: 'User updated successfully (mock)',
      user: {
        id: userId,
        ...req.body
      }
    });
    return;
  }

  const updates = {};
  allowedFields.forEach(field => {
    if (req.body[field] !== undefined) {
      // Map frontend field names to database field names
      if (field === 'first_name') updates.name = req.body[field];
      else if (field === 'last_name') updates.surname = req.body[field];
      else if (field === 'role') updates.profile = req.body[field];
      else updates[field] = req.body[field];
    }
  });

  if (Object.keys(updates).length === 0) {
    throw new AppError('No valid fields to update', 400, 'NO_UPDATES');
  }

  const { data: updatedUser, error } = await supabaseAdmin
    .from('users')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }
    logger.error('Admin user update error:', error);
    throw new AppError('Failed to update user', 500, 'UPDATE_FAILED');
  }

  // Log admin action
  await supabaseAdmin
    .from('system_logs')
    .insert({
      user_id: req.user.id,
      action: 'admin_user_updated',
      resource_type: 'user',
      resource_id: userId,
      details: {
        updated_fields: Object.keys(updates),
        updated_user_email: updatedUser.email
      },
      ip_address: req.ip
    });

  logger.info(`User ${updatedUser.email} updated by admin: ${req.user.email}`);

  res.json({
    success: true,
    message: 'User updated successfully',
    user: {
      id: updatedUser.id,
      email: updatedUser.email,
      username: updatedUser.username,
      first_name: updatedUser.name,
      last_name: updatedUser.surname,
      role: updatedUser.profile,
      phone: updatedUser.phone,
      is_active: updatedUser.is_active,
      is_verified: updatedUser.is_verified
    }
  });
}));

// @desc    Delete/Deactivate user
// @route   DELETE /api/admin/users/:userId
// @access  Private/Admin
router.delete('/users/:userId', validateId, asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { hard_delete = false } = req.query;

  // Prevent admin from deleting themselves
  if (userId === req.user.id) {
    throw new AppError('Cannot delete your own account', 400, 'CANNOT_DELETE_SELF');
  }

  // Check if database is available
  if (!supabaseAdmin) {
    // Return mock response when database is not available
    res.json({
      success: true,
      message: 'User deleted successfully (mock)'
    });
    return;
  }

  if (hard_delete === 'true') {
    // Hard delete (remove from database)
    const { error } = await supabaseAdmin
      .from('users')
      .delete()
      .eq('id', userId);

    if (error) {
      logger.error('User hard delete error:', error);
      throw new AppError('Failed to delete user', 500, 'DELETE_FAILED');
    }

    await supabaseAdmin
      .from('system_logs')
      .insert({
        user_id: req.user.id,
        action: 'admin_user_hard_deleted',
        resource_type: 'user',
        resource_id: userId,
        details: { deletion_type: 'hard_delete' },
        ip_address: req.ip
      });

    logger.warn(`User hard deleted by admin: ${req.user.email}`);

    res.json({
      success: true,
      message: 'User permanently deleted'
    });
  } else {
    // Soft delete (deactivate)
    const { data: deactivatedUser, error } = await supabaseAdmin
      .from('users')
      .update({ is_active: false })
      .eq('id', userId)
      .select('email')
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        throw new AppError('User not found', 404, 'USER_NOT_FOUND');
      }
      logger.error('User deactivation error:', error);
      throw new AppError('Failed to deactivate user', 500, 'DEACTIVATION_FAILED');
    }

    await supabaseAdmin
      .from('system_logs')
      .insert({
        user_id: req.user.id,
        action: 'admin_user_deactivated',
        resource_type: 'user',
        resource_id: userId,
        details: {
          deletion_type: 'soft_delete',
          deactivated_user_email: deactivatedUser.email
        },
        ip_address: req.ip
      });

    logger.info(`User ${deactivatedUser.email} deactivated by admin: ${req.user.email}`);

    res.json({
      success: true,
      message: 'User deactivated successfully'
    });
  }
}));

// @desc    Get system logs with filtering
// @route   GET /api/admin/logs
// @access  Private/Admin
router.get('/logs', asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 50,
    action,
    user_id,
    resource_type,
    start_date,
    end_date
  } = req.query;

  const offset = (page - 1) * limit;

  // Check if database is available
  if (!supabaseAdmin) {
    // Return mock data when database is not available
    const mockLogs = [
      {
        id: 1,
        action: 'admin_login',
        resource_type: 'authentication',
        resource_id: 'admin-7752',
        details: { login_method: 'admin_credentials' },
        ip_address: req.ip || '127.0.0.1',
        created_at: new Date().toISOString(),
        users: {
          email: 'admin@eyuboglu.com',
          first_name: 'Admin',
          last_name: 'User'
        }
      }
    ];

    res.json({
      success: true,
      data: {
        logs: mockLogs,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: 1,
          pages: 1
        }
      }
    });
    return;
  }

  let query = supabaseAdmin
    .from('system_logs')
    .select(`
            id, action, resource_type, resource_id, details,
            ip_address, created_at,
            users(email, first_name, last_name)
        `, { count: 'exact' })
    .order('created_at', { ascending: false });

  // Apply filters
  if (action) {
    query = query.eq('action', action);
  }

  if (user_id) {
    query = query.eq('user_id', user_id);
  }

  if (resource_type) {
    query = query.eq('resource_type', resource_type);
  }

  if (start_date) {
    query = query.gte('created_at', start_date);
  }

  if (end_date) {
    query = query.lte('created_at', end_date);
  }

  const { data: logs, error, count } = await query.range(offset, offset + limit - 1);

  if (error) {
    logger.error('Logs fetch error:', error);
    throw new AppError('Failed to fetch logs', 500, 'LOGS_FETCH_FAILED');
  }

  res.json({
    success: true,
    data: {
      logs: logs || [],
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: count,
        pages: Math.ceil(count / limit)
      }
    }
  });
}));

// @desc    Get workflow execution status
// @route   GET /api/admin/workflows
// @access  Private/Admin
router.get('/workflows', asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    status,
    workflow_name,
    user_id
  } = req.query;

  const offset = (page - 1) * limit;

  let query = supabaseAdmin
    .from('workflow_executions')
    .select(`
            id, workflow_name, execution_id, status, input_data,
            output_data, error_message, started_at, completed_at,
            users(email, first_name, last_name)
        `, { count: 'exact' })
    .order('started_at', { ascending: false });

  // Apply filters
  if (status) {
    query = query.eq('status', status);
  }

  if (workflow_name) {
    query = query.eq('workflow_name', workflow_name);
  }

  if (user_id) {
    query = query.eq('user_id', user_id);
  }

  const { data: workflows, error, count } = await query.range(offset, offset + limit - 1);

  if (error) {
    logger.error('Workflows fetch error:', error);
    throw new AppError('Failed to fetch workflows', 500, 'WORKFLOWS_FETCH_FAILED');
  }

  res.json({
    success: true,
    data: {
      workflows: workflows || [],
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: count,
        pages: Math.ceil(count / limit)
      }
    }
  });
}));

// @desc    Get system health status
// @route   GET /api/admin/health
// @access  Private/Admin
router.get('/health', asyncHandler(async (req, res) => {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      database: 'healthy',
      google_drive: 'unknown',
      gemini_ai: 'unknown',
      n8n: 'unknown'
    },
    metrics: {}
  };

  try {
    // Test database connection
    const { error: dbError } = await supabaseAdmin
      .from('users')
      .select('count')
      .limit(1);

    health.services.database = dbError ? 'unhealthy' : 'healthy';
  } catch (error) {
    health.services.database = 'unhealthy';
  }

  // Add more health checks here for other services
  // Google Drive, Gemini AI, N8N, etc.

  res.json({
    success: true,
    data: health
  });
}));

module.exports = router;