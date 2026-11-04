/**
 * Role-Based Access Control (RBAC) Middleware Factory
 * Restricts route access to specified roles (e.g. CLIENT, ARTISAN, ADMIN).
 * @param  {...string} allowedRoles
 */
export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required before checking permissions',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: You do not have permission to access this resource. Requires one of: [${allowedRoles.join(
          ', '
        )}]`,
      });
    }

    next();
  };
};

export default authorize;
