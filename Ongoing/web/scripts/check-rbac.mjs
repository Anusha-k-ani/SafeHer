/**
 * Pure RBAC regression for Suraksha domain helpers (no server required).
 * Mirrors canReview / canCommand / mobile role policy.
 */
const POLICE = new Set(["supervisor", "reviewer", "admin"]);
const PATROL_COMMAND = new Set(["supervisor", "admin"]);

function canReviewIncidents(role) {
  return POLICE.has(role);
}
function canCommandPatrol(role) {
  return PATROL_COMMAND.has(role);
}
function isMobileRole(role) {
  return role === "public" || role === "patrol";
}

const cases = [
  ["public", false, false, true],
  ["patrol", false, false, true],
  ["reviewer", true, false, false],
  ["supervisor", true, true, false],
  ["municipal", false, false, false],
  ["admin", true, true, false],
];

for (const [role, review, command, mobile] of cases) {
  if (canReviewIncidents(role) !== review) {
    console.error(`FAIL review ${role}`);
    process.exit(1);
  }
  if (canCommandPatrol(role) !== command) {
    console.error(`FAIL command ${role}`);
    process.exit(1);
  }
  if (isMobileRole(role) !== mobile) {
    console.error(`FAIL mobile ${role}`);
    process.exit(1);
  }
}
console.log("OK rbac check");
