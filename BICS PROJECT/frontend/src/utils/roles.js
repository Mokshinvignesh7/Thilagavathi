export const ADMIN_ROLES = ["HR", "Manager", "Admin"];
export const EMPLOYEE_ROLES = ["Employee", "User"];

export const isAdminRole = (role) => ADMIN_ROLES.includes(role);
export const isEmployeeRole = (role) => EMPLOYEE_ROLES.includes(role);

export const canAccessRoute = (role, path) => {
  if (!role) return false;
  const adminOnly = ["/users", "/audit"];
  if (adminOnly.includes(path)) return isAdminRole(role);
  return true;
};
