const { body, param, query, validationResult } = require('express-validator');
const { AppError } = require('./errorHandler');

// Validation result handler
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(error => ({
      field: error.param,
      message: error.msg,
      value: error.value
    }));

    throw new AppError('Validation failed', 400, 'VALIDATION_ERROR');
  }
  next();
};

// User role validation
const validRoles = [
  'administrator',
  'staff',
  'teacher',
  'student',
  'parent',
  'potential_parent',
  'personnel',
  'manager'
];

// Login validation
const validateLogin = [
  body('username')
    .notEmpty()
    .withMessage('Username is required')
    .isLength({ min: 3 })
    .withMessage('Username must be at least 3 characters'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  handleValidationErrors
];

// User registration validation
const validateUserRegistration = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('username')
    .notEmpty()
    .withMessage('Username is required')
    .isLength({ min: 3, max: 30 })
    .withMessage('Username must be between 3 and 30 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain letters, numbers, and underscores'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
  body('first_name')
    .notEmpty()
    .withMessage('First name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must be between 2 and 50 characters'),
  body('last_name')
    .notEmpty()
    .withMessage('Last name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must be between 2 and 50 characters'),
  body('role')
    .optional()
    .isIn(validRoles)
    .withMessage(`Role must be one of: ${validRoles.join(', ')}`),
  body('profile')
    .optional()
    .isIn(validRoles)
    .withMessage(`Profile must be one of: ${validRoles.join(', ')}`),
  body('phone')
    .optional()
    .isMobilePhone()
    .withMessage('Please provide a valid phone number'),
  // Custom validation to ensure either role or profile is provided
  body().custom((value, { req }) => {
    if (!req.body.role && !req.body.profile) {
      throw new Error('Either role or profile must be provided');
    }
    return true;
  }),
  handleValidationErrors
];

// Chat message validation
const validateChatMessage = [
  body('message')
    .notEmpty()
    .withMessage('Message is required')
    .isLength({ min: 1, max: 4000 })
    .withMessage('Message must be between 1 and 4000 characters')
    .trim()
    .escape(),
  body('session_id')
    .optional()
    .isUUID()
    .withMessage('Session ID must be a valid UUID'),
  handleValidationErrors
];

// File upload validation
const validateFileUpload = [
  body('file_name')
    .notEmpty()
    .withMessage('File name is required')
    .isLength({ max: 255 })
    .withMessage('File name must be less than 255 characters'),
  body('file_type')
    .isIn(['pdf', 'docx', 'xlsx', 'csv', 'txt'])
    .withMessage('File type must be one of: pdf, docx, xlsx, csv, txt'),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description must be less than 500 characters'),
  handleValidationErrors
];

// ID parameter validation
const validateId = [
  param('id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('ID must be a valid positive integer'),
  param('userId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('User ID must be a valid positive integer'),
  // Custom validation to ensure at least one ID parameter is provided
  body().custom((value, { req }) => {
    const id = req.params.id;
    const userId = req.params.userId;
    if (!id && !userId) {
      throw new Error('Either id or userId parameter must be provided');
    }
    return true;
  }),
  handleValidationErrors
];

// User profile update validation
const validateProfileUpdate = [
  body('first_name')
    .optional()
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must be between 2 and 50 characters'),
  body('last_name')
    .optional()
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must be between 2 and 50 characters'),
  body('phone')
    .optional()
    .isMobilePhone()
    .withMessage('Please provide a valid phone number'),
  body('bio')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Bio must be less than 1000 characters'),
  handleValidationErrors
];

// Password change validation
const validatePasswordChange = [
  body('current_password')
    .notEmpty()
    .withMessage('Current password is required'),
  body('new_password')
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('New password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
  body('confirm_password')
    .custom((value, { req }) => {
      if (value !== req.body.new_password) {
        throw new Error('Password confirmation does not match new password');
      }
      return true;
    }),
  handleValidationErrors
];

// Search validation
const validateSearch = [
  query('q')
    .notEmpty()
    .withMessage('Search query is required')
    .isLength({ min: 1, max: 200 })
    .withMessage('Search query must be between 1 and 200 characters')
    .trim()
    .escape(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('offset')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Offset must be a non-negative integer'),
  handleValidationErrors
];

module.exports = {
  validateLogin,
  validateUserRegistration,
  validateChatMessage,
  validateFileUpload,
  validateId,
  validateProfileUpdate,
  validatePasswordChange,
  validateSearch,
  handleValidationErrors
};