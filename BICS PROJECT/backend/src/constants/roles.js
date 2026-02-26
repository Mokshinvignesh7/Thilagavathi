const ADMIN_ROLES = ["HR", "Manager", "Admin"];
const EMPLOYEE_ROLES = ["Employee", "User"];
const ALL_ROLES = ["Employee", "HR", "Manager", "User", "Admin"];

const isAdminRole = (role) => ADMIN_ROLES.includes(role);
const isEmployeeRole = (role) => EMPLOYEE_ROLES.includes(role);

module.exports = {
  ADMIN_ROLES,
  EMPLOYEE_ROLES,
  ALL_ROLES,
  isAdminRole,
  isEmployeeRole
};
